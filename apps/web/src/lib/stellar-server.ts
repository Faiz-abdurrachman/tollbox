import {
  Address,
  Contract,
  Keypair,
  TransactionBuilder,
  hash as sdkHash,
  nativeToScVal,
  rpc,
  scValToNative,
  xdr,
} from "@stellar/stellar-sdk";
import { CONTRACTS, NETWORK_PASSPHRASE, PROTOCOL_PARAMS, RPC_URL } from "./constants";

let rpcServer: rpc.Server | null = null;
const ipHits = new Map<string, { count: number; resetAt: number }>();
const MAX_TRACKED_IPS = 500;
const STATUS_CACHE_TTL_MS = 5_000;

let statusCache: {
  data: Awaited<ReturnType<typeof queryLiveStatus>>;
  expiresAt: number;
} | null = null;
let statusInflight: Promise<Awaited<ReturnType<typeof queryLiveStatus>>> | null = null;

export function getRpc(): rpc.Server {
  if (!rpcServer) {
    rpcServer = new rpc.Server(RPC_URL);
  }
  return rpcServer;
}

/**
 * Loads the Testnet-only fee-payer relayer keypair strictly from server env.
 * Never logs or returns the secret key.
 */
export function getRelayerKeypair(): Keypair {
  const secret = process.env.RELAYER_SECRET_KEY?.trim();
  if (!secret) {
    throw new Error("Server relayer key not configured (RELAYER_SECRET_KEY).");
  }
  return Keypair.fromSecret(secret);
}

/**
 * Best-effort sliding-window limiter for serverless instances.
 * Prefers Vercel-trusted IP headers and caps memory growth across rotating IPs.
 */
