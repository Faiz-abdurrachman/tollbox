#![no_std]

//! **Tollbox — Metered USDC Fee Paymaster for Stellar (Protocol 30).**
//!
//! Enables zero-XLM Soroban `C...` smart accounts (and reserve-sponsored `G...`
//! accounts) to pay execution fees in Reflector-quoted stablecoins (USDC, EURC)
//! while enforcing per-user cooldowns, multi-tenant `CAP-84 W...` daily budgets,
//! approved relayers, and pre-invocation target Wasm-hash checks.
//!
//! Security properties enforced on-chain:
//! - `OZ#1080` defense: `user` is bound FIRST inside `user.require_auth_for_args`.
//! - Caller-supplied `xlm_stroops` is bound inside `user`'s auth (user-paid path)
//!   and capped by `per_tx_cap_xlm_stroops` + `approved_relayers` (sponsored path),
//!   because Soroban contracts cannot inspect the outer transaction envelope fee.
//! - `OZ#875` defense: `relay_with_fee` uses direct `token.transfer` with zero
//!   `approve`/`transfer_from` residual allowance.
//! - Anti-griefing: unauthenticated `relay_with_fee` enforces per-`user` cooldowns
//!   and never debits a shared tenant daily budget.
//! - `CAP-84` safety: `MuxedAddress` (`W...`) inputs are always decomposed into
//!   `(Address, u64)` before writing storage keys.
//! - `CAP-78` TTL hygiene: `extend_ttl_with_limits` protects instance and persistent
//!   entries, and sequential `NextNonce(Address)` updates in place.
//! - `OZ#1028` defense-in-depth (crediting `karagozemin/CODEPIN`): verifies
//!   `target_contract.executable() == Some(Executable::Wasm(hash))` before invoke.

mod oracle;
mod types;
mod validation;

#[cfg(test)]
mod test;

use soroban_sdk::{
    contract, contractimpl, token::TokenClient, Address, BytesN, Env, IntoVal, MuxedAddress,
    Symbol, Val, Vec,
};

pub use types::{
    Config, DataKey, FeeQuote, FeeRelayed, FeeTokenConfig, PriceData, ReflectorAsset, RelayReceipt,
    SponsoredRelayed, TenantDeposited, TenantPolicy, TenantSetup, TenantWithdrawn, TollboxError,
};

use oracle::{ensure_oracle_valid, quote_from_oracle};
use types::{
    LEDGERS_PER_DAY, MAX_FX_BUFFER_BPS, PERSISTENT_EXTEND_TO, PERSISTENT_MAX_EXT,
    PERSISTENT_MIN_EXT,
};
use validation::validate_target_call;

#[contract]
pub struct TollboxPaymaster;

#[contractimpl]
impl TollboxPaymaster {
    /// Initializes the paymaster with admin, Reflector SEP-40 oracle, and safety bounds.
    pub fn __constructor(
        env: Env,
        admin: Address,
        oracle: Address,
        xlm_oracle_asset: ReflectorAsset,
        max_oracle_age_secs: u64,
        fx_buffer_bps: u32,
        user_cooldown_ledgers: u32,
    ) -> Result<(), TollboxError> {
        if env.storage().instance().has(&DataKey::Config) {
            return Err(TollboxError::AlreadyInitialized);
        }
        ensure_oracle_valid(&oracle, &env.current_contract_address())?;
        if max_oracle_age_secs == 0 || fx_buffer_bps > MAX_FX_BUFFER_BPS {
            return Err(TollboxError::InvalidConfig);
        }

        let cfg = Config {
            admin,
            oracle,
            xlm_oracle_asset,
            max_oracle_age_secs,
            fx_buffer_bps,
            user_cooldown_ledgers,
            paused: false,
        };
        env.storage().instance().set(&DataKey::Config, &cfg);
        extend_instance(&env);
        Ok(())
    }

