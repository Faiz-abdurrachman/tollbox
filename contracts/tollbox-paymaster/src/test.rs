#![cfg(test)]

use super::*;
use crate::oracle::compute_fee_quote;
use soroban_sdk::{
    contract, contractimpl, contracttype, symbol_short,
    testutils::{Address as _, AuthorizedFunction, Ledger as _, MuxedAddress as _},
    token::{StellarAssetClient, TokenClient},
    Address, BytesN, Env, IntoVal, Map, MuxedAddress, Symbol, Val, Vec,
};

// ---------------- Minimal Mock Oracle (Reflector SEP-40 shape) ----------------

#[contracttype]
#[derive(Clone)]
enum OracleKey {
    Decimals,
    Price(ReflectorAsset),
}

#[contract]
struct MockReflector;

#[contractimpl]
impl MockReflector {
    pub fn set_decimals(env: Env, d: u32) {
        env.storage().instance().set(&OracleKey::Decimals, &d);
    }

    pub fn set_price(env: Env, asset: ReflectorAsset, price: i128, timestamp: u64) {
        env.storage()
            .instance()
            .set(&OracleKey::Price(asset), &PriceData { price, timestamp });
    }

    pub fn decimals(env: Env) -> u32 {
        env.storage()
            .instance()
            .get(&OracleKey::Decimals)
            .unwrap_or(14)
    }

    pub fn lastprice(env: Env, asset: ReflectorAsset) -> Option<PriceData> {
        env.storage().instance().get(&OracleKey::Price(asset))
    }
}

// ---------------- Harness ----------------

fn assert_pm_err<T>(
    res: Result<Result<T, soroban_sdk::Error>, Result<TollboxError, soroban_sdk::InvokeError>>,
    expected: TollboxError,
) {
    assert_eq!(res.map(|_| ()), Err(Ok(expected)));
}

struct Fixture {
    env: Env,
    _admin: Address,
    relayer: Address,
    rogue_relayer: Address,
    fee_recipient: Address,
    sponsor: Address,
    user_a: Address,
    user_b: Address,
    oracle_id: Address,
    usdc_id: Address,
    eurc_id: Address,
    paymaster_id: Address,
    target_id: Address,
    target_wasm_hash: BytesN<32>,
}

const LIVE_XLM_PRICE: i128 = 10_920_291_571_061; // ~$0.109203 (14 decimals)
const LIVE_USDC_PRICE: i128 = 99_981_589_184_813; // ~$0.999816 (14 decimals)
const LIVE_EURC_PRICE: i128 = 106_289_148_631_141; // ~$1.062891 (14 decimals)
const NOW_TS: u64 = 1_798_581_146;
const NOW_SEQ: u32 = 6_511_500;
const MIN_FEE_USDC: i128 = 50_000; // $0.005 (7 decimals)
const DEFAULT_XLM_STROOPS: i128 = 20_000; // 0.002 XLM

const DEMO_TARGET_WASM: &[u8] =
    include_bytes!("../../../target/wasm32v1-none/release/demo_target.wasm");

