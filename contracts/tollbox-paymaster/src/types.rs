//! Shared storage types, events, and error definitions for `tollbox-paymaster`.

use soroban_sdk::{contracterror, contractevent, contracttype, Address, BytesN, Symbol, Vec};

/// Ledgers to extend persistent/instance entries (~30 days at ~5s/ledger).
pub const PERSISTENT_EXTEND_TO: u32 = 518_400;
/// Skip TTL writes if remaining extension delta is below ~1 day.
pub const PERSISTENT_MIN_EXT: u32 = 17_280;
/// Cap any single extension delta to ~30 days (`CAP-78`).
pub const PERSISTENT_MAX_EXT: u32 = 518_400;

/// Ledgers per day bucket (~17,280 at 5s/ledger).
pub const LEDGERS_PER_DAY: u32 = 17_280;
/// Maximum basis points denominator (100.00%).
pub const BPS_DENOMINATOR: i128 = 10_000;
/// Maximum permitted FX/slippage buffer (25.00%) to bound admin misconfiguration.
pub const MAX_FX_BUFFER_BPS: u32 = 2_500;
/// Maximum recursion depth when scanning `target_args` for self-address injection.
pub const MAX_ARG_SCAN_DEPTH: u32 = 8;
/// Maximum accepted future skew for oracle timestamps (seconds).
pub const MAX_ORACLE_FUTURE_SKEW_SECS: u64 = 60;

/// Reflector SEP-40 asset identifier (matches live Testnet `CCYOZ...` interface).
#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub enum ReflectorAsset {
    Stellar(Address),
    Other(Symbol),
}

/// Reflector SEP-40 price record.
#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct PriceData {
    pub price: i128,
    pub timestamp: u64,
}

/// Global paymaster configuration stored in instance storage.
#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Config {
    pub admin: Address,
    pub oracle: Address,
    pub xlm_oracle_asset: ReflectorAsset,
    pub max_oracle_age_secs: u64,
    pub fx_buffer_bps: u32,
    pub user_cooldown_ledgers: u32,
    pub paused: bool,
}

/// Per-fee-token configuration enabling USDC, EURC, or additional SEP-40-quoted tokens.
#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct FeeTokenConfig {
    pub oracle_asset: ReflectorAsset,
    pub decimals: u32,
    pub min_fee_units: i128,
    pub enabled: bool,
}

/// Multi-tenant sponsorship policy keyed strictly by `u64` tenant ID (decomposed from `CAP-84 W...`).
#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct TenantPolicy {
    pub sponsor: Address,
    pub fee_recipient: Address,
    pub daily_cap_units: i128,
    pub per_tx_cap_xlm_stroops: i128,
    pub min_cooldown_ledgers: u32,
    pub active: bool,
}

/// Quote preview returned by `quote_fee` and emitted inside receipts.
#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct FeeQuote {
    pub raw_fee_units: i128,
    pub buffered_fee_units: i128,
    pub final_fee_units: i128,
    pub xlm_price_usd: i128,
    pub token_price_usd: i128,
    pub oracle_timestamp: u64,
    pub oracle_decimals: u32,
    pub min_floor_applied: bool,
}

/// Public receipt summary returned from `relay_with_fee` and `relay_sponsored`.
#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct RelayReceipt {
    pub fee_charged: i128,
    pub nonce_used: u64,
    pub oracle_timestamp: u64,
    pub target_wasm_hash: BytesN<32>,
    pub ledger_sequence: u32,
}

/// Storage keys. Note: `MuxedAddress` (`CAP-84 W...`) is NEVER stored directly as a key;
/// muxed IDs are always decomposed into `(Address, u64)` first.
#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub enum DataKey {
    Config,
    FeeToken(Address),
    /// Monotonic sequential per-user nonce updated in place (`$0` marginal rent after creation).
    NextNonce(Address),
    /// Last ledger sequence where `user` called `relay_with_fee` (per-user cooldown).
    UserLastLedger(Address),
    Tenant(u64),
    TenantBalance(u64, Address),
    TenantDaySpent(u64, Address, u32),
    TenantUserLastLedger(u64, Address),
    TenantRelayer(u64, Address),
    TenantFnAllowed(u64, Address, Symbol),
    /// Muxed deposit attribution counter keyed by `(tenant_id, mux_id, token)`.
    MuxedTotal(u64, u64, Address),
}

/// Contract error codes (all surfaced explicitly in SDK, UI, and `SECURITY.md`).
#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq, PartialOrd, Ord)]
#[repr(u32)]
pub enum TollboxError {
    AlreadyInitialized = 1,
    NotInitialized = 2,
    Unauthorized = 3,
    Paused = 4,
    InvalidConfig = 5,
    FeeTokenNotAllowed = 6,
    InvalidFeeAmount = 7,
    FeeExceedsMax = 8,
    Expired = 9,
    InvalidNonce = 10,
    CooldownActive = 11,
    OraclePriceMissing = 12,
    OraclePriceInvalid = 13,
    StaleOraclePrice = 14,
    FutureOraclePrice = 15,
    MathOverflow = 16,
    SelfTargetForbidden = 17,
    TargetIsFeeToken = 18,
    SelfAddressInArgs = 19,
    TargetArgDepthExceeded = 20,
    TargetNotWasm = 21,
    TargetWasmMismatch = 22,
    TenantNotFound = 23,
    TenantInactive = 24,
    RelayerNotApproved = 25,
    PerTxCapExceeded = 26,
    TenantDailyCapExceeded = 27,
    InsufficientTenantBalance = 28,
    FunctionNotAllowed = 29,
    InvalidMuxTarget = 30,
    InvalidAmount = 31,
}

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct FeeRelayed {
    #[topic]
    pub user: Address,
    #[topic]
    pub target_contract: Address,
    pub fee_token: Address,
    pub fee_charged: i128,
    pub xlm_stroops: i128,
    pub nonce: u64,
    pub oracle_timestamp: u64,
    pub target_fn: Symbol,
}

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct SponsoredRelayed {
    #[topic]
    pub tenant_id: u64,
    #[topic]
    pub user: Address,
    pub mux_id: u64,
    pub relayer: Address,
    pub target_contract: Address,
    pub fee_token: Address,
    pub fee_charged: i128,
    pub xlm_stroops: i128,
    pub nonce: u64,
    pub target_fn: Symbol,
}

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct TenantDeposited {
    #[topic]
    pub tenant_id: u64,
    #[topic]
    pub token: Address,
    pub mux_id: u64,
    pub from: Address,
    pub amount: i128,
}

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct TenantWithdrawn {
    #[topic]
    pub tenant_id: u64,
    #[topic]
    pub token: Address,
    pub to: Address,
    pub amount: i128,
}

/// Convenience helper for passing an allowlisted relayer list during tenant creation.
#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct TenantSetup {
    pub sponsor: Address,
    pub fee_recipient: Address,
    pub daily_cap_units: i128,
    pub per_tx_cap_xlm_stroops: i128,
    pub min_cooldown_ledgers: u32,
    pub relayers: Vec<Address>,
}