    /// Updates global paymaster configuration (admin only).
    pub fn set_config(
        env: Env,
        oracle: Address,
        xlm_oracle_asset: ReflectorAsset,
        max_oracle_age_secs: u64,
        fx_buffer_bps: u32,
        user_cooldown_ledgers: u32,
        paused: bool,
    ) -> Result<(), TollboxError> {
        let mut cfg = load_config(&env)?;
        cfg.admin.require_auth();
        ensure_oracle_valid(&oracle, &env.current_contract_address())?;
        if max_oracle_age_secs == 0 || fx_buffer_bps > MAX_FX_BUFFER_BPS {
            return Err(TollboxError::InvalidConfig);
        }
        cfg.oracle = oracle;
        cfg.xlm_oracle_asset = xlm_oracle_asset;
        cfg.max_oracle_age_secs = max_oracle_age_secs;
        cfg.fx_buffer_bps = fx_buffer_bps;
        cfg.user_cooldown_ledgers = user_cooldown_ledgers;
        cfg.paused = paused;
        env.storage().instance().set(&DataKey::Config, &cfg);
        extend_instance(&env);
        Ok(())
    }

    /// Registers or updates an accepted fee token (e.g. Circle USDC or EURC) (admin only).
    pub fn set_fee_token(
        env: Env,
        token: Address,
        oracle_asset: ReflectorAsset,
        decimals: u32,
        min_fee_units: i128,
        enabled: bool,
    ) -> Result<(), TollboxError> {
        let cfg = load_config(&env)?;
        cfg.admin.require_auth();
        if min_fee_units < 0 || decimals > 18 || token == env.current_contract_address() {
            return Err(TollboxError::InvalidConfig);
        }
        let key = DataKey::FeeToken(token);
        let token_cfg = FeeTokenConfig {
            oracle_asset,
            decimals,
            min_fee_units,
            enabled,
        };
        env.storage().persistent().set(&key, &token_cfg);
        extend_persistent(&env, &key);
        extend_instance(&env);
        Ok(())
    }

    /// Creates or replaces a tenant sponsorship policy and its allowlisted relayers.
    pub fn configure_tenant(
        env: Env,
        tenant_id: u64,
        setup: TenantSetup,
        active: bool,
    ) -> Result<(), TollboxError> {
        let cfg = load_config(&env)?;
        cfg.admin.require_auth();
        if setup.daily_cap_units < 0 || setup.per_tx_cap_xlm_stroops <= 0 {
            return Err(TollboxError::InvalidConfig);
        }
        let policy = TenantPolicy {
            sponsor: setup.sponsor,
            fee_recipient: setup.fee_recipient,
            daily_cap_units: setup.daily_cap_units,
            per_tx_cap_xlm_stroops: setup.per_tx_cap_xlm_stroops,
            min_cooldown_ledgers: setup.min_cooldown_ledgers,
            active,
        };
        let key = DataKey::Tenant(tenant_id);
        env.storage().persistent().set(&key, &policy);
        extend_persistent(&env, &key);

        for relayer in setup.relayers.iter() {
            let rkey = DataKey::TenantRelayer(tenant_id, relayer);
            env.storage().persistent().set(&rkey, &true);
            extend_persistent(&env, &rkey);
        }
        extend_instance(&env);
        Ok(())
    }

    /// Grants or revokes a relayer's permission to debit `tenant_id` (sponsor or admin).
    pub fn set_tenant_relayer(
        env: Env,
        tenant_id: u64,
        relayer: Address,
        allowed: bool,
    ) -> Result<(), TollboxError> {
        let policy = load_tenant(&env, tenant_id)?;
        policy.sponsor.require_auth();
        let rkey = DataKey::TenantRelayer(tenant_id, relayer);
        if allowed {
            env.storage().persistent().set(&rkey, &true);
            extend_persistent(&env, &rkey);
        } else {
            env.storage().persistent().remove(&rkey);
        }
        extend_instance(&env);
        Ok(())
    }

    /// Allowlists or removes a `(target_contract, target_fn)` pair for `tenant_id` (sponsor only).
    pub fn set_tenant_fn_allowed(
        env: Env,
        tenant_id: u64,
        target_contract: Address,
        target_fn: Symbol,
        allowed: bool,
    ) -> Result<(), TollboxError> {
        let policy = load_tenant(&env, tenant_id)?;
        policy.sponsor.require_auth();
        let fkey = DataKey::TenantFnAllowed(tenant_id, target_contract, target_fn);
        if allowed {
            env.storage().persistent().set(&fkey, &true);
            extend_persistent(&env, &fkey);
        } else {
            env.storage().persistent().remove(&fkey);
        }
        extend_instance(&env);
        Ok(())
    }

