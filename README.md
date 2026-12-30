# Tollbox — Metered USDC Fee Paymaster for Stellar

A neutral, MIT/Apache-2.0 paymaster for **Stellar Protocol 30 ("Bell")** that lets zero-XLM `C...` smart accounts (**Ed25519**, **WebAuthn Passkey `secp256r1`**, and **FIPS 204 ML-DSA-65**) pay transaction fees in **Circle Testnet USDC** quoted live from **Reflector SEP-40**, while enforcing per-user cooldowns, **`CAP-84 W...` multi-tenant daily budgets**, and **`OpenZeppelin/stellar-contracts#1080` cross-account replay blocking**.

**Live Demo (Testnet):** https://tollbox.faizzz.web.id *(Vercel alias: `tollbox-two.vercel.app`)*
**Demo Video (1:57):** https://youtu.be/U6myf0jVenA
**Network:** Stellar Testnet · Protocol `30` (`soroban-sdk 30.1.0`, `stellar-cli 30.1.0`, `@stellar/stellar-sdk 17.5.0`)
**License:** MIT / Apache-2.0 · **Tokenless** (no governance/utility token)

---

## For Judges (60 Seconds)

1. **Zero-Wallet Live Test:** Open https://tollbox.faizzz.web.id (`/` editorial overview with GSAP `ScrollTrigger` blueprint stage & interactive `#flow` preview) → click **`Open Counter`** (`/app`) → pick **Quick Demo (Ed25519)**, **Passkey (P-256)**, or **Quantum-Safe (ML-DSA-65)** → click **`Create free 0-XLM account`** (browser generates an ephemeral key or device Passkey locally; server deploys a `C...` smart account, verifies its on-chain Wasm hash, and drips `0.02` real Circle Testnet USDC) → click **`Pay 0.005 USDC now`** → inspect the perforated toll-ticket receipt & Explorer link showing **`0.0000000 XLM` user balance**, exact USDC fee paid, and **`0` leftover allowance (`OZ#875`-free)**.
2. **Try to Break Tollbox (Proof Lab — 1-Click `Run all 3 checks`):**
   - **Attack 01 (`OZ#1080` V1 Replay):** Fires a legacy `preimage 9` swapped-address ticket (`victimA` → `victimB`) against both the unpatched Testnet baseline (`oz1080-repro`: **ACCEPTED**, drained `victimB` `0.050 → 0.045` Circle USDC) and `tollbox-paymaster` (**REJECTED**: `HostError: Error(Auth, InvalidAction)`).
   - **Attack 02 (Spent Nonce):** Re-submits `nonce = 0` against an account whose monotonic `Persistent NextNonce` has advanced → **REJECTED** (`Error(Contract, #10)`).
   - **Attack 03 (Stale Oracle):** Passes `max_oracle_age_secs = 1` against Reflector CEX (`300s` cadence) → **REJECTED** (`Error(Contract, #14)`).
3. **Verify On-Chain Directly:** Every live contract ID and tx hash is in [`deployments/testnet.json`](./deployments/testnet.json) and [`TRANSACTIONS.md`](./TRANSACTIONS.md).

---

## Deployed Stellar Testnet Contracts (Protocol 30)

