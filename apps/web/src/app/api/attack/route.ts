import crypto from "node:crypto";
import { NextResponse } from "next/server";
import {
  Address,
  Contract,
  Keypair,
  Operation,
  TransactionBuilder,
  hash,
  nativeToScVal,
  rpc,
  xdr,
} from "@stellar/stellar-sdk";
import {
  CANONICAL_RECEIPTS,
  CONTRACTS,
  NETWORK_PASSPHRASE,
  PROTOCOL_PARAMS,
} from "@/lib/constants";
import { checkOrigin, checkRateLimit, getRpc, isValidAddress, simulateRead } from "@/lib/stellar-server";

export const maxDuration = 60;
export const dynamic = "force-dynamic";

function buildV1SignedAuth(
  accountAddr: string,
  nonce: bigint,
  expLedger: number,
  rootInvocation: xdr.SorobanAuthorizedInvocation,
  signerKp: Keypair,
) {
  const networkId = hash(Buffer.from(NETWORK_PASSPHRASE));
  const preimage = xdr.HashIdPreimage.envelopeTypeSorobanAuthorization(
    new xdr.HashIdPreimageSorobanAuthorization({
      networkId,
      nonce,
      signatureExpirationLedger: expLedger,
      invocation: rootInvocation,
    }),
  );
  const payload = hash(preimage.toXDR());
  const sig = signerKp.sign(payload);
  return new xdr.SorobanAuthorizationEntry({
    credentials: xdr.SorobanCredentials.sorobanCredentialsAddress(
      new xdr.SorobanAddressCredentials({
        address: new Address(accountAddr).toScAddress(),
        nonce,
        signatureExpirationLedger: expLedger,
        signature: xdr.ScVal.scvVec([
          xdr.ScVal.scvMap([
            new xdr.ScMapEntry({
              key: xdr.ScVal.scvSymbol("public_key"),
              val: xdr.ScVal.scvBytes(signerKp.rawPublicKey()),
            }),
            new xdr.ScMapEntry({
              key: xdr.ScVal.scvSymbol("signature"),
              val: xdr.ScVal.scvBytes(sig),
            }),
          ]),
        ]),
      }),
    ),
    rootInvocation,
  });
}

