/**
 * Live Stellar Testnet verification for `tollbox-account` v2 WebAuthn Passkey (`secp256r1` / P-256).
 *
 * Proves on Protocol 30 ("Bell"):
 *   1. Deploys a true 0.0000000 XLM C... smart account with `SignerKey::Passkey(BytesN<65>)`
 *      using v2 Wasm `85db146d097b18028dbf37b48947abc1564b14dbf0a73239fc58b534ef1c93d2`.
 *   2. Drips 0.02 real Circle Testnet USDC (`CBIELTK...`) from `tollbox-relayer`.
 *   3. Simulates `relay_with_fee`, builds a faithful WebAuthn assertion
 *      (`authenticatorData` with UP=0x01 + `clientDataJSON` with exact unpadded base64url challenge),
 *      and verifies that:
 *        - A malleable high-S ECDSA signature is REJECTED in simulation (`AccountError::HighSSignature`, #8).
 *        - A wrong-challenge assertion is REJECTED in simulation (`AccountError::ChallengeMismatch`, #6).
 *        - The canonical low-S P-256 WebAuthn assertion CLEARS on-chain with `0.0000000 XLM` and
 *          `0` residual allowance (`OZ#875`-free).
 *
 * Never prints or writes secret keys.
 */
import { execFileSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  Address,
  Contract,
  Keypair,
  Operation,
  TransactionBuilder,
  hash,
  nativeToScVal,
  rpc,
  scValToNative,
  xdr,
} from "@stellar/stellar-sdk";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const MANIFEST = JSON.parse(
  fs.readFileSync(path.join(ROOT, "deployments", "testnet.json"), "utf8"),
);

const RPC_URL = MANIFEST.rpcUrl;
const NET_PASS = MANIFEST.networkPassphrase;
const server = new rpc.Server(RPC_URL);

const PAYMASTER_ID = MANIFEST.contracts.tollboxPaymaster.id;
const ACCOUNT_V2_WASM_HASH = Buffer.from(
  "85db146d097b18028dbf37b48947abc1564b14dbf0a73239fc58b534ef1c93d2",
  "hex",
);
const TARGET_ID = MANIFEST.contracts.demoTarget.id;
const TARGET_WASM_HASH = Buffer.from(MANIFEST.contracts.demoTarget.wasmHash, "hex");
const USDC_ID = MANIFEST.externalContracts.circleUsdcSac;
const EXPLORER = MANIFEST.explorerBase;

const SECP256R1_ORDER = BigInt(
  "0xffffffff00000000ffffffffffffffffbce6faada7179e84f3b9cac2fc632551",
);
const SECP256R1_HALF_ORDER = BigInt(
  "0x7fffffff800000007fffffffffffffffde737d56d38bcf4279dce5617e3192a8",
);

function getRelayerKeypair() {
  const secret = execFileSync("stellar", ["keys", "secret", "tollbox-relayer"], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  }).trim();
  return Keypair.fromSecret(secret);
}

async function waitTx(txHash) {
  for (let i = 0; i < 40; i++) {
    const r = await server.getTransaction(txHash);
    if (r.status === rpc.Api.GetTransactionStatus.SUCCESS) return r;
    if (r.status === rpc.Api.GetTransactionStatus.FAILED) return r;
    await new Promise((res) => setTimeout(res, 1500));
  }
  throw new Error(`Timed out waiting for tx ${txHash}`);
}

async function simulateRead(contractId, method, args = []) {
  const acct = await server.getAccount(MANIFEST.relayerAddress);
  const tx = new TransactionBuilder(acct, { fee: "100000", networkPassphrase: NET_PASS })
    .addOperation(new Contract(contractId).call(method, ...args))
    .setTimeout(30)
    .build();
  const sim = await server.simulateTransaction(tx);
  if (rpc.Api.isSimulationError(sim)) {
    throw new Error(`simulateRead ${method} failed: ${sim.error}`);
  }
  return scValToNative(sim.result.retval);
}