fn setup() -> Fixture {
    let env = Env::default();
    env.mock_all_auths();
    env.ledger().with_mut(|li| {
        li.timestamp = NOW_TS;
        li.sequence_number = NOW_SEQ;
    });

    let admin = Address::generate(&env);
    let relayer = Address::generate(&env);
    let rogue_relayer = Address::generate(&env);
    let fee_recipient = Address::generate(&env);
    let sponsor = Address::generate(&env);
    let user_a = Address::generate(&env);
    let user_b = Address::generate(&env);

    let oracle_id = env.register(MockReflector, ());
    let oracle = MockReflectorClient::new(&env, &oracle_id);
    oracle.set_decimals(&14);
    oracle.set_price(
        &ReflectorAsset::Other(symbol_short!("XLM")),
        &LIVE_XLM_PRICE,
        &(NOW_TS - 60),
    );
    oracle.set_price(
        &ReflectorAsset::Other(symbol_short!("USDC")),
        &LIVE_USDC_PRICE,
        &(NOW_TS - 60),
    );
    oracle.set_price(
        &ReflectorAsset::Other(symbol_short!("EURC")),
        &LIVE_EURC_PRICE,
        &(NOW_TS - 60),
    );

    let token_admin = Address::generate(&env);
    let usdc_id = env
        .register_stellar_asset_contract_v2(token_admin.clone())
        .address();
    let eurc_id = env
        .register_stellar_asset_contract_v2(token_admin)
        .address();

    StellarAssetClient::new(&env, &usdc_id).mint(&user_a, &10_000_000);
    StellarAssetClient::new(&env, &usdc_id).mint(&user_b, &10_000_000);
    StellarAssetClient::new(&env, &usdc_id).mint(&sponsor, &50_000_000);
    StellarAssetClient::new(&env, &eurc_id).mint(&user_a, &10_000_000);

    let paymaster_id = env.register(
        TollboxPaymaster,
        (
            admin.clone(),
            oracle_id.clone(),
            ReflectorAsset::Other(symbol_short!("XLM")),
            900u64,
            200u32,
            2u32,
        ),
    );

    let pm = TollboxPaymasterClient::new(&env, &paymaster_id);
    pm.set_fee_token(
        &usdc_id,
        &ReflectorAsset::Other(symbol_short!("USDC")),
        &7,
        &MIN_FEE_USDC,
        &true,
    );
    pm.set_fee_token(
        &eurc_id,
        &ReflectorAsset::Other(symbol_short!("EURC")),
        &7,
        &MIN_FEE_USDC,
        &true,
    );

    let target_wasm_hash = env.deployer().upload_contract_wasm(DEMO_TARGET_WASM);
    let target_id = env
        .deployer()
        .with_address(
            Address::generate(&env),
            BytesN::from_array(&env, &[42u8; 32]),
        )
        .deploy_contract(
            soroban_sdk::ContractExecutable::Wasm(target_wasm_hash.clone()),
            (),
        );

    Fixture {
        env,
        _admin: admin,
        relayer,
        rogue_relayer,
        fee_recipient,
        sponsor,
        user_a,
        user_b,
        oracle_id,
        usdc_id,
        eurc_id,
        paymaster_id,
        target_id,
        target_wasm_hash,
    }
}

fn setup_tenant(f: &Fixture, tenant_id: u64, daily_cap: i128, per_tx_cap: i128, cooldown: u32) {
    let pm = TollboxPaymasterClient::new(&f.env, &f.paymaster_id);
    let mut relayers = Vec::new(&f.env);
    relayers.push_back(f.relayer.clone());
    pm.configure_tenant(
        &tenant_id,
        &TenantSetup {
            sponsor: f.sponsor.clone(),
            fee_recipient: f.fee_recipient.clone(),
            daily_cap_units: daily_cap,
            per_tx_cap_xlm_stroops: per_tx_cap,
            min_cooldown_ledgers: cooldown,
            relayers,
        },
        &true,
    );
    pm.set_tenant_fn_allowed(&tenant_id, &f.target_id, &symbol_short!("ping"), &true);
    pm.set_tenant_fn_allowed(&tenant_id, &f.target_id, &symbol_short!("stamp"), &true);
}

fn ping_args(env: &Env, tag: Symbol) -> Vec<Val> {
    let mut args = Vec::new(env);
    args.push_back(tag.into_val(env));
    args
}

// ---------------- Pure Oracle Math Tests ----------------

#[test]
fn compute_fee_quote_uses_ceiling_and_applies_floor() {
    let q = compute_fee_quote(
        DEFAULT_XLM_STROOPS,
        LIVE_XLM_PRICE,
        LIVE_USDC_PRICE,
        7,
        200,
        MIN_FEE_USDC,
        NOW_TS,
        14,
    )
    .unwrap();
    // 20_000 * 0.109203 / 0.999816 ≈ 2_185 stroops raw; +2% = 2_229 < 50_000 floor.
    assert!(q.raw_fee_units > 2_180 && q.raw_fee_units < 2_190);
    assert!(q.buffered_fee_units > q.raw_fee_units);
    assert_eq!(q.final_fee_units, MIN_FEE_USDC);
    assert!(q.min_floor_applied);
}

#[test]
fn compute_fee_quote_exceeds_floor_for_large_xlm_fee() {
    let q = compute_fee_quote(
        1_000_000, // 0.1 XLM
        LIVE_XLM_PRICE,
        LIVE_USDC_PRICE,
        7,
        200,
        MIN_FEE_USDC,
        NOW_TS,
        14,
    )
    .unwrap();
    assert!(!q.min_floor_applied);
    assert_eq!(q.final_fee_units, q.buffered_fee_units);
    assert!(q.final_fee_units > 109_000);
}

