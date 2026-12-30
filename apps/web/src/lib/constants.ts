export const NETWORK_PASSPHRASE = "Test SDF Network ; September 2015";
export const RPC_URL = "https://soroban-testnet.stellar.org";
export const HORIZON_URL = "https://horizon-testnet.stellar.org";
export const EXPLORER_BASE = "https://stellar.expert/explorer/testnet";
export const MLDSA_CONTEXT = "stellar-soroban-auth/v1";

export const CONTRACTS = {
  tollboxPaymaster: "CBKC45NYHNWHNYVETKTNPC65S52UTOGCRIW6R2MDNZSG56GWIV3UQJ7A",
  tollboxAccountWasmHash: "85db146d097b18028dbf37b48947abc1564b14dbf0a73239fc58b534ef1c93d2",
  tollboxAccountV1WasmHash: "bc5e3ba833613c82043eab57492833c59f1841599ca57d53749a21053286ef07",
  oz1080Repro: "CBXR3V2IAXYIRG322IU3KB46P6IPSG7UR6ABAFHZ7X564HGTMMH7GCZU",
  demoTarget: "CD4U3KGU4DC6RWGJIUL4OXU6A3Q6AAGSEC4S5ZJRDK3NH5V7UEHLJIPD",
  demoTargetWasmHash: "15d43a6d7be582c4e4932ab8eea1db55946965b2b3e15f4f3aa0627b9beb6b14",
  reflectorCex: "CCYOZJCOPG34LLQQ7N24YXBM7LL62R7ONMZ3G6WZAAYPB5OYKOMJRN63",
  circleUsdcSac: "CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA",
  xlmSac: "CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC",
  relayerPublic: "GDTPGUANR2KIFIM6ABSL4LAZSCXYT376GX6PKJZ3UVCXKJWTAAXD3SFG",
  demoTenantId: 1,
  demoMuxedDeposit: "WBKC45NYHNWHNYVETKTNPC65S52UTOGCRIW6R2MDNZSG56GWIV3UQAAAAAAAAAYXNEP2Y",
  demoMuxId: "202601",
} as const;

export const PROTOCOL_PARAMS = {
  maxOracleAgeSecs: 900,
  fxBufferBps: 200,
  userCooldownLedgers: 2,
  minFeeUsdcUnits: 50_000,
  defaultXlmStroops: 20_000,
  demoDripUsdcUnits: 200_000, // 0.02 Circle Testnet USDC (recycles fees back to treasury!)
  baseFeeStroops: "100",
  maxRelayerFeeStroops: 5_000_000, // 0.5 XLM max total fee bid (actual ML-DSA-65 charged ~0.028 XLM)
} as const;

export interface CanonicalReceipt {
  id: string;
  label: string;
  scheme: "Ed25519" | "Passkey" | "ML-DSA-65" | "CAP-84 W..." | "OZ#1080";
  hash: string;
  account: string;
  ledger: number;
  feeChargedXlm: string;
  cpuInsns?: number;
  txBytes?: number;
  detail: string;
  explorerUrl: string;
  status: "CLEARED" | "EXPLOITED";
}