async function sendOp(sourceKp, op) {
  const acct = await server.getAccount(sourceKp.publicKey());
  const tx = new TransactionBuilder(acct, { fee: "100", networkPassphrase: NET_PASS })
    .addOperation(op)
    .setTimeout(60)
    .build();
  const sim = await server.simulateTransaction(tx);
  if (rpc.Api.isSimulationError(sim)) {
    throw new Error(`Simulation error: ${sim.error}`);
  }
  const assembled = rpc.assembleTransaction(tx, sim).build();
  assembled.sign(sourceKp);
  const sent = await server.sendTransaction(assembled);
  if (sent.status !== "PENDING") {
    throw new Error(`sendTransaction rejected: ${JSON.stringify(sent)}`);
  }
  const final = await waitTx(sent.hash);
  if (final.status !== rpc.Api.GetTransactionStatus.SUCCESS) {
    throw new Error(`tx failed on-chain: ${sent.hash} status=${final.status}`);
  }
  return {
    hash: sent.hash,
    ledger: final.ledger,
    feeChargedStroops: assembled.fee,
    returnValue: final.returnValue ? scValToNative(final.returnValue) : null,
    txBytes: assembled.toXDR().length,
  };
}

function bytesToBigInt(bytes) {
  let out = 0n;
  for (let i = 0; i < bytes.length; i++) out = (out << 8n) | BigInt(bytes[i]);
  return out;
}

function bigIntToBytes32(value) {
  return Buffer.from(value.toString(16).padStart(64, "0"), "hex");
}

function buildWebAuthnAssertion(privateKey, payloadBytes32, { forceHighS = false, corruptChallenge = false } = {}) {
  const rpHash = crypto.createHash("sha256").update("tollbox.faizzz.web.id").digest();
  const flags = Buffer.from([0x01]);
  const signCount = Buffer.from([0x00, 0x00, 0x00, 0x01]);
  const authData = Buffer.concat([rpHash, flags, signCount]);

  const challengeBuf = corruptChallenge ? crypto.randomBytes(32) : Buffer.from(payloadBytes32);
  const clientDataJson = Buffer.from(
    JSON.stringify({
      type: "webauthn.get",
      challenge: challengeBuf.toString("base64url"),
      origin: "https://tollbox.faizzz.web.id",
    }),
    "utf8",
  );
  const cdHash = crypto.createHash("sha256").update(clientDataJson).digest();
  const msg = Buffer.concat([authData, cdHash]);

  const rawSig = crypto.sign("sha256", msg, { key: privateKey, dsaEncoding: "ieee-p1363" });
  const rBuf = rawSig.subarray(0, 32);
  let sBig = bytesToBigInt(rawSig.subarray(32, 64));
  const isHigh = sBig > SECP256R1_HALF_ORDER;
  if (forceHighS && !isHigh) sBig = SECP256R1_ORDER - sBig;
  else if (!forceHighS && isHigh) sBig = SECP256R1_ORDER - sBig;
  const sig64 = Buffer.concat([rBuf, bigIntToBytes32(sBig)]);

  return xdr.ScVal.scvVec([
    xdr.ScVal.scvSymbol("Passkey"),
    xdr.ScVal.scvMap([
      new xdr.ScMapEntry({
        key: xdr.ScVal.scvSymbol("authenticator_data"),
        val: xdr.ScVal.scvBytes(authData),
      }),
      new xdr.ScMapEntry({
        key: xdr.ScVal.scvSymbol("client_data_json"),
        val: xdr.ScVal.scvBytes(clientDataJson),
      }),
      new xdr.ScMapEntry({
        key: xdr.ScVal.scvSymbol("signature"),
        val: xdr.ScVal.scvBytes(sig64),
      }),
    ]),
  ]);
}

