/**
 * Deploys Tollbox Protocol 30 contracts to Stellar Testnet using `stellar-cli` v30.1.0
 * and writes verified Contract IDs + Wasm hashes to `deployments/testnet.json`.
 *
 * Uses `execFileSync` (no shell interpolation) and never prints secret keys.
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const WASM_DIR = path.join(ROOT, "target", "wasm32v1-none", "release");
const OUT_FILE = path.join(ROOT, "deployments", "testnet.json");

const NETWORK = "testnet";
const RPC_URL = "https://soroban-testnet.stellar.org";
const SOURCE_ALIAS = process.env.STELLAR_SOURCE_ALIAS || "tollbox-deployer";
const REFLECTOR_CEX = "CCYOZJCOPG34LLQQ7N24YXBM7LL62R7ONMZ3G6WZAAYPB5OYKOMJRN63";
const CIRCLE_TESTNET_USDC = "CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA";
const XLM_SAC = "CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC";

function stellar(args) {
  const out = execFileSync("stellar", args, {
    cwd: ROOT,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
  return out.trim();
}

function ensureKey(alias) {
  try {
    return stellar(["keys", "address", alias]);
  } catch {
    console.log(`Generating and funding Testnet identity "${alias}"...`);
    execFileSync("stellar", ["keys", "generate", "--network", NETWORK, alias, "--fund"], {
      cwd: ROOT,
      stdio: "inherit",
    });
    return stellar(["keys", "address", alias]);
  }
}

function uploadWasm(filename) {
  const wasmPath = path.join(WASM_DIR, filename);
  if (!fs.existsSync(wasmPath)) {
    throw new Error(`Missing Wasm: ${wasmPath}. Run "stellar contract build" first.`);
  }
  const hash = stellar([
    "contract",
    "upload",
    "--network",
    NETWORK,
    "--source",
    SOURCE_ALIAS,
    "--wasm",
    wasmPath,
  ]);
  return { hash, sizeBytes: fs.statSync(wasmPath).size };
}

function deployFromHash(wasmHash, saltHex, ctorArgs = []) {
  const args = [
    "contract",
    "deploy",
    "--network",
    NETWORK,
    "--source",
    SOURCE_ALIAS,
    "--wasm-hash",
    wasmHash,
    "--salt",
    saltHex,
  ];
  if (ctorArgs.length > 0) {
    args.push("--", ...ctorArgs);
  }
  return stellar(args);
}

async function getLatestLedger() {
  const res = await fetch(RPC_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "getLatestLedger" }),
  });
  const json = await res.json();
  return json.result;
}

async function main() {
  const deployerAddress = ensureKey(SOURCE_ALIAS);
  const relayerAlias = process.env.STELLAR_RELAYER_ALIAS || "tollbox-relayer";
  const relayerAddress = ensureKey(relayerAlias);
  console.log(`Deployer (Testnet): ${deployerAddress}`);
  console.log(`Relayer  (Testnet): ${relayerAddress}`);

  console.log("Uploading optimized Protocol 30 Wasm artifacts...");
  const demoTargetWasm = uploadWasm("demo_target.wasm");
  const oz1080Wasm = uploadWasm("oz1080_repro.wasm");
  const accountWasm = uploadWasm("tollbox_account.wasm");
  const paymasterWasm = uploadWasm("tollbox_paymaster.wasm");

  console.log("Deploying contracts...");
  const demoTargetId = deployFromHash(demoTargetWasm.hash, "0000000000000000000000000000000000000000000000000000000000000001");
  const oz1080ReproId = deployFromHash(oz1080Wasm.hash, "0000000000000000000000000000000000000000000000000000000000000002");
  const paymasterId = deployFromHash(
    paymasterWasm.hash,
    "0000000000000000000000000000000000000000000000000000000000000003",
    [
      "--admin",
      deployerAddress,
      "--oracle",
      REFLECTOR_CEX,
      "--xlm_oracle_asset",
      '{"Other":"XLM"}',
      "--max_oracle_age_secs",
      "900",
      "--fx_buffer_bps",
      "200",
      "--user_cooldown_ledgers",
      "2",
    ],
  );

  console.log("Configuring Circle Testnet USDC fee token on tollbox-paymaster...");
  stellar([
    "contract",
    "invoke",
    "--network",
    NETWORK,
    "--source",
    SOURCE_ALIAS,
    "--id",
    paymasterId,
    "--",
    "set_fee_token",
    "--token",
    CIRCLE_TESTNET_USDC,
    "--oracle_asset",
    '{"Other":"USDC"}',
    "--decimals",
    "7",
    "--min_fee_units",
    "50000",
    "--enabled",
    "true",
  ]);

  console.log("Configuring Tenant #1 (demo playground) with CAP-84 W... budget...");
  stellar([
    "contract",
    "invoke",
    "--network",
    NETWORK,
    "--source",
    SOURCE_ALIAS,
    "--id",
    paymasterId,
    "--",
    "configure_tenant",
    "--tenant_id",
    "1",
    "--setup",
    JSON.stringify({
      sponsor: deployerAddress,
      fee_recipient: relayerAddress,
      daily_cap_units: "1000000",
      per_tx_cap_xlm_stroops: "500000",
      min_cooldown_ledgers: 1,
      relayers: [relayerAddress],
    }),
    "--active",
    "true",
  ]);

  for (const fnName of ["ping", "stamp"]) {
    stellar([
      "contract",
      "invoke",
      "--network",
      NETWORK,
      "--source",
      SOURCE_ALIAS,
      "--id",
      paymasterId,
      "--",
      "set_tenant_fn_allowed",
      "--tenant_id",
      "1",
      "--target_contract",
      demoTargetId,
      "--target_fn",
      fnName,
      "--allowed",
      "true",
    ]);
  }

  const latest = await getLatestLedger();
  const manifest = {
    network: "testnet",
    networkPassphrase: "Test SDF Network ; September 2015",
    protocolVersion: latest.protocolVersion,
    deployedAt: new Date().toISOString(),
    deployedLedger: latest.sequence,
    rpcUrl: RPC_URL,
    explorerBase: "https://stellar.expert/explorer/testnet",
    deployerAddress,
    relayerAddress,
    stackSizeBytes: 16384,
    externalContracts: {
      reflectorCex: REFLECTOR_CEX,
      circleUsdcSac: CIRCLE_TESTNET_USDC,
      xlmSac: XLM_SAC,
    },
    contracts: {
      tollboxPaymaster: {
        id: paymasterId,
        wasmHash: paymasterWasm.hash,
        wasmSizeBytes: paymasterWasm.sizeBytes,
        explorerUrl: `https://stellar.expert/explorer/testnet/contract/${paymasterId}`,
      },
      tollboxAccount: {
        wasmHash: accountWasm.hash,
        wasmSizeBytes: accountWasm.sizeBytes,
        mldsaContext: "stellar-soroban-auth/v1",
        note: "Shared Wasm deployed per user C... smart account (Ed25519 or ML-DSA-65).",
      },
      oz1080Repro: {
        id: oz1080ReproId,
        wasmHash: oz1080Wasm.hash,
        wasmSizeBytes: oz1080Wasm.sizeBytes,
        testnetOnly: true,
        explorerUrl: `https://stellar.expert/explorer/testnet/contract/${oz1080ReproId}`,
      },
      demoTarget: {
        id: demoTargetId,
        wasmHash: demoTargetWasm.hash,
        wasmSizeBytes: demoTargetWasm.sizeBytes,
        explorerUrl: `https://stellar.expert/explorer/testnet/contract/${demoTargetId}`,
      },
    },
    config: {
      maxOracleAgeSecs: 900,
      fxBufferBps: 200,
      userCooldownLedgers: 2,
      minFeeUsdcUnits: "50000",
      minFeeUsdcDisplay: "0.005 USDC",
      demoTenantId: 1,
    },
  };

  fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
  fs.writeFileSync(OUT_FILE, JSON.stringify(manifest, null, 2) + "\n");
  console.log(`\nSaved deployment manifest to ${OUT_FILE}`);
  console.log(JSON.stringify(manifest.contracts, null, 2));
}

main().catch((err) => {
  console.error("Deploy failed:", err.message || err);
  if (err.stderr) console.error(err.stderr.toString());
  process.exit(1);
});
