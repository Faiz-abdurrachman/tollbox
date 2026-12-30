import { NextResponse } from "next/server";
import {
  Address,
  Contract,
  Operation,
  TransactionBuilder,
  nativeToScVal,
  rpc,
  scValToNative,
  xdr,
} from "@stellar/stellar-sdk";
import {
  CONTRACTS,
  EXPLORER_BASE,
  NETWORK_PASSPHRASE,
  PROTOCOL_PARAMS,
} from "@/lib/constants";
import {
  BadRequestError,
  checkOrigin,
  checkRateLimit,
  getRelayerKeypair,
  getRpc,
  hexToBytes,
  isValidAddress,
  simulateRead,
  waitForTx,
} from "@/lib/stellar-server";

export const maxDuration = 60;
export const dynamic = "force-dynamic";

interface SignedEntryInput {
  entryBase64: string;
  expirationLedger: number;
  scheme: "ed25519" | "mldsa65" | "passkey" | "wallet";
  signatureHex?: string;
  authenticatorDataHex?: string;
  clientDataJsonHex?: string;
  signedAuthEntryBase64?: string;
}

export async function POST(request: Request) {
  if (!checkOrigin(request)) {
    return NextResponse.json({ error: "Origin not allowed." }, { status: 403 });
  }
  if (!checkRateLimit(request, 20)) {
    return NextResponse.json({ error: "Rate limit reached." }, { status: 429 });
  }

  let body: {
    accountId?: string;
    note?: string;
    expirationLedger?: number;
    nonce?: string;
    maxFeeUnits?: string;
    signedAuths?: SignedEntryInput[];
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const accountId = body.accountId || "";
  if (!isValidAddress(accountId, "C") && !isValidAddress(accountId, "G")) {
    return NextResponse.json({ error: "Invalid account address." }, { status: 400 });
  }
  if (!Array.isArray(body.signedAuths) || body.signedAuths.length === 0 || body.signedAuths.length > 2) {
    return NextResponse.json({ error: "Provide 1-2 signed authorization entries." }, { status: 400 });
  }
  const safeNote = (body.note || "tollbox").replace(/[^a-zA-Z0-9_]/g, "").slice(0, 9) || "tollbox";
  const expLedger = Number(body.expirationLedger);
  if (!Number.isInteger(expLedger) || expLedger <= 0) {
    return NextResponse.json({ error: "Invalid expirationLedger." }, { status: 400 });
  }

  try {
    const server = getRpc();
    const relayerKp = getRelayerKeypair();

    // Build allowlisted relay_with_fee call ONLY (server refuses arbitrary contracts/functions).
    const rawNonce = body.nonce ?? "0";
    const rawMaxFee = body.maxFeeUnits ?? "100000";
    if (!/^\d+$/.test(String(rawNonce)) || !/^\d+$/.test(String(rawMaxFee))) {
      throw new BadRequestError("nonce and maxFeeUnits must be non-negative integer strings.");
    }
    const nonce = BigInt(rawNonce);
    const maxFeeUnits = BigInt(rawMaxFee);
    if (maxFeeUnits <= 0n || maxFeeUnits > 1_000_000n) {
      throw new BadRequestError("maxFeeUnits must be between 1 and 1,000,000 units (0.10 USDC).");
    }
    const stampArgs = xdr.ScVal.scvVec([
      new Address(accountId).toScVal(),
      xdr.ScVal.scvSymbol(safeNote),
    ]);
    const callOp = new Contract(CONTRACTS.tollboxPaymaster).call(
      "relay_with_fee",
      new Address(accountId).toScVal(),
      new Address(CONTRACTS.circleUsdcSac).toScVal(),
      new Address(CONTRACTS.relayerPublic).toScVal(),
      nativeToScVal(BigInt(PROTOCOL_PARAMS.defaultXlmStroops), { type: "i128" }),
      nativeToScVal(maxFeeUnits, { type: "i128" }),
      nativeToScVal(expLedger, { type: "u32" }),
      nativeToScVal(nonce, { type: "u64" }),
      new Address(CONTRACTS.demoTarget).toScVal(),
      xdr.ScVal.scvBytes(Buffer.from(CONTRACTS.demoTargetWasmHash, "hex")),
      xdr.ScVal.scvSymbol("stamp"),
      stampArgs,
      nativeToScVal(BigInt(PROTOCOL_PARAMS.maxOracleAgeSecs), { type: "u64" }),
    );

    const assembledAuths: xdr.SorobanAuthorizationEntry[] = [];
    for (const item of body.signedAuths) {
      if (item.scheme === "wallet" && item.signedAuthEntryBase64) {
        let walletEntry: xdr.SorobanAuthorizationEntry;
        try {
          walletEntry = xdr.SorobanAuthorizationEntry.fromXDR(
            item.signedAuthEntryBase64,
            "base64",
          );
        } catch {
          throw new BadRequestError("Invalid signedAuthEntryBase64 XDR payload.");
        }
        const wType = walletEntry.credentials.type;
        if (
          wType !== "sorobanCredentialsAddress" &&
          wType !== "sorobanCredentialsAddressV2"
        ) {
          return NextResponse.json({ error: "Unsupported wallet credential type." }, { status: 400 });
        }
        const wCreds =
          wType === "sorobanCredentialsAddressV2"
            ? walletEntry.credentials.addressV2
            : walletEntry.credentials.address;
        if (Address.fromScAddress(wCreds.address).toString() !== accountId) {
          return NextResponse.json({ error: "Wallet auth entry address mismatch." }, { status: 400 });
        }
        assembledAuths.push(walletEntry);
        continue;
      }
      if (!item.entryBase64 || !item.signatureHex) {
        return NextResponse.json({ error: "Missing entryBase64 or signatureHex." }, { status: 400 });
      }
      let rawEntry: xdr.SorobanAuthorizationEntry;
      try {
        rawEntry = xdr.SorobanAuthorizationEntry.fromXDR(item.entryBase64, "base64");
      } catch {
        throw new BadRequestError("Invalid entryBase64 XDR payload.");
      }
      const credType = rawEntry.credentials.type;
      if (
        credType !== "sorobanCredentialsAddress" &&
        credType !== "sorobanCredentialsAddressV2"
      ) {
        return NextResponse.json({ error: "Unsupported credential type." }, { status: 400 });
      }
      const addrCreds =
        credType === "sorobanCredentialsAddressV2"
          ? rawEntry.credentials.addressV2
          : rawEntry.credentials.address;
      const entryAddr = Address.fromScAddress(addrCreds.address).toString();
      if (entryAddr !== accountId) {
        return NextResponse.json({ error: "Auth entry address mismatch." }, { status: 400 });
      }

      const sigBytes = hexToBytes(item.signatureHex);
      let sigScVal: xdr.ScVal;
      if (item.scheme === "passkey") {
        if (sigBytes.length !== 64) {
          return NextResponse.json({ error: "Invalid Passkey signature length." }, { status: 400 });
        }
        if (!item.authenticatorDataHex || !item.clientDataJsonHex) {
          return NextResponse.json(
            { error: "Missing authenticatorDataHex or clientDataJsonHex." },
            { status: 400 },
          );
        }
        const authDataBytes = hexToBytes(item.authenticatorDataHex);
        const clientDataBytes = hexToBytes(item.clientDataJsonHex);
        if (authDataBytes.length < 37 || clientDataBytes.length > 1024) {
          return NextResponse.json({ error: "Invalid WebAuthn assertion payload bounds." }, { status: 400 });
        }
        sigScVal = xdr.ScVal.scvVec([
          xdr.ScVal.scvSymbol("Passkey"),
          xdr.ScVal.scvMap([
            new xdr.ScMapEntry({
              key: xdr.ScVal.scvSymbol("authenticator_data"),
              val: xdr.ScVal.scvBytes(authDataBytes),
            }),
            new xdr.ScMapEntry({
              key: xdr.ScVal.scvSymbol("client_data_json"),
              val: xdr.ScVal.scvBytes(clientDataBytes),
            }),
            new xdr.ScMapEntry({
              key: xdr.ScVal.scvSymbol("signature"),
              val: xdr.ScVal.scvBytes(sigBytes),
            }),
          ]),
        ]);
      } else {
        if (item.scheme === "mldsa65" && sigBytes.length !== 3309) {
          return NextResponse.json({ error: "Invalid ML-DSA-65 signature length." }, { status: 400 });
        }
        if (item.scheme === "ed25519" && sigBytes.length !== 64) {
          return NextResponse.json({ error: "Invalid Ed25519 signature length." }, { status: 400 });
        }
        sigScVal = xdr.ScVal.scvVec([
          xdr.ScVal.scvSymbol(item.scheme === "mldsa65" ? "MlDsa65" : "Ed25519"),
          xdr.ScVal.scvBytes(sigBytes),
        ]);
      }
      const updatedCreds =
        credType === "sorobanCredentialsAddressV2"
          ? xdr.SorobanCredentials.sorobanCredentialsAddressV2(
              new xdr.SorobanAddressCredentials({
                address: addrCreds.address,
                nonce: addrCreds.nonce,
                signatureExpirationLedger: expLedger,
                signature: sigScVal,
              }),
            )
          : xdr.SorobanCredentials.sorobanCredentialsAddress(
              new xdr.SorobanAddressCredentials({
                address: addrCreds.address,
                nonce: addrCreds.nonce,
                signatureExpirationLedger: expLedger,
                signature: sigScVal,
              }),
            );
      assembledAuths.push(
        new xdr.SorobanAuthorizationEntry({
          credentials: updatedCreds,
          rootInvocation: rawEntry.rootInvocation,
        }),
      );
    }

    // Pass 2: re-simulate WITH real signatures so ML-DSA-65 / Ed25519 resource limits are exact!
    if (callOp.body.type !== "invokeHostFunction") {
      throw new Error("Expected invokeHostFunction operation.");
    }
    const acct = await server.getAccount(relayerKp.publicKey());
    const op2 = Operation.invokeHostFunction({
      func: callOp.body.invokeHostFunctionOp.hostFunction,
      auth: assembledAuths,
    });
    const tx2 = new TransactionBuilder(acct, {
      fee: PROTOCOL_PARAMS.baseFeeStroops,
      networkPassphrase: NETWORK_PASSPHRASE,
    })
      .addOperation(op2)
      .setTimeout(60)
      .build();

    const sim2 = await server.simulateTransaction(tx2);
    if (rpc.Api.isSimulationError(sim2)) {
      return NextResponse.json({ error: sim2.error }, { status: 400 });
    }
    const assembled = rpc.assembleTransaction(tx2, sim2).build();
    if (BigInt(assembled.fee) > BigInt(PROTOCOL_PARAMS.maxRelayerFeeStroops)) {
      return NextResponse.json(
        { error: `Transaction fee bid (${assembled.fee} stroops) exceeds 0.5 XLM relayer safety cap.` },
        { status: 400 },
      );
    }
    assembled.sign(relayerKp);
    const txBytes = Buffer.from(assembled.toXDR(), "base64").length;
    const sent = await server.sendTransaction(assembled);
    if (sent.status !== "PENDING") {
      return NextResponse.json({ error: `RPC rejected tx: ${sent.status}` }, { status: 502 });
    }
    const final = await waitForTx(sent.hash);
    if (final.status !== rpc.Api.GetTransactionStatus.SUCCESS) {
      return NextResponse.json(
        { error: `Transaction failed on-chain: ${sent.hash}`, txHash: sent.hash },
        { status: 400 },
      );
    }

    const [usdcAfter, residualAllowance, stampCount] = await Promise.all([
      simulateRead<bigint>(CONTRACTS.circleUsdcSac, "balance", [
        new Address(accountId).toScVal(),
      ]),
      simulateRead<bigint>(CONTRACTS.circleUsdcSac, "allowance", [
        new Address(accountId).toScVal(),
        new Address(CONTRACTS.tollboxPaymaster).toScVal(),
      ]),
      simulateRead<bigint>(CONTRACTS.demoTarget, "get_stamps", [
        new Address(accountId).toScVal(),
      ]),
    ]);

    const ret = final.returnValue ? (scValToNative(final.returnValue) as unknown[]) : [];
    const receiptObj = ret[0] as { fee_charged?: bigint; nonce_used?: bigint; oracle_timestamp?: bigint } | undefined;

    return NextResponse.json({
      status: "CLEARED",
      hash: sent.hash,
      explorerUrl: `${EXPLORER_BASE}/tx/${sent.hash}`,
      ledger: final.ledger,
      txBytes,
      feeChargedXlm: (Number(assembled.fee) / 1e7).toFixed(7),
      cpuInsns: sim2.transactionData
        ? Number(sim2.transactionData.build().resources.instructions)
        : null,
      usdcChargedUnits: receiptObj?.fee_charged?.toString() ?? "50000",
      nonceUsed: receiptObj?.nonce_used?.toString() ?? nonce.toString(),
      oracleTimestamp: Number(receiptObj?.oracle_timestamp ?? 0),
      usdcAfterUnits: usdcAfter.toString(),
      residualAllowanceOz875: residualAllowance.toString(),
      userXlmBalance: accountId.startsWith("C") ? "0.0000000" : "classic-G",
      stampCount: stampCount.toString(),
    });
  } catch (err) {
    if (err instanceof BadRequestError) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    const msg = err instanceof Error ? err.message : "Relay failed";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
