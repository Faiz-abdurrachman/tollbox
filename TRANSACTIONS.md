# Verified Testnet Transactions (`TRANSACTIONS.md`)

All transactions below executed live on **Stellar Testnet (`Test SDF Network ; September 2015`, Protocol `30`)** on `2026-12-29` / `2026-12-30` (UTC/WIB).

## Identities (Testnet Only)
- **Deployer:** `GBPMUMW5Z5Z2EBMTRAZ5B43YJHE5Q2RFFTPHZGMBAGXXSP2M3YX7XP76`
- **Relayer Treasury:** `GDTPGUANR2KIFIM6ABSL4LAZSCXYT376GX6PKJZ3UVCXKJWTAAXD3SFG`
- **Circle Testnet USDC SAC:** `CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA`
- **Reflector SEP-40 CEX:** `CCYOZJCOPG34LLQQ7N24YXBM7LL62R7ONMZ3G6WZAAYPB5OYKOMJRN63`

## Treasury Setup (Genuine Circle Testnet USDC via SDEX)
| Step | Hash | Explorer |
|---|---|---|
| Add Circle USDC trustline on `tollbox-relayer` | `7f697b286c8b206b842a1be342c11a11822b7cbd7a4330de0e9ac654cce6b91f` | [View](https://stellar.expert/explorer/testnet/tx/7f697b286c8b206b842a1be342c11a11822b7cbd7a4330de0e9ac654cce6b91f) |
| SDEX path-payment smoke (50 stroops) | `f82f0d5162696cf73fef6530ffec07c61b45e541a2db59c811f5528761ae526b` | [View](https://stellar.expert/explorer/testnet/tx/f82f0d5162696cf73fef6530ffec07c61b45e541a2db59c811f5528761ae526b) |
| SDEX path-payment (`100.00` real Circle Testnet USDC) | `569f0610a8a7237989723ec28a4e36a75bb0cf015e474b880fa991ddabdf4ee8` | [View](https://stellar.expert/explorer/testnet/tx/569f0610a8a7237989723ec28a4e36a75bb0cf015e474b880fa991ddabdf4ee8) |

## Core Protocol 30 Proof Transactions
| Proof | Account / Target | Ledger | Fee (XLM) | Result / Detail | Hash & Explorer |
|---|---|---:|---:|---|---|
| **Flow A1 — True `0.00 XLM` Ed25519 `C...`** | `CAOISXHUMNII2XFQB7XMRQKU2DZD3JPDUSZYATPVZMPPL6DAW6HDPULG` | `6511796` | `0.0269707` | `SUCCESS` · `4,705,551` CPU · `2,588 B` · `0.005` Circle USDC fee · **`allowance = 0`** (`OZ#875`-free) | [`80378fdd93...`](https://stellar.expert/explorer/testnet/tx/80378fdd93b9c337f184d09dfea6944fd17e8db8a90b33c207e25f45a6ff3b93) |
| **Flow A2 — True `0.00 XLM` `ML-DSA-65 C...` (`CAP-87`)** | `CCVIKH3L3ZVD24HPHOM7JTANES2GXLYB5G66P2O6AFTMVT5OKUG5G4FL` | `6511800` | `0.0277399` | `SUCCESS` · `6,748,927` CPU · `5,836 B` · 2-pass sim · context `stellar-soroban-auth/v1` · empty context **rejected** (`#2091`) | [`f2ff8b7aec...`](https://stellar.expert/explorer/testnet/tx/f2ff8b7aecc2ad2e6c651253770eeee8b1fcc56d5fa89106e8c8ccb20bd3460c) |
| **Flow B — `CAP-84 W...` Sponsored Tenant `#1`** | `WBKC45NYHNWHNYVETKTNPC65S52UTOGCRIW6R2MDNZSG56GWIV3UQAAAAAAAAAYXNEP2Y` (`mux_id = 202601`) | `6511803` | `0.0293209` | `SUCCESS` · tenant balance `0.050 → 0.045` USDC · `day_spent = 0.005` USDC | [`e5e122e086...`](https://stellar.expert/explorer/testnet/tx/e5e122e08669d08b97306a7b301119c0eb1ba6ad41b418c965a79879036c7e96) |
| **Attack #1 (Baseline) — `OZ#1080` V1 `preimage 9` Replay** | `CBXR3V2IAXYIRG322IU3KB46P6IPSG7UR6ABAFHZ7X564HGTMMH7GCZU` | `6511812` | `0.0016841` | `EXPLOITED` · `victimB` drained `500,000 → 450,000` (`-0.005` real Circle USDC) | [`3c3f0e4b6b...`](https://stellar.expert/explorer/testnet/tx/3c3f0e4b6b77d3ac5cf21ac2c8830a7388bcca31378a9954ce21fdc3ac7727d9) |
| **Live Browser E2E — Deploy `ML-DSA-65 C...`** (`tollbox-two.vercel.app`) | `CDPKQMYBWFR7RDXZRHJMEWPYST434EWC6PD3RMDW4WG4TMIXS6YB5DBZ` | — | — | `SUCCESS` · browser-generated FIPS 204 pubkey (`1,952 B`) | [`f782e61269...`](https://stellar.expert/explorer/testnet/tx/f782e61269d4bce5d807f12fa1d82b35197b1e8c1fd1aff91fe2356a028b96d4) |
| **Live Browser E2E — Drip `0.02` Circle USDC** | `CDPKQMYBWFR7RDXZRHJMEWPYST434EWC6PD3RMDW4WG4TMIXS6YB5DBZ` | — | — | `SUCCESS` · funded `0.02` real Circle Testnet USDC (`0.0000000 XLM`) | [`e3d02675d2...`](https://stellar.expert/explorer/testnet/tx/e3d02675d2c8e4ac04450fd8ae25c13f295358060472bf6ff9311df2a5f2224b) |
| **Live Browser E2E — `ML-DSA-65` Relay Cleared** | `CDPKQMYBWFR7RDXZRHJMEWPYST434EWC6PD3RMDW4WG4TMIXS6YB5DBZ` | `6512035` | `0.0314608` | `CLEARED` · `6,755,330` CPU · `5,836 B` · `0.005` USDC charged (`0.015` left) · `allowance = 0` · context `stellar-soroban-auth/v1` | [`bf5f9271b0...`](https://stellar.expert/explorer/testnet/tx/bf5f9271b0b99383899c4e06b8e780743ed1e2fdda9eb6cd4e01f9db797be734) |
| **Account v2 Wasm Upload (`secp256r1` Passkey)** | Wasm `85db146d...` (`9,251 B`, `16 KiB` stack) | — | — | `UPLOADED` · preserves Ed25519 & `ML-DSA-65`, adds native WebAuthn P-256 verification | [`f07713c101...`](https://stellar.expert/explorer/testnet/tx/f07713c101a4cc4bc7013be05d0705157ffe8cb576949768c81c93965855fde8) |
| **Flow A3 — Deploy Passkey `C...` Account** | `CD7ZIJUWCUGSVAJBUDCIM6FSCJGXZTWE4IRZ3XNTGGL2DS56CQLYJ2IE` | — | — | `SUCCESS` · 65B uncompressed SEC1 P-256 pubkey (`0.0000000 XLM`) | [`c9f33a4606...`](https://stellar.expert/explorer/testnet/tx/c9f33a4606761affa201ebc81b51ec8ea5af2d07b3cf4d555c8f77473e4ea672) |
| **Flow A3 — Drip `0.02` Circle USDC** | `CD7ZIJUWCUGSVAJBUDCIM6FSCJGXZTWE4IRZ3XNTGGL2DS56CQLYJ2IE` | — | — | `SUCCESS` · funded `0.02` real Circle Testnet USDC (`0.0000000 XLM`) | [`2d43f4010b...`](https://stellar.expert/explorer/testnet/tx/2d43f4010b141f29c1121bcbddc6063f69cf92fc6756299bf5cff395dcf4601b) |
| **Flow A3 — True `0.00 XLM` Passkey (`secp256r1`) Relay** | `CD7ZIJUWCUGSVAJBUDCIM6FSCJGXZTWE4IRZ3XNTGGL2DS56CQLYJ2IE` | `6520940` | `0.0274285` | `CLEARED` · `2,852 B` · low-S WebAuthn assertion (`UP=0x01`, `webauthn.get`, exact b64url challenge) · `0.005` USDC charged (`0.015` left) · `allowance = 0` | [`b1e63215d4...`](https://stellar.expert/explorer/testnet/tx/b1e63215d4dc88515fba77531add8daadf835a2ebc5f90e9a8c59c9c1a155f76) |

## Negative-Path RPC Rejection Proofs (Simulation Errors)
Because Soroban RPC rejects invalid authorization and contract traps pre-inclusion, these negative proofs are verified directly against live Protocol 30 RPC (`scripts/spike-testnet.mjs`, `scripts/verify-passkey-testnet.mjs`, and web Proof Lab `/api/attack`):
- **Attack #1 (Patched `tollbox-paymaster`):** Identical swapped V1 `preimage 9` auth → **`HostError: Error(Auth, InvalidAction)`**
- **Attack #2 (Spent Nonce `0`):** Re-submit `nonce = 0` on `CAOISX...` → **`HostError: Error(Contract, #10)` (`TollboxError::InvalidNonce`)**
- **Attack #3 (Tight Oracle Bound `1s`):** `quote_fee(..., 1)` vs live Reflector CEX (`300s` cadence) → **`HostError: Error(Contract, #14)` (`TollboxError::StaleOraclePrice`)**
- **`ML-DSA-65` Empty Context (`#2091`):** Signature without `stellar-soroban-auth/v1` → **REJECTED**
- **Passkey High-S Malleability (`#8`):** High-S P-256 ECDSA assertion on `CD7ZIJ...` → **`HostError: Error(Auth, InvalidAction)`**
- **Passkey Wrong Challenge (`#6`):** Mismatched base64url challenge on `CD7ZIJ...` → **`HostError: Error(Auth, InvalidAction)`**