#[test]
fn compute_fee_quote_scales_eurc_lower_than_usdc_in_token_units() {
    let usdc_q = compute_fee_quote(
        2_000_000,
        LIVE_XLM_PRICE,
        LIVE_USDC_PRICE,
        7,
        200,
        0,
        NOW_TS,
        14,
    )
    .unwrap();
    let eurc_q = compute_fee_quote(
        2_000_000,
        LIVE_XLM_PRICE,
        LIVE_EURC_PRICE,
        7,
        200,
        0,
        NOW_TS,
        14,
    )
    .unwrap();
    // EURC ($1.063) > USDC ($1.000) so fewer EURC units pay the same XLM cost.
    assert!(eurc_q.raw_fee_units < usdc_q.raw_fee_units);
}

#[test]
fn compute_fee_quote_handles_decimals_above_and_below_seven() {
    let q18 = compute_fee_quote(
        100_000,
        LIVE_XLM_PRICE,
        LIVE_USDC_PRICE,
        18,
        0,
        0,
        NOW_TS,
        14,
    )
    .unwrap();
    let q6 = compute_fee_quote(
        100_000,
        LIVE_XLM_PRICE,
        LIVE_USDC_PRICE,
        6,
        0,
        0,
        NOW_TS,
        14,
    )
    .unwrap();
    assert!(q18.raw_fee_units > q6.raw_fee_units * 1_000_000_000);
}

#[test]
fn compute_fee_quote_rejects_zero_or_negative_prices() {
    assert_eq!(
        compute_fee_quote(10_000, 0, LIVE_USDC_PRICE, 7, 200, 0, NOW_TS, 14),
        Err(TollboxError::OraclePriceInvalid)
    );
    assert_eq!(
        compute_fee_quote(10_000, LIVE_XLM_PRICE, -5, 7, 200, 0, NOW_TS, 14),
        Err(TollboxError::OraclePriceInvalid)
    );
}

// ---------------- User-Paid `relay_with_fee` & OZ#1080 / OZ#875 Tests ----------------

#[test]
fn relay_with_fee_succeeds_with_zero_residual_allowance_and_binds_user_first() {
    let f = setup();
    let pm = TollboxPaymasterClient::new(&f.env, &f.paymaster_id);
    let usdc = TokenClient::new(&f.env, &f.usdc_id);
    let args = ping_args(&f.env, symbol_short!("hi"));
    let exp = NOW_SEQ + 100;

    let before_user = usdc.balance(&f.user_a);
    let before_recipient = usdc.balance(&f.fee_recipient);
    assert_eq!(pm.next_nonce(&f.user_a), 0);

    let (receipt, _res) = pm.relay_with_fee(
        &f.user_a,
        &f.usdc_id,
        &f.fee_recipient,
        &DEFAULT_XLM_STROOPS,
        &100_000,
        &exp,
        &0,
        &f.target_id,
        &f.target_wasm_hash,
        &symbol_short!("ping"),
        &args,
        &900,
    );

    // Inspect exact authorized arguments: `user` MUST be element 0 (OZ#1080 fix),
    // and `fee_recipient` + `xlm_stroops` MUST be signed (`CRITICAL-1` fix).
    let auths = f.env.auths();
    assert_eq!(auths.len(), 1);
    let (signer, inv) = &auths[0];
    assert_eq!(signer, &f.user_a);
    let AuthorizedFunction::Contract((c_addr, fn_sym, signed_args)) = &inv.function else {
        panic!("expected contract invocation");
    };
    assert_eq!(c_addr, &f.paymaster_id);
    assert_eq!(fn_sym, &Symbol::new(&f.env, "relay_with_fee"));
    let expected_signed: Vec<Val> = (
        f.user_a.clone(),
        f.usdc_id.clone(),
        f.fee_recipient.clone(),
        DEFAULT_XLM_STROOPS,
        100_000i128,
        exp,
        0u64,
        f.target_id.clone(),
        f.target_wasm_hash.clone(),
        symbol_short!("ping"),
        args.clone(),
        900u64,
    )
        .into_val(&f.env);
    assert_eq!(signed_args, &expected_signed);

    // OZ#875 immunity: direct `transfer` leaves ZERO allowance behind!
    assert_eq!(usdc.allowance(&f.user_a, &f.paymaster_id), 0);
    assert_eq!(receipt.fee_charged, MIN_FEE_USDC);
    assert_eq!(receipt.nonce_used, 0);
    assert_eq!(pm.next_nonce(&f.user_a), 1);
    assert_eq!(usdc.balance(&f.user_a), before_user - MIN_FEE_USDC);
    assert_eq!(
        usdc.balance(&f.fee_recipient),
        before_recipient + MIN_FEE_USDC
    );
}

