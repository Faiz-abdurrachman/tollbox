# Benchmarks — Measured Stellar Protocol 30 Data

Every number below was **directly measured** on `2026-12-30` (Stellar Testnet Protocol `30`, `soroban-sdk 30.1.0`, `stellar-cli 30.1.0`, Reflector CEX live `XLM/USD = $0.109509`). Reproduce the stack comparison with `python3 scripts/benchmark-stack.py`.

---

## 1. Wasm Stack Optimization (`-C link-arg=-zstack-size=16384`)

74 of 75 surveyed mainnet Soroban contracts ship Rust's default `1 MiB` linear stack. Compiling `tollbox-paymaster` with `16 KiB` stack in `.cargo/config.toml` yields:

| Metric (`tollbox_paymaster.wasm`, `stellar contract optimize`) | Default (`1 MiB` stack) | Tollbox (`16 KiB` stack) | Measured Delta |
|---|---:|---:|---:|
| Optimized Wasm binary size | `35,212 B` | **`29,593 B`** | **`-5,619 B` (`-16.0%`)** |
| Initial `__stack_pointer` | `1,048,576 B` | **`16,384 B`** | **`-1,032,192 B`** |
| Minimum linear memory pages (`64 KiB` each) | `17` pages | **`1` page** | **`-16` pages** |
| Minimum linear memory per call | `1,114,112 B` (`1.06 MiB`) | **`65,536 B` (`0.06 MiB`)** | **`-1,048,576 B` (`-1.00 MiB`, `-94.1%`)** |

**Honest framing:** This optimization primarily buys **`1.00 MiB` of RAM headroom per invocation** and shrinks uploaded Wasm by `16.0%`. On CPU fee alone, `123k` fewer host instructions is only `~37 stroops` (`~$0.000004` at `$0.11/XLM`) — do not hype CPU dollar savings.

All 4 workspace contracts confirmed `__stack_pointer = 16384` and `mem_min_pages = 1`:
- `demo_target.wasm`: `2,639 B`
- `oz1080_repro.wasm`: `2,747 B`
- `tollbox_account.wasm`: `9,251 B` v2 (Ed25519 + `ML-DSA-65` + WebAuthn Passkey `secp256r1`; v1 was `5,730 B`)
- `tollbox_paymaster.wasm`: `29,593 B`

---

## 2. Live Testnet Execution Costs (First-Tx Persistent State Creation)

Measured via Horizon Testnet (`successful: true`) and `simulateTransaction`:

| Flow (Protocol 30 Testnet) | Ledger | CPU Instructions | Tx Size (Bytes) | Fee Charged (Stroops / XLM) | USD Equiv (`@$0.1095/XLM`) |
|---|---:|---:|---:|---:|---:|
| `Ed25519 C...` `relay_with_fee` → `stamp` (`0.00 XLM` user, first tx) | `6511796` | `4,705,551` | `2,588 B` | `269,707` (`0.0269707 XLM`) | **`$0.00295`** |
| **Passkey `secp256r1 C...`** `relay_with_fee` → `stamp` (WebAuthn low-S, first tx) | `6520940` | — | `2,852 B` | `274,285` (`0.0274285 XLM`) | **`$0.00300`** |
| **`ML-DSA-65 C...`** `relay_with_fee` → `stamp` (`CAP-87`, 2-pass sim, first tx) | `6511800` | `6,748,927` | `5,836 B` | `277,399` (`0.0277399 XLM`) | **`$0.00304`** |
| `CAP-84 W...` Tenant `#1` `relay_sponsored` → `ping` (first tx) | `6511803` | — | — | `293,209` (`0.0293209 XLM`) | **`$0.00321`** |
| Unpatched `oz1080-repro` (`Lazy` exploit on existing allowance) | `6511812` | — | — | `16,841` (`0.0016841 XLM`) | `$0.00018` |

### Key Economic Takeaways
1. **`Passkey` & `ML-DSA-65` vs `Ed25519` Delta:** Native WebAuthn Passkey (`secp256r1`) adds only **`+264 B`** and **`+4,578` stroops (`+$0.000050`, `+1.70%`)** vs Ed25519. Post-quantum FIPS 204 `ML-DSA-65` adds **`+2,043,376` CPU instructions (`+43.4%`)** and **`+3,248 B` tx payload**, but only **`+7,692` stroops (`+$0.000084`, `+2.85%`)** on a first-time Testnet call!
2. **Why `0.005 USDC` (`50,000` units) Floor Beats Flat `$0.0009`:** Creating a user's first `NextNonce` + `UserLastLedger` persistent entries cost `$0.00295`–`$0.00304` on live Testnet. A flat `$0.0009` fee (`soroban-gaskit`) loses money on first-time users unless subsidized; Tollbox's `0.005 USDC` floor covers first-tx rent cleanly (and self-hosters can configure `min_fee_units = 0`).
3. **Sequential `NextNonce` In-Place Advantage:** Updating an existing `Persistent` nonce entry avoids creating new archival state entries on every call (unlike per-tx `Persistent` nonces). Note: Mainnet enforces `min_persistent_ttl = 120d` (`2,073,600` ledgers) on initial creation.
4. **Live Reflector CEX Quote Check (`tollbox-paymaster::quote_fee`):**
   - `20,000 stroops` (`0.002 XLM`) → `raw = 2,191` (`0.0002191 USDC`), `buffered (+2%) = 2,235`, `final = 50,000` (`min_floor_applied: true`).
   - `10,000,000 stroops` (`1.00 XLM`) → `raw = 1,095,298`, `buffered = final = 1,117,204` (`0.1117204 USDC`, `min_floor_applied: false`).
