# Security Policy & Threat Model — Tollbox

## 1. Zero-BN254 Posture (Dec 6, 2026 Advisory)
Following the December 6, 2026 Ethereum Foundation advisory warning that `BN254` (`alt_bn128`) should be treated as classically insecure, **Tollbox uses ZERO BN254 cryptography**. All signature verification uses native Soroban `Ed25519`, WebAuthn Passkey `secp256r1` (strict low-S, `UP` flag, `webauthn.get`, exact unpadded base64url challenge), and NIST FIPS 204 `ML-DSA-65` (`CAP-87`).

## 2. Vulnerabilities Addressed & Credits

| Issue / Advisory | Exact Scope & Attack Vector | Tollbox Mitigation | Verified Test |
|---|---|---|---|
| **[`OpenZeppelin/stellar-contracts#1080`](https://github.com/OpenZeppelin/stellar-contracts/issues/1080)** *(OPEN, PR `#1081` OPEN)* | `collect_fee_and_invoke` omits `user` from signed args. Exploitable when (a) two classic `G...` accounts share a signer, (b) `FeeAbstractionApproval::Lazy` reuses allowance, (c) target needs no user auth & succeeds again, (d) entry uses legacy V1 `SOROBAN_CREDENTIALS_ADDRESS` (`preimage 9`). *`stellar-accounts` is NOT affected.* | `user` is element `0` inside `user.require_auth_for_args(...)` alongside `fee_token`, `fee_recipient`, `xlm_stroops`, `max_fee_amount`, `expiration_ledger`, `nonce`, `target_contract`, `target_wasm_hash`, `target_fn`, `target_args`, and `max_oracle_age_secs`. | Rust test + live Testnet side-by-side (`oz1080-repro` drained `0.005 USDC`; `tollbox-paymaster` returned `Error(Auth, InvalidAction)`). |
| **[`OpenZeppelin/stellar-contracts#875`](https://github.com/OpenZeppelin/stellar-contracts/issues/875)** | `approve(max_fee_amount)` + `transfer_from(fee_amount)` leaves residual lingering allowance. | `relay_with_fee` calls **direct `token.transfer(&user, &fee_recipient, &fee_amount)`**. Zero `approve`, zero lingering allowance. | Rust test (`allowance == 0`) + live Testnet tx `80378fdd...` (`allowance == 0`). |
| **Caller-Supplied `xlm_stroops` Theft** | Soroban contracts cannot read outer transaction envelope `fee`. An unsigned `xlm_stroops` argument lets a rogue relayer charge 100% of `max_fee_amount` or tenant deposit. | `relay_with_fee` binds `xlm_stroops` AND `fee_recipient` inside `user`'s signature. `relay_sponsored` requires `TenantRelayer` allowlist, enforces `xlm_stroops <= per_tx_cap_xlm_stroops`, and pays strictly to the sponsor-set `fee_recipient`. | Rust test inspecting exact `env.auths()` args + `PerTxCapExceeded` & `RelayerNotApproved` tests. |
| **Unauthenticated Tenant Daily-Cap Griefing** | Passing a victim's `tenant_id` into user-paid `relay_with_fee` could lock out a tenant's daily cap. | `relay_with_fee` accepts **no** `tenant_id` and enforces only per-`user` cooldown. `TenantDaySpent` is debited exclusively inside allowlisted `relay_sponsored`. | `relay_with_fee_never_griefs_tenant_daily_cap` test. |
| **[`OpenZeppelin/stellar-contracts#1028`](https://github.com/OpenZeppelin/stellar-contracts/issues/1028)** *(Credit: [`karagozemin/CODEPIN`](https://github.com/karagozemin/CODEPIN))* | Target contract Wasm can change between signing and execution; R2 self-swap masquerading defeats checks run inside target `require_auth`. | `validation::validate_target_call` verifies `target_contract.executable() == Some(Executable::Wasm(target_wasm_hash))` **before** calling the target. | `TargetWasmMismatch` & `TargetNotWasm` tests. |
| **Self-Target / Reentrancy / Argument Injection** | Passing the paymaster itself (plain or `MuxedAddress`) as `target_contract` or nested inside `target_args` could abuse paymaster token authority. | Rejects `target_contract == self`, `target_contract == fee_token`, and recursively scans `Vec`/`Map` (max depth `8`) rejecting plain or muxed `self` addresses. | Nested `Map -> Vec -> MuxedAddress(self, 77)` test returns `SelfAddressInArgs`. |
| **[`stellar/stellar-protocol#2091`](https://github.com/orgs/stellar/discussions/2091)** | 13 of 20 mainnet ML-DSA Wasms pass an empty FIPS 204 context tag, enabling cross-protocol signature confusion on reused keys. | `tollbox-account` enforces non-empty domain-separated context `b"stellar-soroban-auth/v1"` matching the `#2091` recommendation for unmodified `signature_payload`. | Live Testnet proof `f2ff8b7a...` succeeded; empty-context signature rejected. |
| **`CAP-84 W...` Storage Key Misuse** | Using raw `MuxedAddress` as a Soroban storage key mixes identities unexpectedly. | `deposit_for_tenant` verifies `mux_target.address() == self`, extracts `mux_id = id().unwrap_or(0)`, and stores strictly under `(u64, u64, Address)`. | `deposit_decomposes_cap84_muxed_address_and_rejects_wrong_target` test. |
| **`CAP-78` Testnet TTL Eviction** | Testnet `Temporary` TTL floor is `720` ledgers (~1h). | All critical state (`NextNonce`, cooldowns, tenant policies/balances/daily spend) uses `Persistent` storage extended with `extend_ttl_with_limits(518_400, 17_280, 518_400)`. | Verified across live Testnet deployments. |
| **Oracle Staleness / Skew / Overflow** | Stale or manipulated prices drain relayers or revert unexpectedly. | Uses live Reflector SEP-40 CEX (`CCYOZ...`), rejects `price <= 0`, future skew `> 60s`, and age `> min(global 900s, caller override)`. Uses `u128` `checked_mul` + ceiling division + `200 bps` FX buffer. | 250-case deterministic property sweep + overflow + stale + future tests. |

## 3. Web Relayer Trust Boundary (`apps/web/src/app/api/*`)
- Server holds a **Testnet-only** `RELAYER_SECRET_KEY` via runtime env var (never committed, never returned, never bundled to client).
- Client generates `Ed25519` and `ML-DSA-65` private keys strictly in browser memory (`Wipe Key` zeroes `pqSecret` buffer and drops refs), or delegates `secp256r1` keys to the device WebAuthn Passkey authenticator.
- `POST /api/relay` reconstructs the `tollbox-paymaster::relay_with_fee` call targeting only `demo-target::stamp`, validates signer address matches `accountId`, checks WebAuthn bounds (`authenticatorData >= 37 B`, `clientDataJSON <= 1024 B`, `64 B` low-S signature), caps envelope max bid at `0.5 XLM` (`5_000_000` stroops; actual charged fee `~0.028 XLM`), enforces `Origin` check, and applies per-IP sliding-window throttling.
- `POST /api/provision` enforces strict byte-length validation (`32 B` Ed25519 / `65 B` uncompressed `0x04` Passkey P-256 / `1952 B` ML-DSA-65), drips `0.02` Circle Testnet USDC only to `C...` accounts holding `< 0.05 USDC`, and never exposes arbitrary token transfers.
- Security headers: `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, and strict CSP (`frame-ancestors 'none'`, `object-src 'none'`, `base-uri 'self'`). Zero `.innerHTML` / `dangerouslySetInnerHTML` anywhere in source.

## 4. Known Limitations (Honest Scope)
- **Unaudited hackathon contracts:** Do not deploy `tollbox-paymaster` or `tollbox-account` to mainnet without an independent smart-contract audit.
- **`oz1080-repro` is intentionally vulnerable:** Deployed on Testnet strictly for side-by-side comparison. Never deploy to mainnet.
- **No `Contract::self` privilege rule:** Operators must never assign privileged roles (e.g., SAC admin, `Ownable` owner) to the paymaster contract address.
- **Serverless rate limits are best-effort:** Per-IP counters reset on cold starts; economic protection relies on on-chain cooldowns, caps, and the `0.005 USDC` floor.
- **Classic `G...` reserve:** Classic accounts cannot hold `0.00 XLM` (Stellar requires `1.5 XLM` for base + USDC trustline reserve).

## 5. Automated Security Scans (`2026-12-30`)
- **`gitleaks`:** `0` leaks detected across git history.
- **`semgrep` (`p/typescript`, `p/rust`):** `0` findings.
- **`osv-scanner` (`Cargo.lock`):** `0` Critical/High/Medium/Low findings. Flags `crypto-bigint v0.5.5` (`RUSTSEC-2026-0387`) and `paste v1.0.15` (`RUSTSEC-2024-0436`) strictly as **host-side transitive dependencies** pulled by `soroban-env-host v30.0.1` (used only in local tests, never compiled into our `wasm32v1-none` contracts).

## 6. Full-Stack Audit Findings (`2026-12-30`)
| ID | Layer & Severity | Finding | Status |
|---|---|---|---|
| `SC-01` | Contract (`Low-Med`) | `configure_tenant` updates `TenantPolicy` without clearing previously approved `TenantRelayer` keys. Operators rotating relayers must explicitly revoke old keys via `set_tenant_relayer(..., false)`. | Documented (preserves deployed Testnet hash) |
| `SC-02` | Contract (`Low-Med`) | In `relay_sponsored`, `user_auth_args` binds `tenant_id` and `mux_id` but not `fee_token`/`xlm_stroops`. Mitigated by `TenantRelayer` allowlist, `per_tx_cap_xlm_stroops`, `daily_cap_units`, and sponsor-set `fee_recipient` (user never pays on sponsored path). | Documented |
| `SC-03` | Contract (`Info`) | Strict Checks-Effects-Interactions verified across `withdraw_tenant`, `relay_with_fee`, and `relay_sponsored` (nonce, cooldown, spend, and balance updated before external calls). Zero BN254; zero `timestamp_ms()`. | Verified |
| `API-01` | API (`Medium`) | `POST /api/attack` previously ran `getAccount` / `getLatestLedger` outside `try/catch` and returned `500` on invalid input. | Fixed (guarded + validated before RPC; `BadRequestError` maps malformed hex/numeric/XDR to `HTTP 400`) |
| `API-02` | API (`Medium`) | `POST /api/attack` (`nonce`) checked `startsWith("C")` without full address validation or verifying `next_nonce > 0` before overriding canonical `CAOISX...`. | Fixed (`isValidAddress` + live `next_nonce` check) |
| `UI-01` | CSS (`High`) | `overflow-x: hidden` on `html, body` can interfere with Chromium sticky/scroll compositing. | Fixed (moved to `overflow-x-clip` on root wrapper) |
| `CI-01` | CI (`Low`) | Workflow lacked stack benchmark assertion and secret scan; `package.json` kept removed Next.js 16 `next lint`. | Fixed (`ci.yml` + `package.json`) |