#[test]
fn relay_with_fee_works_with_eurc() {
    let f = setup();
    let pm = TollboxPaymasterClient::new(&f.env, &f.paymaster_id);
    let eurc = TokenClient::new(&f.env, &f.eurc_id);
    let args = ping_args(&f.env, symbol_short!("eur"));
    let (receipt, _) = pm.relay_with_fee(
        &f.user_a,
        &f.eurc_id,
        &f.fee_recipient,
        &DEFAULT_XLM_STROOPS,
        &100_000,
        &(NOW_SEQ + 50),
        &0,
        &f.target_id,
        &f.target_wasm_hash,
        &symbol_short!("ping"),
        &args,
        &900,
    );
    assert_eq!(receipt.fee_charged, MIN_FEE_USDC);
    assert_eq!(eurc.balance(&f.fee_recipient), MIN_FEE_USDC);
}

#[test]
fn relay_with_fee_rejects_replayed_nonce() {
    let f = setup();
    let pm = TollboxPaymasterClient::new(&f.env, &f.paymaster_id);
    let args = ping_args(&f.env, symbol_short!("n1"));
    pm.relay_with_fee(
        &f.user_a,
        &f.usdc_id,
        &f.fee_recipient,
        &DEFAULT_XLM_STROOPS,
        &100_000,
        &(NOW_SEQ + 100),
        &0,
        &f.target_id,
        &f.target_wasm_hash,
        &symbol_short!("ping"),
        &args,
        &900,
    );
    f.env.ledger().with_mut(|li| li.sequence_number += 5);
    let res = pm.try_relay_with_fee(
        &f.user_a,
        &f.usdc_id,
        &f.fee_recipient,
        &DEFAULT_XLM_STROOPS,
        &100_000,
        &(NOW_SEQ + 100),
        &0, // stale nonce!
        &f.target_id,
        &f.target_wasm_hash,
        &symbol_short!("ping"),
        &args,
        &900,
    );
    assert_pm_err(res, TollboxError::InvalidNonce);
}

#[test]
fn relay_with_fee_rejects_expired_and_cooldown() {
    let f = setup();
    let pm = TollboxPaymasterClient::new(&f.env, &f.paymaster_id);
    let args = ping_args(&f.env, symbol_short!("cd"));

    let expired = pm.try_relay_with_fee(
        &f.user_a,
        &f.usdc_id,
        &f.fee_recipient,
        &DEFAULT_XLM_STROOPS,
        &100_000,
        &(NOW_SEQ - 1),
        &0,
        &f.target_id,
        &f.target_wasm_hash,
        &symbol_short!("ping"),
        &args,
        &900,
    );
    assert_pm_err(expired, TollboxError::Expired);

    pm.relay_with_fee(
        &f.user_a,
        &f.usdc_id,
        &f.fee_recipient,
        &DEFAULT_XLM_STROOPS,
        &100_000,
        &(NOW_SEQ + 100),
        &0,
        &f.target_id,
        &f.target_wasm_hash,
        &symbol_short!("ping"),
        &args,
        &900,
    );
    // Same ledger (cooldown = 2 ledgers).
    let cd = pm.try_relay_with_fee(
        &f.user_a,
        &f.usdc_id,
        &f.fee_recipient,
        &DEFAULT_XLM_STROOPS,
        &100_000,
        &(NOW_SEQ + 100),
        &1,
        &f.target_id,
        &f.target_wasm_hash,
        &symbol_short!("ping"),
        &args,
        &900,
    );
    assert_pm_err(cd, TollboxError::CooldownActive);
}