    /// Deposits fee tokens into `tenant_id` using a `CAP-84 W...` muxed target address.
    /// The muxed address is decomposed immediately into `(Address, u64)` before storage writes.
    pub fn deposit_for_tenant(
        env: Env,
        from: Address,
        tenant_id: u64,
        mux_target: MuxedAddress,
        token: Address,
        amount: i128,
    ) -> Result<i128, TollboxError> {
        if amount <= 0 {
            return Err(TollboxError::InvalidAmount);
        }
        let self_addr = env.current_contract_address();
        if mux_target.address() != self_addr {
            return Err(TollboxError::InvalidMuxTarget);
        }
        let mux_id = mux_target.id().unwrap_or(0);
        let _policy = load_tenant(&env, tenant_id)?;
        let _token_cfg = load_enabled_token(&env, &token)?;

        from.require_auth();
        TokenClient::new(&env, &token).transfer(&from, &self_addr, &amount);

        let bkey = DataKey::TenantBalance(tenant_id, token.clone());
        let new_balance = env
            .storage()
            .persistent()
            .get::<_, i128>(&bkey)
            .unwrap_or(0)
            .checked_add(amount)
            .ok_or(TollboxError::MathOverflow)?;
        env.storage().persistent().set(&bkey, &new_balance);
        extend_persistent(&env, &bkey);

        let mkey = DataKey::MuxedTotal(tenant_id, mux_id, token.clone());
        let mux_total = env
            .storage()
            .persistent()
            .get::<_, i128>(&mkey)
            .unwrap_or(0)
            .checked_add(amount)
            .ok_or(TollboxError::MathOverflow)?;
        env.storage().persistent().set(&mkey, &mux_total);
        extend_persistent(&env, &mkey);

        extend_instance(&env);
        TenantDeposited {
            tenant_id,
            token,
            mux_id,
            from,
            amount,
        }
        .publish(&env);
        Ok(new_balance)
    }

    /// Withdraws unspent tenant balance (sponsor only).
    pub fn withdraw_tenant(
        env: Env,
        tenant_id: u64,
        token: Address,
        to: Address,
        amount: i128,
    ) -> Result<i128, TollboxError> {
        if amount <= 0 {
            return Err(TollboxError::InvalidAmount);
        }
        let policy = load_tenant(&env, tenant_id)?;
        policy.sponsor.require_auth();

        let bkey = DataKey::TenantBalance(tenant_id, token.clone());
        let balance = env
            .storage()
            .persistent()
            .get::<_, i128>(&bkey)
            .unwrap_or(0);
        if balance < amount {
            return Err(TollboxError::InsufficientTenantBalance);
        }
        let new_balance = balance - amount;
        env.storage().persistent().set(&bkey, &new_balance);
        extend_persistent(&env, &bkey);

        TokenClient::new(&env, &token).transfer(&env.current_contract_address(), &to, &amount);
        extend_instance(&env);

        TenantWithdrawn {
            tenant_id,
            token,
            to,
            amount,
        }
        .publish(&env);
        Ok(new_balance)
    }

    /// Quotes the live fee in `fee_token` base units using Reflector SEP-40.
    pub fn quote_fee(
        env: Env,
        fee_token: Address,
        xlm_stroops: i128,
        user_max_oracle_age_secs: u64,
    ) -> Result<FeeQuote, TollboxError> {
        let cfg = load_config(&env)?;
        let token_cfg = load_enabled_token(&env, &fee_token)?;
        quote_from_oracle(
            &env,
            &cfg,
            &token_cfg,
            xlm_stroops,
            user_max_oracle_age_secs,
        )
    }

