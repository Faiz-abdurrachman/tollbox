//! Pre-invocation target and argument validation helpers.
//!
//! - Blocks self-targeting and targeting the fee token directly.
//! - Recursively scans `target_args` (including `Vec`, `Map`, `Address`, and `MuxedAddress`)
//!   to reject passing this paymaster's address into the target contract.
//! - Verifies `target_contract.executable() == Some(Executable::Wasm(target_wasm_hash))`
//!   BEFORE invoking the target (defeats R2 self-swap masquerading; defense-in-depth
//!   crediting `karagozemin/CODEPIN` and `OpenZeppelin/stellar-contracts#1028`).

use soroban_sdk::{Address, BytesN, Env, Executable, Map, MuxedAddress, TryFromVal, Val, Vec};

use crate::types::{TollboxError, MAX_ARG_SCAN_DEPTH};

/// Validates target contract identity, executable Wasm hash, and recursive arguments.
pub fn validate_target_call(
    env: &Env,
    target_contract: &Address,
    expected_wasm_hash: &BytesN<32>,
    fee_token: &Address,
    target_args: &Vec<Val>,
) -> Result<(), TollboxError> {
    let self_addr = env.current_contract_address();

    if target_contract == &self_addr {
        return Err(TollboxError::SelfTargetForbidden);
    }
    if target_contract == fee_token {
        return Err(TollboxError::TargetIsFeeToken);
    }

    match target_contract.executable() {
        Some(Executable::Wasm(actual_hash)) => {
            if &actual_hash != expected_wasm_hash {
                return Err(TollboxError::TargetWasmMismatch);
            }
        }
        _ => return Err(TollboxError::TargetNotWasm),
    }

    for item in target_args.iter() {
        scan_val_for_self(env, item, &self_addr, 0)?;
    }
    Ok(())
}

fn scan_val_for_self(
    env: &Env,
    val: Val,
    self_addr: &Address,
    depth: u32,
) -> Result<(), TollboxError> {
    if depth > MAX_ARG_SCAN_DEPTH {
        return Err(TollboxError::TargetArgDepthExceeded);
    }

    if let Ok(addr) = Address::try_from_val(env, &val) {
        if &addr == self_addr {
            return Err(TollboxError::SelfAddressInArgs);
        }
        return Ok(());
    }

    if let Ok(muxed) = MuxedAddress::try_from_val(env, &val) {
        if &muxed.address() == self_addr {
            return Err(TollboxError::SelfAddressInArgs);
        }
        return Ok(());
    }

    if let Ok(vec) = Vec::<Val>::try_from_val(env, &val) {
        for item in vec.iter() {
            scan_val_for_self(env, item, self_addr, depth + 1)?;
        }
        return Ok(());
    }

    if let Ok(map) = Map::<Val, Val>::try_from_val(env, &val) {
        for (k, v) in map.iter() {
            scan_val_for_self(env, k, self_addr, depth + 1)?;
            scan_val_for_self(env, v, self_addr, depth + 1)?;
        }
        return Ok(());
    }

    Ok(())
}
