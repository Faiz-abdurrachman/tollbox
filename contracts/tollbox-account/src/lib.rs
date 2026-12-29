#![no_std]

//! Minimal zero-XLM Soroban smart account supporting both Ed25519 and
//! FIPS 204 ML-DSA-65 (`CAP-87`) signatures inside `__check_auth`.
//!
//! - Uses the proposed standard domain-separated ML-DSA context tag
//!   `stellar-soroban-auth/v1` (see `stellar/stellar-protocol` discussion `#2091`)
//!   because `__check_auth` verifies the unmodified `signature_payload`.
//! - Holds tokens (including Circle Testnet USDC SAC) at a true `0.0000000 XLM`
//!   balance with zero classic trustline reserve.
//! - Contains zero BN254 cryptography (per Dec 6, 2026 Ethereum Foundation advisory).

use soroban_sdk::{
    auth::{Context, CustomAccountInterface},
    contract, contracterror, contractimpl, contracttype,
    crypto::Hash,
    Bytes, BytesN, Env, Vec,
};

/// Proposed standard context string for Soroban auth signatures over unmodified
/// `signature_payload` (`orgs/stellar/discussions/2091`).
pub const ML_DSA_AUTH_CONTEXT: &[u8] = b"stellar-soroban-auth/v1";

const INSTANCE_EXTEND_TO: u32 = 518_400;
const INSTANCE_MIN_EXT: u32 = 17_280;
const INSTANCE_MAX_EXT: u32 = 518_400;

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub enum SignerKey {
    Ed25519(BytesN<32>),
    MlDsa65(BytesN<1952>),
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub enum AccountSignature {
    Ed25519(BytesN<64>),
    MlDsa65(BytesN<3309>),
}

#[contracttype]
#[derive(Clone)]
enum DataKey {
    Signer,
}

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq, PartialOrd, Ord)]
#[repr(u32)]
pub enum AccountError {
    AlreadyInitialized = 1,
    NotInitialized = 2,
    SignatureSchemeMismatch = 3,
}

#[contract]
pub struct TollboxAccount;

#[contractimpl]
impl TollboxAccount {
    /// Initializes the account with an immutable Ed25519 or ML-DSA-65 signer key.
    pub fn __constructor(env: Env, signer: SignerKey) -> Result<(), AccountError> {
        if env.storage().instance().has(&DataKey::Signer) {
            return Err(AccountError::AlreadyInitialized);
        }
        env.storage().instance().set(&DataKey::Signer, &signer);
        env.storage().instance().extend_ttl_with_limits(
            INSTANCE_EXTEND_TO,
            INSTANCE_MIN_EXT,
            INSTANCE_MAX_EXT,
        );
        Ok(())
    }

    /// Returns the immutable signer configuration for inspection.
    pub fn signer(env: Env) -> Result<SignerKey, AccountError> {
        env.storage()
            .instance()
            .get(&DataKey::Signer)
            .ok_or(AccountError::NotInitialized)
    }

    /// Returns the FIPS 204 context tag enforced for ML-DSA-65 verification.
    pub fn mldsa_context(env: Env) -> Bytes {
        Bytes::from_slice(&env, ML_DSA_AUTH_CONTEXT)
    }
}

#[contractimpl]
impl CustomAccountInterface for TollboxAccount {
    type Signature = AccountSignature;
    type Error = AccountError;

    fn __check_auth(
        env: Env,
        signature_payload: Hash<32>,
        signatures: Self::Signature,
        _auth_contexts: Vec<Context>,
    ) -> Result<(), Self::Error> {
        let signer: SignerKey = env
            .storage()
            .instance()
            .get(&DataKey::Signer)
            .ok_or(AccountError::NotInitialized)?;

        let payload_bytes = Bytes::from(signature_payload.to_bytes());
        match (signer, signatures) {
            (SignerKey::Ed25519(pk), AccountSignature::Ed25519(sig)) => {
                env.crypto().ed25519_verify(&pk, &payload_bytes, &sig);
            }
            (SignerKey::MlDsa65(pk), AccountSignature::MlDsa65(sig)) => {
                let ctx = Bytes::from_slice(&env, ML_DSA_AUTH_CONTEXT);
                env.crypto()
                    .ml_dsa_65_verify(&pk, &payload_bytes, &sig, &ctx);
            }
            _ => return Err(AccountError::SignatureSchemeMismatch),
        }

        env.storage().instance().extend_ttl_with_limits(
            INSTANCE_EXTEND_TO,
            INSTANCE_MIN_EXT,
            INSTANCE_MAX_EXT,
        );
        Ok(())
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use soroban_sdk::Env;

    #[test]
    fn constructor_stores_ed25519_signer() {
        let env = Env::default();
        let pk = BytesN::from_array(&env, &[7u8; 32]);
        let id = env.register(TollboxAccount, (SignerKey::Ed25519(pk.clone()),));
        let client = TollboxAccountClient::new(&env, &id);

        assert_eq!(client.signer(), SignerKey::Ed25519(pk));
        assert_eq!(
            client.mldsa_context(),
            Bytes::from_slice(&env, ML_DSA_AUTH_CONTEXT)
        );
    }

    #[test]
    fn constructor_stores_mldsa65_signer_and_reports_context() {
        let env = Env::default();
        let pk = BytesN::from_array(&env, &[3u8; 1952]);
        let id = env.register(TollboxAccount, (SignerKey::MlDsa65(pk.clone()),));
        let client = TollboxAccountClient::new(&env, &id);

        assert_eq!(client.signer(), SignerKey::MlDsa65(pk));
        assert_eq!(
            client.mldsa_context().len(),
            ML_DSA_AUTH_CONTEXT.len() as u32
        );
    }

    #[test]
    fn scheme_mismatch_returns_error() {
        let env = Env::default();
        let pk = BytesN::from_array(&env, &[1u8; 32]);
        let id = env.register(TollboxAccount, (SignerKey::Ed25519(pk),));
        let hash = env.crypto().sha256(&Bytes::from_slice(&env, &[9u8; 32]));
        let wrong_sig = AccountSignature::MlDsa65(BytesN::from_array(&env, &[0u8; 3309]));
        let ctxs = Vec::new(&env);

        let res = env.as_contract(&id, || {
            TollboxAccount::__check_auth(env.clone(), hash, wrong_sig, ctxs)
        });
        assert_eq!(res, Err(AccountError::SignatureSchemeMismatch));
    }
}