    /// User-paid gasless relay: collects the Reflector-quoted fee directly from `user`
    /// via `token.transfer` (zero `approve`/`transfer_from`, zero `OZ#875` residual
    /// allowance) and forwards the verified target contract call.
    ///
    /// - `user` is bound FIRST inside `require_auth_for_args` (closes `OZ#1080`).
    /// - `xlm_stroops` and `fee_recipient` are signed by `user` (closes relayer fee theft).
    /// - Enforces per-`user` cooldown only (never debits a shared tenant daily cap).
    #[allow(clippy::too_many_arguments)]
    pub fn relay_with_fee(
        env: Env,
        user: Address,
        fee_token: Address,
        fee_recipient: Address,
        xlm_stroops: i128,
        max_fee_amount: i128,
        expiration_ledger: u32,
        nonce: u64,
        target_contract: Address,
        target_wasm_hash: BytesN<32>,
        target_fn: Symbol,
        target_args: Vec<Val>,
        max_oracle_age_secs: u64,
    ) -> Result<(RelayReceipt, Val), TollboxError> {
        let cfg = load_config(&env)?;
        if cfg.paused {
            return Err(TollboxError::Paused);
        }
        let token_cfg = load_enabled_token(&env, &fee_token)?;
        if xlm_stroops <= 0 || max_fee_amount < 0 {
            return Err(TollboxError::InvalidFeeAmount);
        }
        let ledger_seq = env.ledger().sequence();
        if ledger_seq > expiration_ledger {
            return Err(TollboxError::Expired);
        }

        // Bind `user` FIRST alongside `fee_recipient`, `xlm_stroops`, `nonce`,
        // `target_wasm_hash`, and `max_oracle_age_secs`.
        let user_auth_args = (
            user.clone(),
            fee_token.clone(),
            fee_recipient.clone(),
            xlm_stroops,
            max_fee_amount,
            expiration_ledger,
            nonce,
            target_contract.clone(),
            target_wasm_hash.clone(),
            target_fn.clone(),
            target_args.clone(),
            max_oracle_age_secs,
        )
            .into_val(&env);
        user.require_auth_for_args(user_auth_args);

        // Sequential monotonic Persistent nonce updated in place (`$0` marginal rent after #1).
        let nkey = DataKey::NextNonce(user.clone());
        let expected_nonce = env.storage().persistent().get::<_, u64>(&nkey).unwrap_or(0);
        if nonce != expected_nonce {
            return Err(TollboxError::InvalidNonce);
        }

        // Per-user cooldown (never touches shared tenant caps).
        let ckey = DataKey::UserLastLedger(user.clone());
        if cfg.user_cooldown_ledgers > 0 {
            if let Some(last_seq) = env.storage().persistent().get::<_, u32>(&ckey) {
                if ledger_seq < last_seq.saturating_add(cfg.user_cooldown_ledgers) {
                    return Err(TollboxError::CooldownActive);
                }
            }
        }

        validate_target_call(
            &env,
            &target_contract,
            &target_wasm_hash,
            &fee_token,
            &target_args,
        )?;

        let quote = quote_from_oracle(&env, &cfg, &token_cfg, xlm_stroops, max_oracle_age_secs)?;
        if quote.final_fee_units > max_fee_amount {
            return Err(TollboxError::FeeExceedsMax);
        }

        // Effects before external calls.
        let next_nonce = expected_nonce
            .checked_add(1)
            .ok_or(TollboxError::MathOverflow)?;
        env.storage().persistent().set(&nkey, &next_nonce);
        extend_persistent(&env, &nkey);
        env.storage().persistent().set(&ckey, &ledger_seq);
        extend_persistent(&env, &ckey);

        // Direct transfer eliminates `approve`/`transfer_from` lingering allowance (`OZ#875`).
        if quote.final_fee_units > 0 {
            TokenClient::new(&env, &fee_token).transfer(
                &user,
                &fee_recipient,
                &quote.final_fee_units,
            );
        }

        let result = env.invoke_contract::<Val>(&target_contract, &target_fn, target_args);
        extend_instance(&env);

        FeeRelayed {
            user,
            target_contract,
            fee_token,
            fee_charged: quote.final_fee_units,
            xlm_stroops,
            nonce,
            oracle_timestamp: quote.oracle_timestamp,
            target_fn,
        }
        .publish(&env);

        Ok((
            RelayReceipt {
                fee_charged: quote.final_fee_units,
                nonce_used: nonce,
                oracle_timestamp: quote.oracle_timestamp,
                target_wasm_hash,
                ledger_sequence: ledger_seq,
            },
            result,
        ))
    }

