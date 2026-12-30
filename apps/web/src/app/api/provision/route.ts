import crypto from "node:crypto";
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
  getContractWasmHash,
  getRelayerKeypair,
  getRpc,
  hexToBytes,
  isValidAddress,
  simulateRead,
  waitForTx,
} from "@/lib/stellar-server";

export const maxDuration = 60;
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!checkOrigin(request)) {
    return NextResponse.json({ error: "Origin not allowed." }, { status: 403 });
  }
  if (!checkRateLimit(request, 12)) {
    return NextResponse.json({ error: "Rate limit reached. Wait a minute." }, { status: 429 });
  }

  let body: { step?: string; scheme?: string; publicKeyHex?: string; accountId?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  try {
    const server = getRpc();
    const relayerKp = getRelayerKeypair();

    if (body.step === "deploy") {
      const scheme =
        body.scheme === "mldsa65"
          ? "mldsa65"
          : body.scheme === "passkey"
            ? "passkey"
            : "ed25519";
      if (!body.publicKeyHex || typeof body.publicKeyHex !== "string") {
        return NextResponse.json({ error: "publicKeyHex is required." }, { status: 400 });
      }
      const pkBytes = hexToBytes(body.publicKeyHex);
      const expectedLen = scheme === "mldsa65" ? 1952 : scheme === "passkey" ? 65 : 32;
      if (pkBytes.length !== expectedLen) {
        return NextResponse.json(
          { error: `Invalid ${scheme} public key length (got ${pkBytes.length}, expected ${expectedLen}).` },
          { status: 400 },
        );
      }
      if (scheme === "passkey" && pkBytes[0] !== 0x04) {
        return NextResponse.json(
          { error: "Passkey public key must be SEC1 uncompressed (0x04 prefix)." },
          { status: 400 },
        );
      }

      const variantName =
        scheme === "mldsa65" ? "MlDsa65" : scheme === "passkey" ? "Passkey" : "Ed25519";
      const signerVal = xdr.ScVal.scvVec([
        xdr.ScVal.scvSymbol(variantName),
        xdr.ScVal.scvBytes(pkBytes),
      ]);
      const op = Operation.createCustomContract({
        address: new Address(relayerKp.publicKey()),
        wasmHash: Buffer.from(CONTRACTS.tollboxAccountWasmHash, "hex"),
        salt: crypto.randomBytes(32),
        constructorArgs: [signerVal],
      });
      const acct = await server.getAccount(relayerKp.publicKey());
      const tx = new TransactionBuilder(acct, {
        fee: PROTOCOL_PARAMS.baseFeeStroops,
        networkPassphrase: NETWORK_PASSPHRASE,
      })
        .addOperation(op)
        .setTimeout(45)
        .build();
      const sim = await server.simulateTransaction(tx);
      if (rpc.Api.isSimulationError(sim)) {
        return NextResponse.json({ error: sim.error }, { status: 502 });
      }
      const assembled = rpc.assembleTransaction(tx, sim).build();
      if (BigInt(assembled.fee) > BigInt(PROTOCOL_PARAMS.maxRelayerFeeStroops)) {
        return NextResponse.json(
          { error: `Deploy fee (${assembled.fee} stroops) exceeded relayer safety cap.` },
          { status: 400 },
        );
      }
      assembled.sign(relayerKp);
      const sent = await server.sendTransaction(assembled);
      if (sent.status !== "PENDING") {
        return NextResponse.json({ error: `Submit rejected: ${sent.status}` }, { status: 502 });
      }
      const done = await waitForTx(sent.hash);
      if (done.status !== rpc.Api.GetTransactionStatus.SUCCESS || !done.returnValue) {
        return NextResponse.json({ error: `Deploy tx failed: ${sent.hash}` }, { status: 502 });
      }
      const accountId = String(scValToNative(done.returnValue));
      return NextResponse.json({
        accountId,
        scheme,
        deployTx: sent.hash,
        deployExplorerUrl: `${EXPLORER_BASE}/tx/${sent.hash}`,
        ledger: done.ledger,
      });
    }

    if (body.step === "drip") {
      if (!body.accountId || !isValidAddress(body.accountId, "C")) {
        return NextResponse.json({ error: "Valid C... smart account address required." }, { status: 400 });
      }
      // Verify the target is a genuine Tollbox smart account before dripping treasury USDC.
      const deployedWasmHash = await getContractWasmHash(body.accountId);
      if (
        deployedWasmHash !== CONTRACTS.tollboxAccountWasmHash &&
        deployedWasmHash !== CONTRACTS.tollboxAccountV1WasmHash
      ) {
        return NextResponse.json(
          { error: "Demo USDC drip is restricted to deployed Tollbox smart accounts." },
          { status: 403 },
        );
      }
      // Verify the account hasn't already been dripped above 0.05 USDC (anti-drain).
      const currentBal = await simulateRead<bigint>(CONTRACTS.circleUsdcSac, "balance", [
        new Address(body.accountId).toScVal(),
      ]);
      if (currentBal >= 500_000n) {
        return NextResponse.json({ error: "Account already holds sufficient Testnet USDC." }, { status: 400 });
      }
      const treasuryBal = await simulateRead<bigint>(CONTRACTS.circleUsdcSac, "balance", [
        new Address(relayerKp.publicKey()).toScVal(),
      ]);
      if (treasuryBal < BigInt(PROTOCOL_PARAMS.demoDripUsdcUnits)) {
        return NextResponse.json(
          { error: "Relayer Circle Testnet USDC treasury is temporarily depleted. View verified Explorer receipts below." },
          { status: 503 },
        );
      }

      const op = new Contract(CONTRACTS.circleUsdcSac).call(
        "transfer",
        new Address(relayerKp.publicKey()).toScVal(),
        new Address(body.accountId).toScVal(),
        nativeToScVal(BigInt(PROTOCOL_PARAMS.demoDripUsdcUnits), { type: "i128" }),
      );
      const acct = await server.getAccount(relayerKp.publicKey());
      const tx = new TransactionBuilder(acct, {
        fee: PROTOCOL_PARAMS.baseFeeStroops,
        networkPassphrase: NETWORK_PASSPHRASE,
      })
        .addOperation(op)
        .setTimeout(45)
        .build();
      const sim = await server.simulateTransaction(tx);
      if (rpc.Api.isSimulationError(sim)) {
        return NextResponse.json({ error: sim.error }, { status: 502 });
      }
      const assembled = rpc.assembleTransaction(tx, sim).build();
      if (BigInt(assembled.fee) > BigInt(PROTOCOL_PARAMS.maxRelayerFeeStroops)) {
        return NextResponse.json({ error: "Drip fee exceeded relayer safety cap." }, { status: 400 });
      }
      assembled.sign(relayerKp);
      const sent = await server.sendTransaction(assembled);
      if (sent.status !== "PENDING") {
        return NextResponse.json({ error: `Submit rejected: ${sent.status}` }, { status: 502 });
      }
      const done = await waitForTx(sent.hash);
      if (done.status !== rpc.Api.GetTransactionStatus.SUCCESS) {
        return NextResponse.json({ error: `Drip tx failed: ${sent.hash}` }, { status: 502 });
      }
      return NextResponse.json({
        accountId: body.accountId,
        drippedUnits: String(PROTOCOL_PARAMS.demoDripUsdcUnits),
        dripTx: sent.hash,
        dripExplorerUrl: `${EXPLORER_BASE}/tx/${sent.hash}`,
        xlmBalance: "0.0000000",
      });
    }

    return NextResponse.json({ error: 'step must be "deploy" or "drip".' }, { status: 400 });
  } catch (err) {
    if (err instanceof BadRequestError) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    const msg = err instanceof Error ? err.message : "Provisioning error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