export const CANONICAL_RECEIPTS: CanonicalReceipt[] = [
  {
    id: "ed25519",
    label: "0.00 XLM Ed25519 Smart Account",
    scheme: "Ed25519",
    hash: "80378fdd93b9c337f184d09dfea6944fd17e8db8a90b33c207e25f45a6ff3b93",
    account: "CAOISXHUMNII2XFQB7XMRQKU2DZD3JPDUSZYATPVZMPPL6DAW6HDPULG",
    ledger: 6511796,
    feeChargedXlm: "0.0269707",
    cpuInsns: 4_705_551,
    txBytes: 2_588,
    detail: "Paid 0.005 Circle Testnet USDC, residual allowance 0 (OZ#875-free).",
    explorerUrl: `${EXPLORER_BASE}/tx/80378fdd93b9c337f184d09dfea6944fd17e8db8a90b33c207e25f45a6ff3b93`,
    status: "CLEARED",
  },
  {
    id: "passkey",
    label: "0.00 XLM WebAuthn Passkey (P-256)",
    scheme: "Passkey",
    hash: "b1e63215d4dc88515fba77531add8daadf835a2ebc5f90e9a8c59c9c1a155f76",
    account: "CD7ZIJUWCUGSVAJBUDCIM6FSCJGXZTWE4IRZ3XNTGGL2DS56CQLYJ2IE",
    ledger: 6520940,
    feeChargedXlm: "0.0274285",
    txBytes: 2_852,
    detail: "Low-S secp256r1 WebAuthn assertion (UP flag + exact base64url challenge). High-S & wrong-challenge rejected.",
    explorerUrl: `${EXPLORER_BASE}/tx/b1e63215d4dc88515fba77531add8daadf835a2ebc5f90e9a8c59c9c1a155f76`,
    status: "CLEARED",
  },
  {
    id: "mldsa65",
    label: "0.00 XLM ML-DSA-65 Post-Quantum (CAP-87)",
    scheme: "ML-DSA-65",
    hash: "f2ff8b7aecc2ad2e6c651253770eeee8b1fcc56d5fa89106e8c8ccb20bd3460c",
    account: "CCVIKH3L3ZVD24HPHOM7JTANES2GXLYB5G66P2O6AFTMVT5OKUG5G4FL",
    ledger: 6511800,
    feeChargedXlm: "0.0277399",
    cpuInsns: 6_748_927,
    txBytes: 5_836,
    detail: "2-pass sim, context stellar-soroban-auth/v1. Empty context rejected (#2091).",
    explorerUrl: `${EXPLORER_BASE}/tx/f2ff8b7aecc2ad2e6c651253770eeee8b1fcc56d5fa89106e8c8ccb20bd3460c`,
    status: "CLEARED",
  },
  {
    id: "cap84",
    label: "CAP-84 W... Sponsored Tenant Call",
    scheme: "CAP-84 W...",
    hash: "e5e122e08669d08b97306a7b301119c0eb1ba6ad41b418c965a79879036c7e96",
    account: "WBKC45NYHNWHNYVETKTNPC65S52UTOGCRIW6R2MDNZSG56GWIV3UQAAAAAAAAAYXNEP2Y",
    ledger: 6511803,
    feeChargedXlm: "0.0293209",
    detail: "Decomposed mux_id 202601 on Tenant #1. Daily cap debited 0.005 USDC.",
    explorerUrl: `${EXPLORER_BASE}/tx/e5e122e08669d08b97306a7b301119c0eb1ba6ad41b418c965a79879036c7e96`,
    status: "CLEARED",
  },
  {
    id: "oz1080-repro",
    label: "OZ#1080 V1 Replay Exploit (Unpatched Baseline)",
    scheme: "OZ#1080",
    hash: "3c3f0e4b6b77d3ac5cf21ac2c8830a7388bcca31378a9954ce21fdc3ac7727d9",
    account: "CBXR3V2IAXYIRG322IU3KB46P6IPSG7UR6ABAFHZ7X564HGTMMH7GCZU",
    ledger: 6511812,
    feeChargedXlm: "0.0016841",
    detail: "Swapped V1 preimage-9 entry drained victimB 0.050 -> 0.045 Circle USDC. Same swap REVERTED on Tollbox.",
    explorerUrl: `${EXPLORER_BASE}/tx/3c3f0e4b6b77d3ac5cf21ac2c8830a7388bcca31378a9954ce21fdc3ac7727d9`,
    status: "EXPLOITED",
  },
];

export const STACK_BENCHMARK = {
  defaultWasmBytes: 35_212,
  defaultMemPages: 17,
  defaultMemBytes: 1_114_112,
  tollboxWasmBytes: 29_593,
  tollboxMemPages: 1,
  tollboxMemBytes: 65_536,
  ramSavedBytes: 1_048_576,
  ramSavedPct: "94.1%",
  wasmSavedBytes: 5_619,
} as const;

export const COMPETITIVE_MATRIX = [
  {
    name: "Stellar-Paymaster/xlm-paymaster",
    status: "Nov 2026 (5 stars)",
    has: "Rust/Axum + TS SDK gas abstraction, Horizon failover, live Testnet node.",
    delta: "Tollbox adds on-chain Reflector SEP-40 metering, CAP-84 W... tenant daily caps, and OZ#1080 live repro.",
  },
  {
    name: "stellar-gasless-net/* (5 repos)",
    status: "Pushed Dec 3, 2026 (SDK 27.0.6)",
    has: "Trusted forwarder, flat-fee token paymaster, Merkle vouchers, dashboard.",
    delta: "Tollbox targets Protocol 30 (SDK 30.1.0), dynamic oracle pricing, CAP-78 TTL bounds, and OZ#875-free transfer.",
  },
  {
    name: "yigitturaan/soroban-gaskit",
    status: "Apr 2026 (0.0009 USDC flat)",
    has: "Live USDC gasless demo with 3-line integration.",
    delta: "Flat $0.0009 under-recovers first-tx Persistent rent ($0.00295 measured on Testnet). Tollbox adds per-tenant policy + oracle guard.",
  },
  {
    name: "OpenZeppelin PR #1081",
    status: "OPEN / Unmerged (Dec 28)",
    has: "67-line fix adding user address to collect_fee_and_invoke auth args.",
    delta: "Fixes #1080 once merged. Tollbox ships the metered pool, cooldowns, caps, and allowlists PR #1081 intentionally omits.",
  },
  {
    name: "karagozemin/CODEPIN",
    status: "Dec 29, 2026 (#1028)",
    has: "Dedicated Wasm-hash pinning guard + MCP + kalepail R2 self-swap probe.",
    delta: "Credited directly. Tollbox embeds the lightweight pre-invoke executable() check as defense-in-depth.",
  },
] as const;

export function formatUnits(units: string | number | bigint, decimals = 7): string {
  const raw = BigInt(units);
  const neg = raw < 0n;
  const abs = neg ? -raw : raw;
  const base = 10n ** BigInt(decimals);
  const whole = abs / base;
  const trimmed = (abs % base).toString().padStart(decimals, "0").replace(/0+$/, "");
  const frac = trimmed.length < 2 ? trimmed.padEnd(2, "0") : trimmed;
  return `${neg ? "-" : ""}${whole}.${frac}`;
}