#[test]
fn relay_with_fee_rejects_fee_exceeding_max_and_paused() {
    let f = setup();
    let pm = TollboxPaymasterClient::new(&f.env, &f.paymaster_id);
    let args = ping_args(&f.env, symbol_short!("mx"));

    let over = pm.try_relay_with_fee(
        &f.user_a,
        &f.usdc_id,
        &f.fee_recipient,
        &DEFAULT_XLM_STROOPS,
        &(MIN_FEE_USDC - 1),
        &(NOW_SEQ + 100),
        &0,
        &f.target_id,
        &f.target_wasm_hash,
        &symbol_short!("ping"),
        &args,
        &900,
    );
    assert_pm_err(over, TollboxError::FeeExceedsMax);

    pm.set_config(
        &f.oracle_id,
        &ReflectorAsset::Other(symbol_short!("XLM")),
        &900,
        &200,
        &2,
        &true,
    );
    let paused = pm.try_relay_with_fee(
        &f.user_a,
        &f.usdc_id,
        &f.fee_recipient,
        &DEFAULT_XLM_STROOPS,
        &100_000,
        &(NOW_SEQ + 100),
        &0,
        &f.target_id,
        &f.target_wasm_hash,
        &symbol_short!("ping"),
        &args,
        &900,
    );
    assert_pm_err(paused, TollboxError::Paused);
}

#[test]
fn relay_with_fee_rejects_stale_and_future_oracle_prices() {
    let f = setup();
    let pm = TollboxPaymasterClient::new(&f.env, &f.paymaster_id);
    let oracle = MockReflectorClient::new(&f.env, &f.oracle_id);
    let args = ping_args(&f.env, symbol_short!("ora"));

    // User tightens max_oracle_age_secs to 30s while price is 60s old -> REVERT.
    let tight = pm.try_relay_with_fee(
        &f.user_a,
        &f.usdc_id,
        &f.fee_recipient,
        &DEFAULT_XLM_STROOPS,
        &100_000,
        &(NOW_SEQ + 100),
        &0,
        &f.target_id,
        &f.target_wasm_hash,
        &symbol_short!("ping"),
        &args,
        &30,
    );
    assert_pm_err(tight, TollboxError::StaleOraclePrice);

    // User tries to loosen max_oracle_age_secs beyond global 900s -> global still wins.
    oracle.set_price(
        &ReflectorAsset::Other(symbol_short!("XLM")),
        &LIVE_XLM_PRICE,
        &(NOW_TS - 1200),
    );
    let loose = pm.try_relay_with_fee(
        &f.user_a,
        &f.usdc_id,
        &f.fee_recipient,
        &DEFAULT_XLM_STROOPS,
        &100_000,
        &(NOW_SEQ + 100),
        &0,
        &f.target_id,
        &f.target_wasm_hash,
        &symbol_short!("ping"),
        &args,
        &99_999,
    );
    assert_pm_err(loose, TollboxError::StaleOraclePrice);

    // Future-skewed timestamp > 60s -> REVERT.
    oracle.set_price(
        &ReflectorAsset::Other(symbol_short!("XLM")),
        &LIVE_XLM_PRICE,
        &(NOW_TS + 120),
    );
    let future = pm.try_relay_with_fee(
        &f.user_a,
        &f.usdc_id,
        &f.fee_recipient,
        &DEFAULT_XLM_STROOPS,
        &100_000,
        &(NOW_SEQ + 100),
        &0,
        &f.target_id,
        &f.target_wasm_hash,
        &symbol_short!("ping"),
        &args,
        &900,
    );
    assert_pm_err(future, TollboxError::FutureOraclePrice);
}