| Contract | Role | ID / Wasm Hash | Size (`16 KiB` stack) | Explorer |
|---|---|---|---:|---|
| **`tollbox-paymaster`** | Core paymaster, Reflector CEX pricing, `CAP-84 W...` tenant policies | `CBKC45NYHNWHNYVETKTNPC65S52UTOGCRIW6R2MDNZSG56GWIV3UQJ7A` | `29,593 B` | [View](https://stellar.expert/explorer/testnet/contract/CBKC45NYHNWHNYVETKTNPC65S52UTOGCRIW6R2MDNZSG56GWIV3UQJ7A) |
| **`tollbox-account` v2** | Shared smart-account Wasm (Ed25519 + **Passkey `secp256r1`** + `ML-DSA-65`, ctx `stellar-soroban-auth/v1`) | Wasm `85db146d097b18028dbf37b48947abc1564b14dbf0a73239fc58b534ef1c93d2` *(v1: `bc5e3ba8...`)* | `9,251 B` | [Upload tx](https://stellar.expert/explorer/testnet/tx/f07713c101a4cc4bc7013be05d0705157ffe8cb576949768c81c93965855fde8) |
| **`oz1080-repro`** | **TESTNET ONLY** — unpatched `Lazy` baseline omitting `user` | `CBXR3V2IAXYIRG322IU3KB46P6IPSG7UR6ABAFHZ7X564HGTMMH7GCZU` | `2,747 B` | [View](https://stellar.expert/explorer/testnet/contract/CBXR3V2IAXYIRG322IU3KB46P6IPSG7UR6ABAFHZ7X564HGTMMH7GCZU) |
| **`demo-target`** | `ping` (no auth) & `stamp` (user auth) demo target | `CD4U3KGU4DC6RWGJIUL4OXU6A3Q6AAGSEC4S5ZJRDK3NH5V7UEHLJIPD` | `2,639 B` | [View](https://stellar.expert/explorer/testnet/contract/CD4U3KGU4DC6RWGJIUL4OXU6A3Q6AAGSEC4S5ZJRDK3NH5V7UEHLJIPD) |

External Testnet dependencies (verified live):
- **Circle Testnet USDC SAC:** `CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA`
- **Reflector SEP-40 CEX Oracle:** `CCYOZJCOPG34LLQQ7N24YXBM7LL62R7ONMZ3G6WZAAYPB5OYKOMJRN63` (`decimals = 14`, `resolution = 300s`, base `USD`)
- **XLM SAC:** `CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC`

---

## Verified Live Proof Transactions

| Proof | Status | Ledger | Network Fee | Explorer |
|---|---|---:|---:|---|
| True `0.00 XLM` **Ed25519 `C...`** paying `0.005` Circle USDC (`allowance = 0`) | `CLEARED` | `6511796` | `0.0269707 XLM` | [`80378fdd93...`](https://stellar.expert/explorer/testnet/tx/80378fdd93b9c337f184d09dfea6944fd17e8db8a90b33c207e25f45a6ff3b93) |
| True `0.00 XLM` **WebAuthn Passkey `secp256r1 C...`** (low-S, `UP=0x01`, exact b64url challenge; high-S & wrong-challenge rejected) | `CLEARED` | `6520940` | `0.0274285 XLM` | [`b1e63215d4...`](https://stellar.expert/explorer/testnet/tx/b1e63215d4dc88515fba77531add8daadf835a2ebc5f90e9a8c59c9c1a155f76) |
| True `0.00 XLM` **`ML-DSA-65 C...`** (`CAP-87`, `stellar-soroban-auth/v1`, 2-pass sim) | `CLEARED` | `6511800` | `0.0277399 XLM` | [`f2ff8b7aec...`](https://stellar.expert/explorer/testnet/tx/f2ff8b7aecc2ad2e6c651253770eeee8b1fcc56d5fa89106e8c8ccb20bd3460c) |
| **`CAP-84 W...`** muxed deposit (`mux_id = 202601`) + Tenant `#1` sponsored call | `CLEARED` | `6511803` | `0.0293209 XLM` | [`e5e122e086...`](https://stellar.expert/explorer/testnet/tx/e5e122e08669d08b97306a7b301119c0eb1ba6ad41b418c965a79879036c7e96) |
| **`OZ#1080` V1 `preimage 9` replay** on unpatched `oz1080-repro` (`victimB` drained `0.005 USDC`) | `EXPLOITED` | `6511812` | `0.0016841 XLM` | [`3c3f0e4b6b...`](https://stellar.expert/explorer/testnet/tx/3c3f0e4b6b77d3ac5cf21ac2c8830a7388bcca31378a9954ce21fdc3ac7727d9) |
| Same V1 `preimage 9` swap against **`tollbox-paymaster`** | `REJECTED` | Live RPC | — | `HostError: Error(Auth, InvalidAction)` |
| **Live Browser E2E (`tollbox-two.vercel.app` / `tollbox.faizzz.web.id`) — `ML-DSA-65 C...`** (`0.00 XLM`, `0.005 USDC` charged, `allowance = 0`) | `CLEARED` | `6512035` | `0.0314608 XLM` | [`bf5f9271b0...`](https://stellar.expert/explorer/testnet/tx/bf5f9271b0b99383899c4e06b8e780743ed1e2fdda9eb6cd4e01f9db797be734) |

---

## Live UI Preview (Unified Matte Blueprint System: `/` → `/app`)

### Editorial Landing (`/`, GSAP `ScrollTrigger` Dolly-Zoom + `Lenis` + Blender 3D Coins)

| Hero (`1440x900`) | Act 1 (Dolly-Zoom + Accordion) | Act 3 (Receipt + Gold CTA Sweep) |
|---|---|---|
| ![Tollbox Landing Hero](./docs/screenshots/landing-hero.png) | ![Tollbox Blueprint Stage Act 1](./docs/screenshots/landing-stage.png) | ![Tollbox Blueprint Stage Act 3](./docs/screenshots/landing-receipt.png) |

### Focused 3-Tab App (`/app`, Unified Matte System · `0` Blur Tax)

| Counter (`1440x900`) | Proof Lab (`1440x900`) | Audit (`1440x900`) | Mobile (`390x844`) |
|---|---|---|---|
| ![Tollbox Counter desktop view](./docs/screenshots/desktop.png) | ![Tollbox Proof Lab view](./docs/screenshots/prooflab.png) | ![Tollbox tabbed Audit view](./docs/screenshots/audit.png) | ![Tollbox mobile thumb dock view](./docs/screenshots/mobile.png) |

---

## How to Run (Clean Clone, 1 Command Per Layer)

Prerequisites: Rust (`wasm32v1-none` target), [`stellar-cli v30.1.0`](https://github.com/stellar/stellar-cli/releases/tag/v30.1.0), Node `>= 22`, `pnpm 10+`.

```bash
git clone https://github.com/Faiz-abdurrachman/tollbox.git && cd tollbox

# 1. Build Protocol 30 Wasm contracts (16 KiB stack), lint, and run all 28 Rust tests
stellar contract build && cargo clippy --workspace --all-targets -- -D warnings && cargo test --workspace

# 2. Reproduce Wasm 1 MiB vs 16 KiB stack benchmark (writes JSON to stdout)
python3 scripts/benchmark-stack.py

# 3. Install & run the web app locally (set RELAYER_SECRET_KEY in apps/web/.env.local for live relays)
pnpm install && pnpm --filter tollbox-web build && pnpm --filter tollbox-web start
```

Environment variable (Testnet ONLY — see `apps/web/.env.example`, zero secrets committed):
- `RELAYER_SECRET_KEY` — disposable Stellar Testnet `S...` key funded via Friendbot + Circle Testnet USDC. Read endpoints (`GET /api/status`), Proof Lab simulations (`POST /api/attack`), and canonical Explorer links work even without `RELAYER_SECRET_KEY`.

---

## What's Real vs Mocked

| Component | Status | Honest Disclosure |
|---|---|---|
| `tollbox-paymaster`, `tollbox-account` v2, `oz1080-repro`, `demo-target` | **Real (Testnet)** | Live Protocol 30 contracts compiled with `soroban-sdk 30.1.0` and `-zstack-size=16384`. |
| Fee Token (USDC) | **Real (Testnet)** | Genuine Circle Testnet USDC SAC (`CBIELTK...`), funded via Testnet SDEX (`100.00 USDC` treasury). No mock `dUSDC`. |
| Oracle Prices | **Real (Testnet)** | Live Reflector SEP-40 CEX (`CCYOZ...`), `resolution=300s`, `max_oracle_age_secs=900`, `fx_buffer_bps=200`. |
| `Ed25519`, `Passkey (P-256)` & `ML-DSA-65` Smart Accounts | **Real (Testnet)** | True `0.0000000 XLM` `C...` accounts; keys stay in browser memory (`@noble/post-quantum 0.8.1`) or device WebAuthn authenticator (`secp256r1`, strict low-S). |
| `EURC` Fee Token | **Quote-only in UI** | Live Reflector CEX EURC quote shown; EURC transfers verified in Rust unit tests (`test.rs`), not funded on live Testnet UI. |
| Relayer Operator | **Single Testnet Relayer** | One Next.js API route pays outer XLM envelope fees (allowlisted strictly to `tollbox-paymaster`, capped at `0.5 XLM` max bid/tx; actual `~0.028 XLM`). Decentralized relayer staking is out of scope for v1. |
| Classic `G...` Zero-XLM | **Not Possible on Stellar** | Classic `G...` accounts carry a `1.5 XLM` base + USDC trustline reserve. Only `C...` contract accounts run at true `0.0000000 XLM`. |
| `OZ#1080` Scope | **Scoped Accurately** | Affects shared-signer `G...` accounts on `FeeAbstractionApproval::Lazy` with legacy V1 `SOROBAN_CREDENTIALS_ADDRESS` and zero-auth target calls. Smart accounts built with `stellar-accounts` are **not** affected. OpenZeppelin PR `#1081` is open (unmerged as of Dec 30, 2026). |
| OZ Channels Note | **Corrected** | `channels.openzeppelin.com` returns `HTTP 401` (alive, gated). Only `status.channels.openzeppelin.com` failed DNS on Dec 29, 2026. Launchtube is what was discontinued. |

---

## Prior Art & Honest Comparison

Tollbox is **not** the first Stellar gas-abstraction project. Checked live on December 30, 2026:

| Project | Last Updated | What It Already Does | What Tollbox Uniquely Adds |
|---|---|---|---|
| [`Stellar-Paymaster/xlm-paymaster`](https://github.com/Stellar-Paymaster/xlm-paymaster) | Nov 2026 (`5 stars`) | Rust/Axum + TS SDK gas abstraction, Horizon failover, live Testnet node | On-chain Reflector SEP-40 quoting (`900s` / `200 bps`), `CAP-84 W...` tenant daily caps, `OZ#1080` live repro, `16 KiB` stack benchmark |
| [`stellar-gasless-net/*`](https://github.com/stellar-gasless-net/soroban-gasless-contracts) (5 repos) | Pushed Dec 3, 2026 (`soroban-sdk 27.0.6`) | Trusted forwarder, flat-fee token paymaster, Merkle vouchers, dashboard | Protocol 30 (`soroban-sdk 30.1.0`), dynamic oracle pricing, `CAP-78` TTL bounds, direct `transfer` (`OZ#875`-free), decomposed `CAP-84 W...` budgets |
| [`yigitturaan/soroban-gaskit`](https://github.com/yigitturaan/soroban-gaskit) | Apr 2026 (`0.0009 USDC` flat) | Live USDC gas demo, 3-line integration | Flat `$0.0009` under-recovers measured first-tx Persistent rent (`$0.00295` on Testnet). Tollbox enforces per-tenant policy, approved relayers, `per_tx_cap`, and `0.005 USDC` floor |
| [`OpenZeppelin/stellar-contracts#1081`](https://github.com/OpenZeppelin/stellar-contracts/pull/1081) | OPEN Dec 28, 2026 (`+65/-2`) | Adds `user` to `collect_fee_and_invoke` signed args (unmerged) | Live Testnet side-by-side repro (`oz1080-repro` vs `tollbox-paymaster`) + metered multi-tenant pool PR `#1081` intentionally omits |
| [`karagozemin/CODEPIN`](https://github.com/karagozemin/CODEPIN) | Dec 29, 2026 (`#1028`) | Dedicated Wasm-hash pinning guard + MCP + `kalepail` R2 self-swap probe | Credited directly for `#1028`. Tollbox embeds the lightweight pre-invoke `executable()` check inside the paymaster as defense-in-depth |

---

## Documentation Index

- [`AGENTS.md`](./AGENTS.md) — Clean clone-and-verify runbook for automated and human evaluators
- [`SECURITY.md`](./SECURITY.md) — Threat model, `OZ#1080`/`OZ#875`/`#1028`/`#2091` analysis, zero-BN254 posture, relayer caps
- [`BENCHMARKS.md`](./BENCHMARKS.md) — Measured `1 MiB` vs `16 KiB` Wasm stack & RAM headroom + Ed25519 vs `ML-DSA-65` live costs
- [`TRANSACTIONS.md`](./TRANSACTIONS.md) — Complete verified Stellar Testnet transaction log
- [`deployments/testnet.json`](./deployments/testnet.json) — Machine-readable deployment manifest