export function checkRateLimit(request: Request, maxPerMinute = 15): boolean {
  const trustedIp =
    request.headers.get("x-vercel-forwarded-for") ||
    request.headers.get("x-real-ip") ||
    request.headers.get("x-forwarded-for") ||
    "local";
  const ip = trustedIp.split(",")[0].trim() || "local";
  const now = Date.now();

  if (ipHits.size >= MAX_TRACKED_IPS) {
    for (const [key, val] of ipHits) {
      if (now > val.resetAt) ipHits.delete(key);
    }
    if (ipHits.size >= MAX_TRACKED_IPS) {
      const oldestKey = ipHits.keys().next().value;
      if (oldestKey) ipHits.delete(oldestKey);
    }
  }

  const entry = ipHits.get(ip);
  if (!entry || now > entry.resetAt) {
    ipHits.set(ip, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  if (entry.count >= maxPerMinute) return false;
  entry.count += 1;
  return true;
}

export function checkOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true; // direct curl / CLI verification allowed
  const host = request.headers.get("host");
  if (!host) return false;
  try {
    const parsed = new URL(origin);
    const isLocalHost =
      host.startsWith("localhost:") ||
      host === "localhost" ||
      host.startsWith("127.0.0.1:") ||
      host === "127.0.0.1";
    if (isLocalHost && (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1")) {
      return true;
    }
    return parsed.host === host;
  } catch {
    return false;
  }
}

export async function waitForTx(txHash: string, timeoutMs = 45_000) {
  const server = getRpc();
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const res = await server.getTransaction(txHash);
    if (
      res.status === rpc.Api.GetTransactionStatus.SUCCESS ||
      res.status === rpc.Api.GetTransactionStatus.FAILED
    ) {
      return res;
    }
    await new Promise((r) => setTimeout(r, 1500));
  }
  throw new Error(`Timed out confirming transaction ${txHash}`);
}

export async function simulateRead<T = unknown>(
  contractId: string,
  fn: string,
  args: xdr.ScVal[] = [],
  sourcePub = CONTRACTS.relayerPublic,
): Promise<T> {
  const server = getRpc();
  const acct = await server.getAccount(sourcePub);
  const tx = new TransactionBuilder(acct, {
    fee: "100000",
    networkPassphrase: NETWORK_PASSPHRASE,
  })
    .addOperation(new Contract(contractId).call(fn, ...args))
    .setTimeout(30)
    .build();
  const sim = await server.simulateTransaction(tx);
  if (rpc.Api.isSimulationError(sim)) {
    throw new Error(sim.error);
  }
  if (!sim.result?.retval) {
    throw new Error(`Missing retval for ${fn}`);
  }
  return scValToNative(sim.result.retval) as T;
}

export async function fetchReflectorPrice(symbol: "XLM" | "USDC" | "EURC") {
  const data = await simulateRead<{ price: bigint; timestamp: bigint } | null>(
    CONTRACTS.reflectorCex,
    "lastprice",
    [xdr.ScVal.scvVec([xdr.ScVal.scvSymbol("Other"), xdr.ScVal.scvSymbol(symbol)])],
  );
  if (!data) return null;
  return {
    symbol,
    rawPrice: data.price.toString(),
    usd: Number(data.price) / 1e14,
    timestamp: Number(data.timestamp),
  };
}

async function queryLiveStatus() {
  const server = getRpc();
  const [latest, xlm, usdc, eurc, usdcQuote, treasuryUsdc, tenantBal, tenantSpent] =
    await Promise.all([
      server.getLatestLedger(),
      fetchReflectorPrice("XLM"),
      fetchReflectorPrice("USDC"),
      fetchReflectorPrice("EURC"),
      simulateRead<{
        raw_fee_units: bigint;
        buffered_fee_units: bigint;
        final_fee_units: bigint;
        oracle_timestamp: bigint;
        min_floor_applied: boolean;
      }>(CONTRACTS.tollboxPaymaster, "quote_fee", [
        new Address(CONTRACTS.circleUsdcSac).toScVal(),
        nativeToScVal(BigInt(PROTOCOL_PARAMS.defaultXlmStroops), { type: "i128" }),
        nativeToScVal(BigInt(PROTOCOL_PARAMS.maxOracleAgeSecs), { type: "u64" }),
      ]),
      simulateRead<bigint>(CONTRACTS.circleUsdcSac, "balance", [
        new Address(CONTRACTS.relayerPublic).toScVal(),
      ]),
      simulateRead<bigint>(CONTRACTS.tollboxPaymaster, "tenant_balance", [
        nativeToScVal(BigInt(CONTRACTS.demoTenantId), { type: "u64" }),
        new Address(CONTRACTS.circleUsdcSac).toScVal(),
      ]),
      simulateRead<bigint>(CONTRACTS.tollboxPaymaster, "tenant_day_spent", [
        nativeToScVal(BigInt(CONTRACTS.demoTenantId), { type: "u64" }),
        new Address(CONTRACTS.circleUsdcSac).toScVal(),
      ]),
    ]);

  const eurcEstimatedUnits =
    xlm && eurc
      ? Math.ceil(
          ((PROTOCOL_PARAMS.defaultXlmStroops * xlm.usd) / eurc.usd) *
            (1 + PROTOCOL_PARAMS.fxBufferBps / 10_000),
        )
      : null;

  return {
    ledger: latest.sequence,
    protocolVersion: latest.protocolVersion,
    checkedAt: new Date().toISOString(),
    oracle: {
      contract: CONTRACTS.reflectorCex,
      xlm,
      usdc,
      eurc,
      ageSecs:
        xlm && latest.closeTime ? Math.max(0, Number(latest.closeTime) - xlm.timestamp) : null,
      maxAgeSecs: PROTOCOL_PARAMS.maxOracleAgeSecs,
      fxBufferBps: PROTOCOL_PARAMS.fxBufferBps,
    },
    quote: {
      xlmStroops: PROTOCOL_PARAMS.defaultXlmStroops,
      rawFeeUnits: usdcQuote.raw_fee_units.toString(),
      bufferedFeeUnits: usdcQuote.buffered_fee_units.toString(),
      finalFeeUnits: usdcQuote.final_fee_units.toString(),
      minFloorApplied: usdcQuote.min_floor_applied,
      eurcEstimatedRawUnits: eurcEstimatedUnits,
    },
    treasury: {
      relayerPublic: CONTRACTS.relayerPublic,
      circleUsdcUnits: treasuryUsdc.toString(),
      sessionsRemaining: Math.floor(Number(treasuryUsdc) / PROTOCOL_PARAMS.demoDripUsdcUnits),
      lowBalance: treasuryUsdc < 5_000_000n,
    },
    tenant: {
      id: CONTRACTS.demoTenantId,
      muxedDeposit: CONTRACTS.demoMuxedDeposit,
      balanceUnits: tenantBal.toString(),
      daySpentUnits: tenantSpent.toString(),
      dailyCapUnits: "1000000",
    },
  };
}

export async function fetchLiveStatus() {
  const now = Date.now();
  if (statusCache && now < statusCache.expiresAt) {
    return statusCache.data;
  }
  if (!statusInflight) {
    statusInflight = queryLiveStatus()
      .then((data) => {
        statusCache = { data, expiresAt: Date.now() + STATUS_CACHE_TTL_MS };
        return data;
      })
      .finally(() => {
        statusInflight = null;
      });
  }
  return statusInflight;
}

/**
 * Reads a deployed contract instance's executable Wasm hash from Soroban RPC.
 * Returns null if the address does not exist or is not a Wasm contract.
 */
export async function getContractWasmHash(contractId: string): Promise<string | null> {
  const server = getRpc();
  const key = xdr.LedgerKey.contractData(
    new xdr.LedgerKeyContractData({
      contract: new Address(contractId).toScAddress(),
      key: xdr.ScVal.scvLedgerKeyContractInstance(),
      durability: xdr.ContractDataDurability.persistent,
    }),
  );
  const res = await server.getLedgerEntries(key);
  const entry = res.entries[0];
  if (!entry || entry.val.type !== "contractData") return null;
  const cdVal = entry.val.contractData.val;
  if (cdVal.type !== "scvContractInstance") return null;
  const exec = cdVal.instance.executable;
  if (exec.type !== "contractExecutableWasm") return null;
  return Buffer.from(exec.wasmHash.toXDR()).toString("hex");
}

export function isValidAddress(str: string, prefix: "C" | "G"): boolean {
  return typeof str === "string" && str.startsWith(prefix) && str.length === 56 && /^[A-Z2-7]+$/.test(str);
}

export class BadRequestError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "BadRequestError";
  }
}