#[test]
fn relay_with_fee_blocks_self_target_fee_token_wasm_mismatch_and_nested_self_args() {
    let f = setup();
    let pm = TollboxPaymasterClient::new(&f.env, &f.paymaster_id);
    let args = ping_args(&f.env, symbol_short!("sec"));

    // Target is paymaster itself.
    assert_pm_err(
        pm.try_relay_with_fee(
            &f.user_a,
            &f.usdc_id,
            &f.fee_recipient,
            &DEFAULT_XLM_STROOPS,
            &100_000,
            &(NOW_SEQ + 100),
            &0,
            &f.paymaster_id,
            &f.target_wasm_hash,
            &symbol_short!("ping"),
            &args,
            &900,
        ),
        TollboxError::SelfTargetForbidden,
    );

    // Target is fee token.
    assert_pm_err(
        pm.try_relay_with_fee(
            &f.user_a,
            &f.usdc_id,
            &f.fee_recipient,
            &DEFAULT_XLM_STROOPS,
            &100_000,
            &(NOW_SEQ + 100),
            &0,
            &f.usdc_id,
            &f.target_wasm_hash,
            &symbol_short!("ping"),
            &args,
            &900,
        ),
        TollboxError::TargetIsFeeToken,
    );

    // Wrong Wasm hash (`OZ#1028` / `CODEPIN` defense-in-depth).
    let bad_hash = BytesN::from_array(&f.env, &[9u8; 32]);
    assert_pm_err(
        pm.try_relay_with_fee(
            &f.user_a,
            &f.usdc_id,
            &f.fee_recipient,
            &DEFAULT_XLM_STROOPS,
            &100_000,
            &(NOW_SEQ + 100),
            &0,
            &f.target_id,
            &bad_hash,
            &symbol_short!("ping"),
            &args,
            &900,
        ),
        TollboxError::TargetWasmMismatch,
    );

    // Target is a classic account/SAC (not Wasm).
    assert_pm_err(
        pm.try_relay_with_fee(
            &f.user_a,
            &f.usdc_id,
            &f.fee_recipient,
            &DEFAULT_XLM_STROOPS,
            &100_000,
            &(NOW_SEQ + 100),
            &0,
            &f.eurc_id,
            &f.target_wasm_hash,
            &symbol_short!("ping"),
            &args,
            &900,
        ),
        TollboxError::TargetNotWasm,
    );

    // Nested self-address inside Map -> Vec -> MuxedAddress(self, 77).
    let mux_self = MuxedAddress::new(f.paymaster_id.clone(), 77);
    let mut inner_vec = Vec::<Val>::new(&f.env);
    inner_vec.push_back(mux_self.into_val(&f.env));
    let mut outer_map = Map::<Symbol, Vec<Val>>::new(&f.env);
    outer_map.set(symbol_short!("k"), inner_vec);
    let mut bad_args = Vec::<Val>::new(&f.env);
    bad_args.push_back(outer_map.into_val(&f.env));

    assert_pm_err(
        pm.try_relay_with_fee(
            &f.user_a,
            &f.usdc_id,
            &f.fee_recipient,
            &DEFAULT_XLM_STROOPS,
            &100_000,
            &(NOW_SEQ + 100),
            &0,
            &f.target_id,
            &f.target_wasm_hash,
            &symbol_short!("ping"),
            &bad_args,
            &900,
        ),
        TollboxError::SelfAddressInArgs,
    );
}

#[test]
fn relay_with_fee_never_griefs_tenant_daily_cap() {
    let f = setup();
    setup_tenant(&f, 7, 100_000, 100_000, 0);
    let pm = TollboxPaymasterClient::new(&f.env, &f.paymaster_id);
    let args = ping_args(&f.env, symbol_short!("grf"));

    pm.relay_with_fee(
        &f.user_a,
        &f.usdc_id,
        &f.fee_recipient,
        &DEFAULT_XLM_STROOPS,
        &100_000,
        &(NOW_SEQ + 100),
        &0,
        &f.target_id,
        &f.target_wasm_hash,
        &symbol_short!("ping"),
        &args,
        &900,
    );
    // Tenant 7's daily cap remains untouched (`0`).
    assert_eq!(pm.tenant_day_spent(&7, &f.usdc_id), 0);
}

// ---------------- Multi-Tenant CAP-84 W... Sponsored Flow Tests ----------------

#[test]
fn deposit_decomposes_cap84_muxed_address_and_rejects_wrong_target() {
    let f = setup();
    setup_tenant(&f, 42, 100_000, 50_000, 1);
    let pm = TollboxPaymasterClient::new(&f.env, &f.paymaster_id);

    let wrong_mux = MuxedAddress::new(f.target_id.clone(), 42);
    assert_eq!(
        pm.try_deposit_for_tenant(&f.sponsor, &42, &wrong_mux, &f.usdc_id, &500_000),
        Err(Ok(TollboxError::InvalidMuxTarget))
    );

    let mux_1 = MuxedAddress::new(f.paymaster_id.clone(), 101);
    let mux_2 = MuxedAddress::new(f.paymaster_id.clone(), 102);
    assert_eq!(
        pm.deposit_for_tenant(&f.sponsor, &42, &mux_1, &f.usdc_id, &300_000),
        300_000
    );
    assert_eq!(
        pm.deposit_for_tenant(&f.sponsor, &42, &mux_2, &f.usdc_id, &200_000),
        500_000
    );
    assert_eq!(pm.tenant_balance(&42, &f.usdc_id), 500_000);
    assert_eq!(pm.muxed_total(&42, &101, &f.usdc_id), 300_000);
    assert_eq!(pm.muxed_total(&42, &102, &f.usdc_id), 200_000);

    // Withdraw partial balance back to sponsor.
    assert_eq!(
        pm.withdraw_tenant(&42, &f.usdc_id, &f.sponsor, &100_000),
        400_000
    );
    assert_eq!(
        pm.try_withdraw_tenant(&42, &f.usdc_id, &f.sponsor, &999_999),
        Err(Ok(TollboxError::InsufficientTenantBalance))
    );
}

