# AGENTS.md — Automated Verification Guide for Tollbox

This file provides clean, deterministic commands to build, test, and verify **Tollbox** (`Faiz-abdurrachman/tollbox`) from a fresh clone. No secrets are required to verify contracts, tests, benchmarks, or live Testnet state.

## Required Toolchain
- Rust stable with `wasm32v1-none` target, `clippy`, and `rustfmt`
- `stellar-cli` **v30.1.0** (`soroban-sdk 30.1.0` requires v30.0.0+)
- Node.js `>= 22` and `pnpm >= 10`
- Python 3 (only for `scripts/benchmark-stack.py`)

## Step 1: Build Contracts (Must Run Before `cargo test`)
`contracts/tollbox-paymaster/src/test.rs` embeds `target/wasm32v1-none/release/demo_target.wasm` so tests execute against a real host `Executable::Wasm(hash)`.

```bash
cargo fmt --all --check
stellar contract build
cargo clippy --workspace --all-targets -- -D warnings
cargo test --workspace
```

Expected: `0` warnings, `24` passing tests (`demo-target`: 2, `oz1080-repro`: 1, `tollbox-account`: 3, `tollbox-paymaster`: 18 including a 250-case deterministic property sweep).

## Step 2: Verify `16 KiB` Stack vs Default `1 MiB`
```bash
python3 scripts/benchmark-stack.py
```

Expected JSON output:
- `default_1MiB_stack`: `35212` bytes, `memMinPages: 17` (`1114112` bytes), `stackPointerBytes: 1048576`
- `tollbox_16KiB_stack`: `29593` bytes, `memMinPages: 1` (`65536` bytes), `stackPointerBytes: 16384`
- `ramHeadroomSavedBytes: 1048576` (`1.0 MiB` per call)

## Step 3: Build Web App
```bash
pnpm install --frozen-lockfile
pnpm --filter tollbox-web typecheck
pnpm --filter tollbox-web build
```

## Step 4: Inspect Deployed Testnet Contracts (Read-Only, Zero Keys Needed)
See `deployments/testnet.json` and `TRANSACTIONS.md`.
- `tollbox-paymaster`: `CBKC45NYHNWHNYVETKTNPC65S52UTOGCRIW6R2MDNZSG56GWIV3UQJ7A`
- `oz1080-repro` (Testnet baseline only): `CBXR3V2IAXYIRG322IU3KB46P6IPSG7UR6ABAFHZ7X564HGTMMH7GCZU`
- `demo-target`: `CD4U3KGU4DC6RWGJIUL4OXU6A3Q6AAGSEC4S5ZJRDK3NH5V7UEHLJIPD`

## Environment Variables
Only `apps/web` uses one optional server-side variable (`RELAYER_SECRET_KEY`, Testnet only; see `apps/web/.env.example`). Never commit real secret keys.