export function hexToBytes(hex: string): Uint8Array {
  const clean = hex.startsWith("0x") ? hex.slice(2) : hex;
  if (!/^[0-9a-fA-F]*$/.test(clean) || clean.length % 2 !== 0) {
    throw new BadRequestError("Invalid hex payload.");
  }
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

export function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export function extractAuthSignaturePayload(
  authEntry: xdr.SorobanAuthorizationEntry,
  expirationLedger: number,
  networkPassphrase = NETWORK_PASSPHRASE,
): {
  credType: "sorobanCredentialsAddress" | "sorobanCredentialsAddressV2";
  payloadHex: string;
  address: string;
  nonce: string;
} | null {
  const credType = authEntry.credentials.type;
  if (
    credType !== "sorobanCredentialsAddress" &&
    credType !== "sorobanCredentialsAddressV2"
  ) {
    return null;
  }
  const addrCreds =
    credType === "sorobanCredentialsAddressV2"
      ? authEntry.credentials.addressV2
      : authEntry.credentials.address;
  const networkId = new Uint8Array(sdkHash(Buffer.from(networkPassphrase)));
  const preimage =
    credType === "sorobanCredentialsAddressV2"
      ? xdr.HashIdPreimage.envelopeTypeSorobanAuthorizationWithAddress(
          new xdr.HashIdPreimageSorobanAuthorizationWithAddress({
            networkId,
            nonce: addrCreds.nonce,
            signatureExpirationLedger: expirationLedger,
            invocation: authEntry.rootInvocation,
            address: addrCreds.address,
          }),
        )
      : xdr.HashIdPreimage.envelopeTypeSorobanAuthorization(
          new xdr.HashIdPreimageSorobanAuthorization({
            networkId,
            nonce: addrCreds.nonce,
            signatureExpirationLedger: expirationLedger,
            invocation: authEntry.rootInvocation,
          }),
        );
  return {
    credType,
    payloadHex: bytesToHex(new Uint8Array(sdkHash(Buffer.from(preimage.toXDR())))),
    address: Address.fromScAddress(addrCreds.address).toString(),
    nonce: addrCreds.nonce.toString(),
  };
}
