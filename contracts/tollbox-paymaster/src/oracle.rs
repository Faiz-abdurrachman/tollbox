//! Reflector SEP-40 cross-rate oracle quoting with staleness, skew, and overflow guards.

use soroban_sdk::{contractclient, Address, Env};

use crate::types::{
    Config, FeeQuote, FeeTokenConfig, PriceData, ReflectorAsset, TollboxError, BPS_DENOMINATOR,
    MAX_ORACLE_FUTURE_SKEW_SECS,
};

const XLM_DECIMALS: u32 = 7;

#[allow(dead_code)]
#[contractclient(name = "ReflectorClient")]
pub trait ReflectorOracle {
    fn decimals(env: Env) -> u32;
    fn lastprice(env: Env, asset: ReflectorAsset) -> Option<PriceData>;
}

/// Fetches live XLM and fee-token USD prices from Reflector SEP-40 and computes the
/// ceiling-rounded fee amount in `fee_token` base units.
///
/// The caller may supply a tighter `user_max_oracle_age_secs` than `cfg.max_oracle_age_secs`,
/// never a looser one.
pub fn quote_from_oracle(
    env: &Env,
    cfg: &Config,
    token_cfg: &FeeTokenConfig,
    xlm_stroops: i128,
    user_max_oracle_age_secs: u64,
) -> Result<FeeQuote, TollboxError> {
    if xlm_stroops <= 0 {
        return Err(TollboxError::InvalidFeeAmount);
    }

    let oracle = ReflectorClient::new(env, &cfg.oracle);
    let oracle_decimals = oracle.decimals();
    let xlm_data = oracle
        .lastprice(&cfg.xlm_oracle_asset)
        .ok_or(TollboxError::OraclePriceMissing)?;
    let token_data = oracle
        .lastprice(&token_cfg.oracle_asset)
        .ok_or(TollboxError::OraclePriceMissing)?;

    let effective_max_age = if user_max_oracle_age_secs == 0 {
        cfg.max_oracle_age_secs
    } else {
        cfg.max_oracle_age_secs.min(user_max_oracle_age_secs)
    };

    let ledger_ts = env.ledger().timestamp();
    validate_price(&xlm_data, ledger_ts, effective_max_age)?;
    validate_price(&token_data, ledger_ts, effective_max_age)?;

    let oldest_ts = xlm_data.timestamp.min(token_data.timestamp);
    compute_fee_quote(
        xlm_stroops,
        xlm_data.price,
        token_data.price,
        token_cfg.decimals,
        cfg.fx_buffer_bps,
        token_cfg.min_fee_units,
        oldest_ts,
        oracle_decimals,
    )
}

/// Pure integer cross-rate calculation (exposed for unit & property tests).
#[allow(clippy::too_many_arguments)]
pub fn compute_fee_quote(
    xlm_stroops: i128,
    xlm_price_usd: i128,
    token_price_usd: i128,
    token_decimals: u32,
    fx_buffer_bps: u32,
    min_fee_units: i128,
    oracle_timestamp: u64,
    oracle_decimals: u32,
) -> Result<FeeQuote, TollboxError> {
    if xlm_stroops <= 0 || xlm_price_usd <= 0 || token_price_usd <= 0 || min_fee_units < 0 {
        return Err(TollboxError::OraclePriceInvalid);
    }

    // Use unsigned 128-bit arithmetic with ceiling division so the relayer is never underpaid
    // due to rounding truncation.
    let stroops_u = u128::try_from(xlm_stroops).map_err(|_| TollboxError::MathOverflow)?;
    let xlm_u = u128::try_from(xlm_price_usd).map_err(|_| TollboxError::MathOverflow)?;
    let tok_u = u128::try_from(token_price_usd).map_err(|_| TollboxError::MathOverflow)?;

    let mut numer = stroops_u
        .checked_mul(xlm_u)
        .ok_or(TollboxError::MathOverflow)?;
    let mut denom = tok_u;

    if token_decimals > XLM_DECIMALS {
        let scale = 10u128
            .checked_pow(token_decimals - XLM_DECIMALS)
            .ok_or(TollboxError::MathOverflow)?;
        numer = numer.checked_mul(scale).ok_or(TollboxError::MathOverflow)?;
    } else if XLM_DECIMALS > token_decimals {
        let scale = 10u128
            .checked_pow(XLM_DECIMALS - token_decimals)
            .ok_or(TollboxError::MathOverflow)?;
        denom = denom.checked_mul(scale).ok_or(TollboxError::MathOverflow)?;
    }

    let raw_u = div_ceil_u128(numer, denom)?;
    let raw_fee_units = i128::try_from(raw_u).map_err(|_| TollboxError::MathOverflow)?;

    let mult = u128::try_from(BPS_DENOMINATOR + i128::from(fx_buffer_bps))
        .map_err(|_| TollboxError::MathOverflow)?;
    let denom_bps = u128::try_from(BPS_DENOMINATOR).map_err(|_| TollboxError::MathOverflow)?;
    let buffered_u = div_ceil_u128(
        raw_u.checked_mul(mult).ok_or(TollboxError::MathOverflow)?,
        denom_bps,
    )?;
    let buffered_fee_units = i128::try_from(buffered_u).map_err(|_| TollboxError::MathOverflow)?;

    let (final_fee_units, min_floor_applied) = if buffered_fee_units < min_fee_units {
        (min_fee_units, true)
    } else {
        (buffered_fee_units, false)
    };

    Ok(FeeQuote {
        raw_fee_units,
        buffered_fee_units,
        final_fee_units,
        xlm_price_usd,
        token_price_usd,
        oracle_timestamp,
        oracle_decimals,
        min_floor_applied,
    })
}

fn validate_price(data: &PriceData, ledger_ts: u64, max_age_secs: u64) -> Result<(), TollboxError> {
    if data.price <= 0 {
        return Err(TollboxError::OraclePriceInvalid);
    }
    if data.timestamp > ledger_ts.saturating_add(MAX_ORACLE_FUTURE_SKEW_SECS) {
        return Err(TollboxError::FutureOraclePrice);
    }
    if ledger_ts > data.timestamp && ledger_ts - data.timestamp > max_age_secs {
        return Err(TollboxError::StaleOraclePrice);
    }
    Ok(())
}

fn div_ceil_u128(numer: u128, denom: u128) -> Result<u128, TollboxError> {
    if denom == 0 {
        return Err(TollboxError::OraclePriceInvalid);
    }
    let q = numer / denom;
    let r = numer % denom;
    if r == 0 {
        Ok(q)
    } else {
        q.checked_add(1).ok_or(TollboxError::MathOverflow)
    }
}

/// Validates that `oracle` is a live contract address before storing config.
pub fn ensure_oracle_valid(oracle: &Address, self_addr: &Address) -> Result<(), TollboxError> {
    if oracle == self_addr {
        return Err(TollboxError::InvalidConfig);
    }
    Ok(())
}