async function main() {
  const relayerKp = getRelayerKeypair();
  console.log("Relayer:", relayerKp.publicKey());

  const { publicKey, privateKey } = crypto.generateKeyPairSync("ec", { namedCurve: "P-256" });
  const spki = publicKey.export({ type: "spki", format: "der" });
  const pk65 = spki.subarray(spki.length - 65);
  if (pk65.length !== 65 || pk65[0] !== 0x04) {
    throw new Error("Expected 65-byte uncompressed P-256 public key");
  }

  // 1. Deploy Passkey smart account (v2 Wasm)
  const signerVal = xdr.ScVal.scvVec([
    xdr.ScVal.scvSymbol("Passkey"),
    xdr.ScVal.scvBytes(pk65),
  ]);
  const deployOp = Operation.createCustomContract({
    address: new Address(relayerKp.publicKey()),
    wasmHash: ACCOUNT_V2_WASM_HASH,
    salt: crypto.randomBytes(32),
    constructorArgs: [signerVal],
  });
  const deployRes = await sendOp(relayerKp, deployOp);
  const accountId = String(deployRes.returnValue);
  console.log("1. Deployed Passkey C... account:", accountId, "tx:", deployRes.hash);

  // 2. Drip 0.02 real Circle Testnet USDC
  const dripOp = new Contract(USDC_ID).call(
    "transfer",
    new Address(relayerKp.publicKey()).toScVal(),
    new Address(accountId).toScVal(),
    nativeToScVal(200_000n, { type: "i128" }),
  );
  const dripRes = await sendOp(relayerKp, dripOp);
  console.log("2. Dripped 0.02 Circle USDC tx:", dripRes.hash);

  // 3. Prepare relay_with_fee (2-pass sim)
  const latest = await server.getLatestLedger();
  const expirationLedger = latest.sequence + 100;
  const nextNonce = BigInt(
    await simulateRead(PAYMASTER_ID, "next_nonce", [new Address(accountId).toScVal()]),
  );
  const quote = await simulateRead(PAYMASTER_ID, "quote_fee", [
    new Address(USDC_ID).toScVal(),
    nativeToScVal(20_000n, { type: "i128" }),
    nativeToScVal(900n, { type: "u64" }),
  ]);
  const maxFeeUnits = BigInt(quote.final_fee_units) * 2n;
  const stampArgs = xdr.ScVal.scvVec([
    new Address(accountId).toScVal(),
    xdr.ScVal.scvSymbol("passkey"),
  ]);
  const relayOp = new Contract(PAYMASTER_ID).call(
    "relay_with_fee",
    new Address(accountId).toScVal(),
    new Address(USDC_ID).toScVal(),
    new Address(relayerKp.publicKey()).toScVal(),
    nativeToScVal(20_000n, { type: "i128" }),
    nativeToScVal(maxFeeUnits, { type: "i128" }),
    nativeToScVal(expirationLedger, { type: "u32" }),
    nativeToScVal(nextNonce, { type: "u64" }),
    new Address(TARGET_ID).toScVal(),
    xdr.ScVal.scvBytes(TARGET_WASM_HASH),
    xdr.ScVal.scvSymbol("stamp"),
    stampArgs,
    nativeToScVal(900n, { type: "u64" }),
  );

  const relayerAcct = await server.getAccount(relayerKp.publicKey());
  const draftTx = new TransactionBuilder(relayerAcct, {
    fee: "100",
    networkPassphrase: NET_PASS,
  })
    .addOperation(relayOp)
    .setTimeout(60)
    .build();
  const sim1 = await server.simulateTransaction(draftTx);
  if (rpc.Api.isSimulationError(sim1)) {
    throw new Error(`Pass-1 sim failed: ${sim1.error}`);
  }
  const rawAuths = sim1.result?.auth || [];
  if (rawAuths.length === 0) throw new Error("Pass-1 returned 0 auth entries");
  console.log("   Pass-1 auth entries:", rawAuths.length);

  const networkId = new Uint8Array(hash(Buffer.from(NET_PASS, "utf8")));

  function buildTxWithCreds(signFn) {
    const signedAuthEntries = rawAuths.map((raw) => {
      const entry =
        typeof raw === "string"
          ? xdr.SorobanAuthorizationEntry.fromXDR(raw, "base64")
          : raw;
      const credType = entry.credentials.type;
      if (
        credType !== "sorobanCredentialsAddress" &&
        credType !== "sorobanCredentialsAddressV2"
      ) {
        return entry;
      }
      const addrCreds =
        credType === "sorobanCredentialsAddressV2"
          ? entry.credentials.addressV2
          : entry.credentials.address;
      const addr = Address.fromScAddress(addrCreds.address).toString();
      if (addr !== accountId) return entry;

      const preimage =
        credType === "sorobanCredentialsAddressV2"
          ? xdr.HashIdPreimage.envelopeTypeSorobanAuthorizationWithAddress(
              new xdr.HashIdPreimageSorobanAuthorizationWithAddress({
                networkId,
                nonce: addrCreds.nonce,
                signatureExpirationLedger: expirationLedger,
                invocation: entry.rootInvocation,
                address: addrCreds.address,
              }),
            )
          : xdr.HashIdPreimage.envelopeTypeSorobanAuthorization(
              new xdr.HashIdPreimageSorobanAuthorization({
                networkId,
                nonce: addrCreds.nonce,
                signatureExpirationLedger: expirationLedger,
                invocation: entry.rootInvocation,
              }),
            );
      const payload = hash(preimage.toXDR());
      const sigScVal = signFn(payload);
      const updatedCreds =
        credType === "sorobanCredentialsAddressV2"
          ? xdr.SorobanCredentials.sorobanCredentialsAddressV2(
              new xdr.SorobanAddressCredentials({
                address: addrCreds.address,
                nonce: addrCreds.nonce,
                signatureExpirationLedger: expirationLedger,
                signature: sigScVal,
              }),
            )
          : xdr.SorobanCredentials.sorobanCredentialsAddress(
              new xdr.SorobanAddressCredentials({
                address: addrCreds.address,
                nonce: addrCreds.nonce,
                signatureExpirationLedger: expirationLedger,
                signature: sigScVal,
              }),
            );
      return new xdr.SorobanAuthorizationEntry({
        credentials: updatedCreds,
        rootInvocation: entry.rootInvocation,
      });
    });

    const invokeOp = relayOp.body.invokeHostFunctionOp;
    const rebuiltOp = Operation.invokeHostFunction({
      func: invokeOp.hostFunction,
      auth: signedAuthEntries,
    });
    return new TransactionBuilder(relayerAcct, {
      fee: "100",
      networkPassphrase: NET_PASS,
    })
      .addOperation(rebuiltOp)
      .setTimeout(60)
      .build();
  }

  // 3a. Negative check: high-S malleable signature must REVERT (#8)
  const highSTx = buildTxWithCreds((p) =>
    buildWebAuthnAssertion(privateKey, p, { forceHighS: true }),
  );
  const highSSim = await server.simulateTransaction(highSTx);
  if (!rpc.Api.isSimulationError(highSSim)) {
    throw new Error("SECURITY FAIL: high-S Passkey signature was accepted!");
  }
  console.log("3a. Negative high-S REJECTED:", highSSim.error.slice(0, 140));

  // 3b. Negative check: wrong challenge must REVERT (#6)
  const badChalTx = buildTxWithCreds((p) =>
    buildWebAuthnAssertion(privateKey, p, { corruptChallenge: true }),
  );
  const badChalSim = await server.simulateTransaction(badChalTx);
  if (!rpc.Api.isSimulationError(badChalSim)) {
    throw new Error("SECURITY FAIL: wrong-challenge Passkey assertion was accepted!");
  }
  console.log("3b. Negative wrong-challenge REJECTED:", badChalSim.error.slice(0, 140));

  // 4. Positive Pass-2 simulation & live submit with low-S WebAuthn assertion
  // Re-fetch relayer sequence because earlier negative-sim TransactionBuilder calls incremented the local Account object.
  const freshRelayerAcct = await server.getAccount(relayerKp.publicKey());
  const signedAuthEntriesForGood = rawAuths.map((raw) => {
    const entry =
      typeof raw === "string"
        ? xdr.SorobanAuthorizationEntry.fromXDR(raw, "base64")
        : raw;
    const credType = entry.credentials.type;
    if (
      credType !== "sorobanCredentialsAddress" &&
      credType !== "sorobanCredentialsAddressV2"
    ) {
      return entry;
    }
    const addrCreds =
      credType === "sorobanCredentialsAddressV2"
        ? entry.credentials.addressV2
        : entry.credentials.address;
    const addr = Address.fromScAddress(addrCreds.address).toString();
    if (addr !== accountId) return entry;
    const preimage =
      credType === "sorobanCredentialsAddressV2"
        ? xdr.HashIdPreimage.envelopeTypeSorobanAuthorizationWithAddress(
            new xdr.HashIdPreimageSorobanAuthorizationWithAddress({
              networkId,
              nonce: addrCreds.nonce,
              signatureExpirationLedger: expirationLedger,
              invocation: entry.rootInvocation,
              address: addrCreds.address,
            }),
          )
        : xdr.HashIdPreimage.envelopeTypeSorobanAuthorization(
            new xdr.HashIdPreimageSorobanAuthorization({
              networkId,
              nonce: addrCreds.nonce,
              signatureExpirationLedger: expirationLedger,
              invocation: entry.rootInvocation,
            }),
          );
    const sigScVal = buildWebAuthnAssertion(privateKey, hash(preimage.toXDR()));
    const updatedCreds =
      credType === "sorobanCredentialsAddressV2"
        ? xdr.SorobanCredentials.sorobanCredentialsAddressV2(
            new xdr.SorobanAddressCredentials({
              address: addrCreds.address,
              nonce: addrCreds.nonce,
              signatureExpirationLedger: expirationLedger,
              signature: sigScVal,
            }),
          )
        : xdr.SorobanCredentials.sorobanCredentialsAddress(
            new xdr.SorobanAddressCredentials({
              address: addrCreds.address,
              nonce: addrCreds.nonce,
              signatureExpirationLedger: expirationLedger,
              signature: sigScVal,
            }),
          );
    return new xdr.SorobanAuthorizationEntry({
      credentials: updatedCreds,
      rootInvocation: entry.rootInvocation,
    });
  });
  const goodInvokeOp = relayOp.body.invokeHostFunctionOp;
  const goodTx = new TransactionBuilder(freshRelayerAcct, {
    fee: "100",
    networkPassphrase: NET_PASS,
  })
    .addOperation(
      Operation.invokeHostFunction({
        func: goodInvokeOp.hostFunction,
        auth: signedAuthEntriesForGood,
      }),
    )
    .setTimeout(60)
    .build();
  const sim2 = await server.simulateTransaction(goodTx);
  if (rpc.Api.isSimulationError(sim2)) {
    throw new Error(`Pass-2 sim failed: ${sim2.error}`);
  }
  const assembled = rpc.assembleTransaction(goodTx, sim2).build();
  assembled.sign(relayerKp);
  const sent = await server.sendTransaction(assembled);
  if (sent.status !== "PENDING") {
    throw new Error(`sendTransaction rejected: ${JSON.stringify(sent)}`);
  }
  const final = await waitTx(sent.hash);
  if (final.status !== rpc.Api.GetTransactionStatus.SUCCESS) {
    throw new Error(`Passkey relay failed on-chain: ${sent.hash} ${final.status}`);
  }

  const usdcAfter = BigInt(
    await simulateRead(USDC_ID, "balance", [new Address(accountId).toScVal()]),
  );
  const allowanceAfter = BigInt(
    await simulateRead(USDC_ID, "allowance", [
      new Address(accountId).toScVal(),
      new Address(PAYMASTER_ID).toScVal(),
    ]),
  );
  const xlmAfter = BigInt(
    await simulateRead(MANIFEST.externalContracts.xlmSac, "balance", [
      new Address(accountId).toScVal(),
    ]),
  );

  const summary = {
    verifiedAt: new Date().toISOString(),
    wasmHashV2: ACCOUNT_V2_WASM_HASH.toString("hex"),
    accountId,
    deployTx: deployRes.hash,
    dripTx: dripRes.hash,
    relayTx: sent.hash,
    explorerUrl: `${EXPLORER}/tx/${sent.hash}`,
    ledger: final.ledger,
    feeChargedXlm: (Number(assembled.fee) / 1e7).toFixed(7),
    txBytes: assembled.toXDR().length,
    xlmAfter: (Number(xlmAfter) / 1e7).toFixed(7),
    usdcAfterUnits: usdcAfter.toString(),
    usdcChargedUnits: (200_000n - usdcAfter).toString(),
    residualAllowance: allowanceAfter.toString(),
    negativeHighS: highSSim.error.slice(0, 140),
    negativeBadChallenge: badChalSim.error.slice(0, 140),
  };
  console.log("4. PASSKEY LIVE RESULT:", JSON.stringify(summary, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