    /// Sponsored relay debited strictly from a tenant's pre-funded `CAP-84 W...` budget.
    /// Requires an allowlisted relayer, allowlisted `(target_contract, target_fn)`,
    /// `xlm_stroops <= per_tx_cap_xlm_stroops`, tenant daily budget, and per-user cooldown.
    #[allow(clippy::too_many_arguments)]
    pub fn relay_sponsored(
        env: Env,
        relayer: Address,
        tenant_id: u64,
        mux_id: u64,
        user: Address,
        fee_token: Address,
        xlm_stroops: i128,
        expiration_ledger: u32,
        nonce: u64,
        target_contract: Address,
        target_wasm_hash: BytesN<32>,
        target_fn: Symbol,
        target_args: Vec<Val>,
        max_oracle_age_secs: u64,
    ) -> Result<(RelayReceipt, Val), TollboxError> {
        let cfg = load_config(&env)?;
        if cfg.paused {
            return Err(TollboxError::Paused);
        }
        let policy = load_tenant(&env, tenant_id)?;
        if !policy.active {
            return Err(TollboxError::TenantInactive);
        }
        let token_cfg = load_enabled_token(&env, &fee_token)?;

        relayer.require_auth();
        let rkey = DataKey::TenantRelayer(tenant_id, relayer.clone());
        if !env
            .storage()
            .persistent()
            .get::<_, bool>(&rkey)
            .unwrap_or(false)
        {
            return Err(TollboxError::RelayerNotApproved);
        }

        if xlm_stroops <= 0 {
            return Err(TollboxError::InvalidFeeAmount);
        }
        if xlm_stroops > policy.per_tx_cap_xlm_stroops {
            return Err(TollboxError::PerTxCapExceeded);
        }
        let ledger_seq = env.ledger().sequence();
        if ledger_seq > expiration_ledger {
            return Err(TollboxError::Expired);
        }

        let fkey = DataKey::TenantFnAllowed(tenant_id, target_contract.clone(), target_fn.clone());
        if !env
            .storage()
            .persistent()
            .get::<_, bool>(&fkey)
            .unwrap_or(false)
        {
            return Err(TollboxError::FunctionNotAllowed);
        }

        let user_auth_args = (
            user.clone(),
            tenant_id,
            mux_id,
            expiration_ledger,
            nonce,
            target_contract.clone(),
            target_wasm_hash.clone(),
            target_fn.clone(),
            target_args.clone(),
            max_oracle_age_secs,
        )
            .into_val(&env);
        user.require_auth_for_args(user_auth_args);

        let nkey = DataKey::NextNonce(user.clone());
        let expected_nonce = env.storage().persistent().get::<_, u64>(&nkey).unwrap_or(0);
        if nonce != expected_nonce {
            return Err(TollboxError::InvalidNonce);
        }

        let ckey = DataKey::TenantUserLastLedger(tenant_id, user.clone());
        if policy.min_cooldown_ledgers > 0 {
            if let Some(last_seq) = env.storage().persistent().get::<_, u32>(&ckey) {
                if ledger_seq < last_seq.saturating_add(policy.min_cooldown_ledgers) {
                    return Err(TollboxError::CooldownActive);
                }
            }
        }

        validate_target_call(
            &env,
            &target_contract,
            &target_wasm_hash,
            &fee_token,
            &target_args,
        )?;

        let quote = quote_from_oracle(&env, &cfg, &token_cfg, xlm_stroops, max_oracle_age_secs)?;

        let day_bucket = ledger_seq / LEDGERS_PER_DAY;
        let dkey = DataKey::TenantDaySpent(tenant_id, fee_token.clone(), day_bucket);
        let spent_today = env
            .storage()
            .persistent()
            .get::<_, i128>(&dkey)
            .unwrap_or(0);
        let new_spent = spent_today
            .checked_add(quote.final_fee_units)
            .ok_or(TollboxError::MathOverflow)?;
        if new_spent > policy.daily_cap_units {
            return Err(TollboxError::TenantDailyCapExceeded);
        }

        let bkey = DataKey::TenantBalance(tenant_id, fee_token.clone());
        let balance = env
            .storage()
            .persistent()
            .get::<_, i128>(&bkey)
            .unwrap_or(0);
        if balance < quote.final_fee_units {
            return Err(TollboxError::InsufficientTenantBalance);
        }

        // Effects before external calls.
        let next_nonce = expected_nonce
            .checked_add(1)
            .ok_or(TollboxError::MathOverflow)?;
        env.storage().persistent().set(&nkey, &next_nonce);
        extend_persistent(&env, &nkey);
        env.storage().persistent().set(&ckey, &ledger_seq);
        extend_persistent(&env, &ckey);
        env.storage().persistent().set(&dkey, &new_spent);
        extend_persistent(&env, &dkey);
        env.storage()
            .persistent()
            .set(&bkey, &(balance - quote.final_fee_units));
        extend_persistent(&env, &bkey);

        // Pay strictly to the sponsor-configured `fee_recipient` (never relayer-chosen).
        if quote.final_fee_units > 0 {
            TokenClient::new(&env, &fee_token).transfer(
                &env.current_contract_address(),
                &policy.fee_recipient,
                &quote.final_fee_units,
            );
        }

        let result = env.invoke_contract::<Val>(&target_contract, &target_fn, target_args);
        extend_instance(&env);

        SponsoredRelayed {
            tenant_id,
            user,
            mux_id,
            relayer,
            target_contract,
            fee_token,
            fee_charged: quote.final_fee_units,
            xlm_stroops,
            nonce,
            target_fn,
        }
        .publish(&env);

        Ok((
            RelayReceipt {
                fee_charged: quote.final_fee_units,
                nonce_used: nonce,
                oracle_timestamp: quote.oracle_timestamp,
                target_wasm_hash,
                ledger_sequence: ledger_seq,
            },
            result,
        ))
    }

