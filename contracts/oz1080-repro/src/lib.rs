#![no_std]

//! **TESTNET REPRODUCTION ONLY — DO NOT DEPLOY TO MAINNET.**
//!
//! Faithful minimal reproduction of `OpenZeppelin/stellar-contracts#1080`
//! (opened 2026-12-28, PR `#1081` still open as of 2026-12-30):
//!
//! In `FeeAbstractionApproval::Lazy`, `collect_fee_and_invoke` omits `user` from
//! `require_auth_for_args(...)`:
//! `(fee_token, max_fee_amount, expiration_ledger, target_contract, target_fn, target_args)`.
//!
//! When:
//! 1. Two classic `G...` accounts share a signer,
//! 2. The other account already holds a token allowance >= `max_fee_amount` (`Lazy` path),
//! 3. The forwarded target call requires no auth from `user` and succeeds again, and
//! 4. The signed entry uses legacy `SOROBAN_CREDENTIALS_ADDRESS` (preimage V1, NOT V2),
//!
//! anyone can substitute the other account as `user` and charge it a fee it never approved.
//! Smart accounts built with `stellar-accounts` are NOT affected.

use soroban_sdk::{
    contract, contracterror, contractevent, contractimpl, token::TokenClient, Address, Env,
    IntoVal, Symbol, Val, Vec,
};

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq, PartialOrd, Ord)]
#[repr(u32)]
pub enum ReproError {
    InvalidFee = 1,
    Expired = 2,
    SelfTargetForbidden = 3,
    InsufficientAllowance = 4,
}

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct UnpatchedForward {
    #[topic]
    pub user: Address,
    #[topic]
    pub target_contract: Address,
    pub fee_token: Address,
    pub fee_amount: i128,
}

#[contract]
pub struct Oz1080Repro;

#[contractimpl]
impl Oz1080Repro {
    /// Deliberately vulnerable `Lazy` forwarder omitting `user` from signed auth args.
    /// Exists strictly so judges can compare the exact same V1 replay against `tollbox-paymaster`.
    #[allow(clippy::too_many_arguments)]
    pub fn collect_fee_and_invoke(
        env: Env,
        fee_token: Address,
        fee_amount: i128,
        max_fee_amount: i128,
        expiration_ledger: u32,
        target_contract: Address,
        target_fn: Symbol,
        target_args: Vec<Val>,
        user: Address,
        fee_recipient: Address,
    ) -> Result<Val, ReproError> {
        if fee_amount < 0 || max_fee_amount < fee_amount {
            return Err(ReproError::InvalidFee);
        }
        if env.ledger().sequence() > expiration_ledger {
            return Err(ReproError::Expired);
        }
        if target_contract == env.current_contract_address() || target_contract == fee_token {
            return Err(ReproError::SelfTargetForbidden);
        }

        // INTENTIONAL OZ#1080 BUG: `user` is omitted from `user_args_for_auth`.
        let user_args_for_auth = (
            fee_token.clone(),
            max_fee_amount,
            expiration_ledger,
            target_contract.clone(),
            target_fn.clone(),
            target_args.clone(),
        )
            .into_val(&env);
        user.require_auth_for_args(user_args_for_auth);

        // `Lazy` approval path: reuse existing allowance without requiring a new `approve` auth.
        let token = TokenClient::new(&env, &fee_token);
        let me = env.current_contract_address();
        let current_allowance = token.allowance(&user, &me);
        if current_allowance < max_fee_amount {
            return Err(ReproError::InsufficientAllowance);
        }

        if fee_amount > 0 {
            token.transfer_from(&me, &user, &fee_recipient, &fee_amount);
        }

        let result = env.invoke_contract::<Val>(&target_contract, &target_fn, target_args);
        UnpatchedForward {
            user,
            target_contract,
            fee_token,
            fee_amount,
        }
        .publish(&env);
        Ok(result)
    }

    /// Marker returning `true` to confirm this deployment is the unpatched Testnet baseline.
    pub fn is_vulnerable_baseline() -> bool {
        true
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use soroban_sdk::{
        contract, contractimpl, symbol_short,
        testutils::{Address as _, AuthorizedFunction, Ledger as _},
        token::{StellarAssetClient, TokenClient},
        Address, Env, IntoVal, Symbol, Val, Vec,
    };

    #[contract]
    struct Target;

    #[contractimpl]
    impl Target {
        pub fn ping(_env: Env, tag: Symbol) -> Symbol {
            tag
        }
    }

    #[test]
    fn reproduces_oz1080_by_omitting_user_from_signed_args() {
        let env = Env::default();
        env.mock_all_auths();
        env.ledger().with_mut(|li| li.sequence_number = 500);

        let repro_id = env.register(Oz1080Repro, ());
        let target_id = env.register(Target, ());
        let token_admin = Address::generate(&env);
        let token_id = env
            .register_stellar_asset_contract_v2(token_admin)
            .address();
        let user = Address::generate(&env);
        let recipient = Address::generate(&env);
        StellarAssetClient::new(&env, &token_id).mint(&user, &500_000);
        TokenClient::new(&env, &token_id).approve(&user, &repro_id, &100_000, &600);

        let mut args = Vec::<Val>::new(&env);
        args.push_back(symbol_short!("ok").into_val(&env));
        let client = Oz1080ReproClient::new(&env, &repro_id);
        assert!(client.is_vulnerable_baseline());
        client.collect_fee_and_invoke(
            &token_id,
            &50_000,
            &100_000,
            &600,
            &target_id,
            &symbol_short!("ping"),
            &args,
            &user,
            &recipient,
        );

        let auths = env.auths();
        assert_eq!(auths.len(), 1);
        let AuthorizedFunction::Contract((_, _, signed)) = &auths[0].1.function else {
            panic!("expected contract invocation");
        };
        // Exact OZ#1080 flaw: 6 args signed, `user` is NOT among them!
        assert_eq!(signed.len(), 6);
        let expected: Vec<Val> = (
            token_id.clone(),
            100_000i128,
            600u32,
            target_id,
            symbol_short!("ping"),
            args,
        )
            .into_val(&env);
        assert_eq!(signed, &expected);
        assert_eq!(
            TokenClient::new(&env, &token_id).balance(&recipient),
            50_000
        );
    }
}