#[test]
fn relay_sponsored_enforces_relayer_allowlist_fn_allowlist_per_tx_cap_and_daily_cap() {
    let f = setup();
    // Daily cap allows 2 calls of MIN_FEE_USDC (50_000 each), blocks the 3rd!
    setup_tenant(&f, 99, 100_000, 50_000, 0);
    let pm = TollboxPaymasterClient::new(&f.env, &f.paymaster_id);
    let mux = MuxedAddress::new(f.paymaster_id.clone(), 9901);
    pm.deposit_for_tenant(&f.sponsor, &99, &mux, &f.usdc_id, &500_000);
    let args = ping_args(&f.env, symbol_short!("spn"));

    // Unapproved relayer -> REVERT.
    assert_pm_err(
        pm.try_relay_sponsored(
            &f.rogue_relayer,
            &99,
            &9901,
            &f.user_a,
            &f.usdc_id,
            &DEFAULT_XLM_STROOPS,
            &(NOW_SEQ + 100),
            &0,
            &f.target_id,
            &f.target_wasm_hash,
            &symbol_short!("ping"),
            &args,
            &900,
        ),
        TollboxError::RelayerNotApproved,
    );

    // Per-tx xlm_stroops cap exceeded -> REVERT.
    assert_pm_err(
        pm.try_relay_sponsored(
            &f.relayer,
            &99,
            &9901,
            &f.user_a,
            &f.usdc_id,
            &50_001,
            &(NOW_SEQ + 100),
            &0,
            &f.target_id,
            &f.target_wasm_hash,
            &symbol_short!("ping"),
            &args,
            &900,
        ),
        TollboxError::PerTxCapExceeded,
    );

    // Disallowed target fn -> REVERT.
    assert_pm_err(
        pm.try_relay_sponsored(
            &f.relayer,
            &99,
            &9901,
            &f.user_a,
            &f.usdc_id,
            &DEFAULT_XLM_STROOPS,
            &(NOW_SEQ + 100),
            &0,
            &f.target_id,
            &f.target_wasm_hash,
            &symbol_short!("get_pings"),
            &Vec::new(&f.env),
            &900,
        ),
        TollboxError::FunctionNotAllowed,
    );

    // First 2 sponsored calls succeed (total 100_000 == daily cap).
    pm.relay_sponsored(
        &f.relayer,
        &99,
        &9901,
        &f.user_a,
        &f.usdc_id,
        &DEFAULT_XLM_STROOPS,
        &(NOW_SEQ + 100),
        &0,
        &f.target_id,
        &f.target_wasm_hash,
        &symbol_short!("ping"),
        &args,
        &900,
    );
    pm.relay_sponsored(
        &f.relayer,
        &99,
        &9901,
        &f.user_b,
        &f.usdc_id,
        &DEFAULT_XLM_STROOPS,
        &(NOW_SEQ + 100),
        &0,
        &f.target_id,
        &f.target_wasm_hash,
        &symbol_short!("ping"),
        &args,
        &900,
    );
    assert_eq!(pm.tenant_day_spent(&99, &f.usdc_id), 100_000);
    assert_eq!(pm.tenant_balance(&99, &f.usdc_id), 400_000);

    // 3rd call hits daily cap -> REVERT.
    assert_pm_err(
        pm.try_relay_sponsored(
            &f.relayer,
            &99,
            &9901,
            &f.user_a,
            &f.usdc_id,
            &DEFAULT_XLM_STROOPS,
            &(NOW_SEQ + 100),
            &1,
            &f.target_id,
            &f.target_wasm_hash,
            &symbol_short!("ping"),
            &args,
            &900,
        ),
        TollboxError::TenantDailyCapExceeded,
    );

    // Next day bucket resets spend cleanly!
    f.env
        .ledger()
        .with_mut(|li| li.sequence_number += LEDGERS_PER_DAY);
    assert_eq!(pm.tenant_day_spent(&99, &f.usdc_id), 0);
    pm.relay_sponsored(
        &f.relayer,
        &99,
        &9901,
        &f.user_a,
        &f.usdc_id,
        &DEFAULT_XLM_STROOPS,
        &(NOW_SEQ + LEDGERS_PER_DAY + 100),
        &1,
        &f.target_id,
        &f.target_wasm_hash,
        &symbol_short!("ping"),
        &args,
        &900,
    );
    assert_eq!(pm.tenant_day_spent(&99, &f.usdc_id), 50_000);
}