export async function POST(request: Request) {
  if (!checkOrigin(request)) {
    return NextResponse.json({ error: "Origin not allowed." }, { status: 403 });
  }
  if (!checkRateLimit(request, 20)) {
    return NextResponse.json({ error: "Rate limit reached." }, { status: 429 });
  }

  let body: { attack?: string; accountId?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  if (body.attack !== "oz1080" && body.attack !== "nonce" && body.attack !== "oracle") {
    return NextResponse.json(
      { error: 'attack must be "oz1080", "nonce", or "oracle".' },
      { status: 400 },
    );
  }

  try {
    const server = getRpc();
    const acct = await server.getAccount(CONTRACTS.relayerPublic);
    const latest = await server.getLatestLedger();
    const expLedger = latest.sequence + 100;
    if (body.attack === "oz1080") {
      // Live simulation against patched `tollbox-paymaster` with swapped V1 preimage-9 auth!
      const sharedSigner = Keypair.random();
      const victimA = Keypair.random().publicKey();
      const victimB = Keypair.random().publicKey();
      const pingArgs = [xdr.ScVal.scvSymbol("repy1")];

      const tbRoot = new xdr.SorobanAuthorizedInvocation({
        function: xdr.SorobanAuthorizedFunction.sorobanAuthorizedFunctionTypeContractFn(
          new xdr.InvokeContractArgs({
            contractAddress: new Address(CONTRACTS.tollboxPaymaster).toScAddress(),
            functionName: "relay_with_fee",
            args: [
              new Address(victimA).toScVal(),
              new Address(CONTRACTS.circleUsdcSac).toScVal(),
              new Address(CONTRACTS.relayerPublic).toScVal(),
              nativeToScVal(20_000n, { type: "i128" }),
              nativeToScVal(100_000n, { type: "i128" }),
              nativeToScVal(expLedger, { type: "u32" }),
              nativeToScVal(0n, { type: "u64" }),
              new Address(CONTRACTS.demoTarget).toScVal(),
              xdr.ScVal.scvBytes(Buffer.from(CONTRACTS.demoTargetWasmHash, "hex")),
              xdr.ScVal.scvSymbol("ping"),
              xdr.ScVal.scvVec(pingArgs),
              nativeToScVal(900n, { type: "u64" }),
            ],
          }),
        ),
        subInvocations: [],
      });

      const signedForA = buildV1SignedAuth(
        victimA,
        BigInt("0x" + crypto.randomBytes(7).toString("hex")),
        expLedger,
        tbRoot,
        sharedSigner,
      );
      const stolen = signedForA.credentials.type === "sorobanCredentialsAddress"
        ? signedForA.credentials.address
        : null;
      if (!stolen) throw new Error("Failed building V1 auth entry");

      const forgedForB = new xdr.SorobanAuthorizationEntry({
        credentials: xdr.SorobanCredentials.sorobanCredentialsAddress(
          new xdr.SorobanAddressCredentials({
            address: new Address(victimB).toScAddress(),
            nonce: stolen.nonce,
            signatureExpirationLedger: stolen.signatureExpirationLedger,
            signature: stolen.signature,
          }),
        ),
        rootInvocation: tbRoot,
      });

      const callOp = new Contract(CONTRACTS.tollboxPaymaster).call(
        "relay_with_fee",
        new Address(victimB).toScVal(),
        new Address(CONTRACTS.circleUsdcSac).toScVal(),
        new Address(CONTRACTS.relayerPublic).toScVal(),
        nativeToScVal(20_000n, { type: "i128" }),
        nativeToScVal(100_000n, { type: "i128" }),
        nativeToScVal(expLedger, { type: "u32" }),
        nativeToScVal(0n, { type: "u64" }),
        new Address(CONTRACTS.demoTarget).toScVal(),
        xdr.ScVal.scvBytes(Buffer.from(CONTRACTS.demoTargetWasmHash, "hex")),
        xdr.ScVal.scvSymbol("ping"),
        xdr.ScVal.scvVec(pingArgs),
        nativeToScVal(900n, { type: "u64" }),
      );
      if (callOp.body.type !== "invokeHostFunction") {
        throw new Error("Expected invokeHostFunction operation.");
      }
      const tx = new TransactionBuilder(acct, {
        fee: "1000000",
        networkPassphrase: NETWORK_PASSPHRASE,
      })
        .addOperation(
          Operation.invokeHostFunction({
            func: callOp.body.invokeHostFunctionOp.hostFunction,
            auth: [forgedForB],
          }),
        )
        .setTimeout(60)
        .build();
      const sim = await server.simulateTransaction(tx);
      const baseline = CANONICAL_RECEIPTS.find((r) => r.id === "oz1080-repro");
      return NextResponse.json({
        attack: "oz1080",
        baselineAccepted: true,
        baselineExplorerUrl: baseline?.explorerUrl,
        baselineTxHash: baseline?.hash,
        baselineDetail: "oz1080-repro accepted swapped V1 preimage-9 auth and drained victimB 0.050 -> 0.045 Circle USDC.",
        tollboxBlocked: rpc.Api.isSimulationError(sim),
        tollboxError: rpc.Api.isSimulationError(sim) ? sim.error : "UNEXPECTED_PASS",
        checkedLedger: latest.sequence,
        note: "Smart accounts built with stellar-accounts are unaffected by #1080; OpenZeppelin PR #1081 is open (unmerged).",
      });
    }

    if (body.attack === "nonce") {
      // Canonical Ed25519 account CAOISX... already spent nonce 0 on ledger 6511796.
      const canonicalAcct = "CAOISXHUMNII2XFQB7XMRQKU2DZD3JPDUSZYATPVZMPPL6DAW6HDPULG";
      let targetAcct = canonicalAcct;
      if (body.accountId && isValidAddress(body.accountId, "C")) {
        const acctNonce = await simulateRead<bigint>(CONTRACTS.tollboxPaymaster, "next_nonce", [
          new Address(body.accountId).toScVal(),
        ]).catch(() => 0n);
        if (acctNonce > 0n) {
          targetAcct = body.accountId;
        }
      }
      const op = new Contract(CONTRACTS.tollboxPaymaster).call(
        "relay_with_fee",
        new Address(targetAcct).toScVal(),
        new Address(CONTRACTS.circleUsdcSac).toScVal(),
        new Address(CONTRACTS.relayerPublic).toScVal(),
        nativeToScVal(BigInt(PROTOCOL_PARAMS.defaultXlmStroops), { type: "i128" }),
        nativeToScVal(100_000n, { type: "i128" }),
        nativeToScVal(expLedger, { type: "u32" }),
        nativeToScVal(0n, { type: "u64" }), // already spent!
        new Address(CONTRACTS.demoTarget).toScVal(),
        xdr.ScVal.scvBytes(Buffer.from(CONTRACTS.demoTargetWasmHash, "hex")),
        xdr.ScVal.scvSymbol("ping"),
        xdr.ScVal.scvVec([xdr.ScVal.scvSymbol("repy0")]),
        nativeToScVal(900n, { type: "u64" }),
      );
      const tx = new TransactionBuilder(acct, {
        fee: "1000000",
        networkPassphrase: NETWORK_PASSPHRASE,
      })
        .addOperation(op)
        .setTimeout(60)
        .build();
      const sim = await server.simulateTransaction(tx);
      return NextResponse.json({
        attack: "nonce",
        accountId: targetAcct,
        tollboxBlocked: rpc.Api.isSimulationError(sim),
        tollboxError: rpc.Api.isSimulationError(sim) ? sim.error : "UNEXPECTED_PASS",
        errorMeaning: "TollboxError::InvalidNonce (#10) — monotonic Persistent NextNonce rejected replay of nonce 0.",
        checkedLedger: latest.sequence,
      });
    }

    if (body.attack === "oracle") {
      // User requests max_oracle_age_secs = 1 while Reflector CEX updates every 300s!
      const op = new Contract(CONTRACTS.tollboxPaymaster).call(
        "quote_fee",
        new Address(CONTRACTS.circleUsdcSac).toScVal(),
        nativeToScVal(BigInt(PROTOCOL_PARAMS.defaultXlmStroops), { type: "i128" }),
        nativeToScVal(1n, { type: "u64" }),
      );
      const tx = new TransactionBuilder(acct, {
        fee: "1000000",
        networkPassphrase: NETWORK_PASSPHRASE,
      })
        .addOperation(op)
        .setTimeout(60)
        .build();
      const sim = await server.simulateTransaction(tx);
      return NextResponse.json({
        attack: "oracle",
        tollboxBlocked: rpc.Api.isSimulationError(sim),
        tollboxError: rpc.Api.isSimulationError(sim) ? sim.error : "UNEXPECTED_PASS",
        errorMeaning: "TollboxError::StaleOraclePrice (#14) — caller-tightened 1s bound rejected live Reflector CEX tick (300s cadence).",
        checkedLedger: latest.sequence,
      });
    }

    return NextResponse.json({ error: 'attack must be "oz1080", "nonce", or "oracle".' }, { status: 400 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Attack simulation failed";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