    // ---------- Read-Only Getters ----------

    pub fn config(env: Env) -> Result<Config, TollboxError> {
        load_config(&env)
    }

    pub fn fee_token_config(env: Env, token: Address) -> Option<FeeTokenConfig> {
        env.storage().persistent().get(&DataKey::FeeToken(token))
    }

    pub fn next_nonce(env: Env, user: Address) -> u64 {
        env.storage()
            .persistent()
            .get(&DataKey::NextNonce(user))
            .unwrap_or(0)
    }

    pub fn tenant(env: Env, tenant_id: u64) -> Result<TenantPolicy, TollboxError> {
        load_tenant(&env, tenant_id)
    }

    pub fn tenant_balance(env: Env, tenant_id: u64, token: Address) -> i128 {
        env.storage()
            .persistent()
            .get(&DataKey::TenantBalance(tenant_id, token))
            .unwrap_or(0)
    }

    pub fn tenant_day_spent(env: Env, tenant_id: u64, token: Address) -> i128 {
        let bucket = env.ledger().sequence() / LEDGERS_PER_DAY;
        env.storage()
            .persistent()
            .get(&DataKey::TenantDaySpent(tenant_id, token, bucket))
            .unwrap_or(0)
    }

    pub fn muxed_total(env: Env, tenant_id: u64, mux_id: u64, token: Address) -> i128 {
        env.storage()
            .persistent()
            .get(&DataKey::MuxedTotal(tenant_id, mux_id, token))
            .unwrap_or(0)
    }

    pub fn is_relayer_approved(env: Env, tenant_id: u64, relayer: Address) -> bool {
        env.storage()
            .persistent()
            .get(&DataKey::TenantRelayer(tenant_id, relayer))
            .unwrap_or(false)
    }

    pub fn is_fn_allowed(
        env: Env,
        tenant_id: u64,
        target_contract: Address,
        target_fn: Symbol,
    ) -> bool {
        env.storage()
            .persistent()
            .get(&DataKey::TenantFnAllowed(
                tenant_id,
                target_contract,
                target_fn,
            ))
            .unwrap_or(false)
    }
}

fn load_config(env: &Env) -> Result<Config, TollboxError> {
    env.storage()
        .instance()
        .get(&DataKey::Config)
        .ok_or(TollboxError::NotInitialized)
}

fn load_enabled_token(env: &Env, token: &Address) -> Result<FeeTokenConfig, TollboxError> {
    let cfg: FeeTokenConfig = env
        .storage()
        .persistent()
        .get(&DataKey::FeeToken(token.clone()))
        .ok_or(TollboxError::FeeTokenNotAllowed)?;
    if !cfg.enabled {
        return Err(TollboxError::FeeTokenNotAllowed);
    }
    Ok(cfg)
}

fn load_tenant(env: &Env, tenant_id: u64) -> Result<TenantPolicy, TollboxError> {
    env.storage()
        .persistent()
        .get(&DataKey::Tenant(tenant_id))
        .ok_or(TollboxError::TenantNotFound)
}

fn extend_instance(env: &Env) {
    env.storage().instance().extend_ttl_with_limits(
        PERSISTENT_EXTEND_TO,
        PERSISTENT_MIN_EXT,
        PERSISTENT_MAX_EXT,
    );
}

fn extend_persistent(env: &Env, key: &DataKey) {
    env.storage().persistent().extend_ttl_with_limits(
        key,
        PERSISTENT_EXTEND_TO,
        PERSISTENT_MIN_EXT,
        PERSISTENT_MAX_EXT,
    );
}