#[test]
fn relay_sponsored_supports_revoking_relayer_and_user_auth_target() {
    let f = setup();
    setup_tenant(&f, 11, 500_000, 50_000, 0);
    let pm = TollboxPaymasterClient::new(&f.env, &f.paymaster_id);
    let mux = MuxedAddress::new(f.paymaster_id.clone(), 11);
    pm.deposit_for_tenant(&f.sponsor, &11, &mux, &f.usdc_id, &200_000);

    let mut stamp_args = Vec::<Val>::new(&f.env);
    stamp_args.push_back(f.user_a.into_val(&f.env));
    stamp_args.push_back(symbol_short!("ok").into_val(&f.env));
    pm.relay_sponsored(
        &f.relayer,
        &11,
        &11,
        &f.user_a,
        &f.usdc_id,
        &DEFAULT_XLM_STROOPS,
        &(NOW_SEQ + 100),
        &0,
        &f.target_id,
        &f.target_wasm_hash,
        &symbol_short!("stamp"),
        &stamp_args,
        &900,
    );

    pm.set_tenant_relayer(&11, &f.relayer, &false);
    assert!(!pm.is_relayer_approved(&11, &f.relayer));
    assert_pm_err(
        pm.try_relay_sponsored(
            &f.relayer,
            &11,
            &11,
            &f.user_a,
            &f.usdc_id,
            &DEFAULT_XLM_STROOPS,
            &(NOW_SEQ + 100),
            &1,
            &f.target_id,
            &f.target_wasm_hash,
            &symbol_short!("stamp"),
            &stamp_args,
            &900,
        ),
        TollboxError::RelayerNotApproved,
    );
}

// ---------------- Deterministic Property Sweep (No External Fuzz Flakiness) ----------------

#[test]
fn compute_fee_quote_monotonic_and_never_undercharges() {
    // Pseudo-random deterministic LCG sweep across 250 fee/price/buffer combinations.
    let mut state: u64 = 0x9E37_79B9_7F4A_7C15;
    let mut next_u64 = || {
        state = state.wrapping_mul(6364136223846793005).wrapping_add(1);
        state
    };

    for _ in 0..250 {
        let base_stroops = 1i128 + i128::from((next_u64() % 50_000_000) as u32);
        let higher_stroops = base_stroops + 1 + i128::from((next_u64() % 10_000_000) as u32);
        let xlm_price = 1_000_000_000i128 + i128::from(next_u64() % 50_000_000_000_000);
        let tok_price = 50_000_000_000_000i128 + i128::from(next_u64() % 100_000_000_000_000);
        let buf_bps = (next_u64() % 2_000) as u32;
        let floor = i128::from((next_u64() % 200_000) as u32);

        let q1 = compute_fee_quote(
            base_stroops,
            xlm_price,
            tok_price,
            7,
            buf_bps,
            floor,
            NOW_TS,
            14,
        )
        .unwrap();
        let q2 = compute_fee_quote(
            higher_stroops,
            xlm_price,
            tok_price,
            7,
            buf_bps,
            floor,
            NOW_TS,
            14,
        )
        .unwrap();

        assert!(q2.raw_fee_units >= q1.raw_fee_units);
        assert!(q2.buffered_fee_units >= q1.buffered_fee_units);
        assert!(q2.final_fee_units >= q1.final_fee_units);
        assert!(q1.buffered_fee_units >= q1.raw_fee_units);
        assert!(q1.final_fee_units >= floor);
        assert!(q1.final_fee_units >= q1.buffered_fee_units);
    }
}

#[test]
fn compute_fee_quote_rejects_overflowing_inputs() {
    assert_eq!(
        compute_fee_quote(i128::MAX, i128::MAX, 1, 7, 200, 0, NOW_TS, 14),
        Err(TollboxError::MathOverflow)
    );
}
