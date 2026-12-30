#![no_std]

//! Minimal zero-XLM Soroban smart account supporting:
//! - Ed25519
//! - FIPS 204 ML-DSA-65 (`CAP-87`, context `stellar-soroban-auth/v1` per discussion `#2091`)
//! - WebAuthn Passkeys (`secp256r1` / NIST P-256 with `UP` flag, `webauthn.get` type,
//!   exact unpadded base64url challenge match, and strict low-S enforcement)
//!
//! Holds tokens (including Circle Testnet USDC SAC) at a true `0.0000000 XLM`
//! balance with zero classic trustline reserve and zero BN254 cryptography.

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

const MAX_CLIENT_DATA_LEN: usize = 1024;
const WEBAUTHN_FLAG_UP: u8 = 0x01;
const B64URL_ALPHABET: &[u8; 64] =
    b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";

/// NIST P-256 curve order n / 2 (big-endian) for strict low-S ECDSA normalization.
const SECP256R1_HALF_ORDER: [u8; 32] = [
    0x7f, 0xff, 0xff, 0xff, 0x80, 0x00, 0x00, 0x00, 0x7f, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff,
    0xde, 0x73, 0x7d, 0x56, 0xd3, 0x8b, 0xcf, 0x42, 0x79, 0xdc, 0xe5, 0x61, 0x7e, 0x31, 0x92, 0xa8,
];

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub enum SignerKey {
    Ed25519(BytesN<32>),
    MlDsa65(BytesN<1952>),
    Passkey(BytesN<65>),
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct PasskeyAuth {
    pub authenticator_data: Bytes,
    pub client_data_json: Bytes,
    pub signature: BytesN<64>,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub enum AccountSignature {
    Ed25519(BytesN<64>),
    MlDsa65(BytesN<3309>),
    Passkey(PasskeyAuth),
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
    InvalidAuthenticatorData = 4,
    InvalidClientDataType = 5,
    ChallengeMismatch = 6,
    ClientDataTooLarge = 7,
    HighSSignature = 8,
}

/// Encodes a 32-byte digest into exact 43-byte unpadded RFC 4648 base64url.
fn encode_base64url_32(input: &[u8; 32]) -> [u8; 43] {
    let mut out = [0u8; 43];
    let mut i = 0;
    let mut o = 0;
    while i < 30 {
        let b0 = input[i] as usize;
        let b1 = input[i + 1] as usize;
        let b2 = input[i + 2] as usize;
        out[o] = B64URL_ALPHABET[b0 >> 2];
        out[o + 1] = B64URL_ALPHABET[((b0 & 0x03) << 4) | (b1 >> 4)];
        out[o + 2] = B64URL_ALPHABET[((b1 & 0x0f) << 2) | (b2 >> 6)];
        out[o + 3] = B64URL_ALPHABET[b2 & 0x3f];
        i += 3;
        o += 4;
    }
    let b0 = input[30] as usize;
    let b1 = input[31] as usize;
    out[40] = B64URL_ALPHABET[b0 >> 2];
    out[41] = B64URL_ALPHABET[((b0 & 0x03) << 4) | (b1 >> 4)];
    out[42] = B64URL_ALPHABET[(b1 & 0x0f) << 2];
    out
}

fn contains_subslice(haystack: &[u8], needle: &[u8]) -> bool {
    if needle.is_empty() || needle.len() > haystack.len() {
        return false;
    }
    let last = haystack.len() - needle.len();
    let mut i = 0;
    while i <= last {
        if &haystack[i..i + needle.len()] == needle {
            return true;
        }
        i += 1;
    }
    false
}

fn is_low_s(sig: &[u8; 64]) -> bool {
    let mut i = 0;
    while i < 32 {
        let s_byte = sig[32 + i];
        let half_byte = SECP256R1_HALF_ORDER[i];
        if s_byte < half_byte {
            return true;
        }
        if s_byte > half_byte {
            return false;
        }
        i += 1;
    }
    true
}

#[contract]
pub struct TollboxAccount;

#[contractimpl]
impl TollboxAccount {
    /// Initializes the account with an immutable Ed25519, ML-DSA-65, or WebAuthn Passkey signer.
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

        let payload_arr = signature_payload.to_array();
        match (signer, signatures) {
            (SignerKey::Ed25519(pk), AccountSignature::Ed25519(sig)) => {
                let payload_bytes = Bytes::from_array(&env, &payload_arr);
                env.crypto().ed25519_verify(&pk, &payload_bytes, &sig);
            }
            (SignerKey::MlDsa65(pk), AccountSignature::MlDsa65(sig)) => {
                let payload_bytes = Bytes::from_array(&env, &payload_arr);
                let ctx = Bytes::from_slice(&env, ML_DSA_AUTH_CONTEXT);
                env.crypto()
                    .ml_dsa_65_verify(&pk, &payload_bytes, &sig, &ctx);
            }
            (SignerKey::Passkey(pk), AccountSignature::Passkey(auth)) => {
                if auth.authenticator_data.len() < 37 {
                    return Err(AccountError::InvalidAuthenticatorData);
                }
                let flags = auth.authenticator_data.get(32).unwrap_or(0);
                if (flags & WEBAUTHN_FLAG_UP) != WEBAUTHN_FLAG_UP {
                    return Err(AccountError::InvalidAuthenticatorData);
                }
                let cd_len = auth.client_data_json.len() as usize;
                if cd_len > MAX_CLIENT_DATA_LEN {
                    return Err(AccountError::ClientDataTooLarge);
                }
                let mut cd_buf = [0u8; MAX_CLIENT_DATA_LEN];
                auth.client_data_json.copy_into_slice(&mut cd_buf[..cd_len]);
                let cd_slice = &cd_buf[..cd_len];

                if !contains_subslice(cd_slice, br#""type":"webauthn.get""#) {
                    return Err(AccountError::InvalidClientDataType);
                }

                let challenge_b64 = encode_base64url_32(&payload_arr);
                let mut expected = [0u8; 13 + 43 + 1];
                expected[..13].copy_from_slice(br#""challenge":""#);
                expected[13..56].copy_from_slice(&challenge_b64);
                expected[56] = b'"';
                if !contains_subslice(cd_slice, &expected) {
                    return Err(AccountError::ChallengeMismatch);
                }

                let sig_arr = auth.signature.to_array();
                if !is_low_s(&sig_arr) {
                    return Err(AccountError::HighSSignature);
                }

                let cd_hash = env.crypto().sha256(&auth.client_data_json);
                let mut message = auth.authenticator_data.clone();
                message.extend_from_array(&cd_hash.to_array());
                let msg_hash = env.crypto().sha256(&message);

                env.crypto()
                    .secp256r1_verify(&pk, &msg_hash, &auth.signature);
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

    const PK65: [u8; 65] = [
        0x04, 0x63, 0xf5, 0x18, 0x5a, 0x24, 0xcf, 0x34, 0x09, 0xa2, 0x00, 0xe9, 0xa7, 0x22, 0x43,
        0x00, 0x61, 0xd5, 0x5b, 0x5c, 0xee, 0x93, 0x3b, 0xbc, 0x28, 0x33, 0xac, 0x95, 0x71, 0x2e,
        0x14, 0xf4, 0xd4, 0xa4, 0xd1, 0x8e, 0x46, 0x82, 0xc2, 0x6c, 0xb4, 0x87, 0xf6, 0x34, 0x3b,
        0x27, 0x86, 0x05, 0x73, 0x9c, 0xc0, 0xa3, 0x17, 0x8c, 0xc5, 0x73, 0xd9, 0xe3, 0x9d, 0x0e,
        0xdf, 0xb0, 0x42, 0x68, 0x9b,
    ];
    const AUTH_DATA: [u8; 37] = [
        0x21, 0x60, 0xaf, 0xd5, 0x64, 0x4a, 0x33, 0x5e, 0x1b, 0x22, 0xac, 0x46, 0x50, 0xce, 0x7b,
        0x85, 0x4c, 0x42, 0xb7, 0x47, 0xd1, 0xb8, 0x92, 0xa6, 0x60, 0x1f, 0x16, 0xe2, 0xbf, 0x17,
        0x84, 0x54, 0x05, 0x00, 0x00, 0x00, 0x01,
    ];
    const SIG_LOW: [u8; 64] = [
        0x1d, 0xab, 0x97, 0x3e, 0x6c, 0xe5, 0x80, 0x56, 0xa0, 0x31, 0x93, 0xb5, 0xc0, 0xca, 0xd8,
        0xa9, 0xb8, 0xc9, 0xa5, 0xe2, 0x13, 0xf0, 0x1e, 0x73, 0x8e, 0xe4, 0x26, 0xa2, 0xf3, 0x40,
        0xfc, 0x2f, 0x02, 0xf3, 0x70, 0x12, 0xe8, 0x19, 0x79, 0xdc, 0x28, 0xda, 0xd9, 0x90, 0x28,
        0x42, 0xa4, 0x8d, 0x60, 0x95, 0xc1, 0xa9, 0xc4, 0x12, 0x42, 0x4e, 0xc8, 0xf1, 0x47, 0xc0,
        0xc7, 0x1c, 0x68, 0x74,
    ];
    const SIG_HIGH: [u8; 64] = [
        0x1d, 0xab, 0x97, 0x3e, 0x6c, 0xe5, 0x80, 0x56, 0xa0, 0x31, 0x93, 0xb5, 0xc0, 0xca, 0xd8,
        0xa9, 0xb8, 0xc9, 0xa5, 0xe2, 0x13, 0xf0, 0x1e, 0x73, 0x8e, 0xe4, 0x26, 0xa2, 0xf3, 0x40,
        0xfc, 0x2f, 0xfd, 0x0c, 0x8f, 0xec, 0x17, 0xe6, 0x86, 0x24, 0xd7, 0x25, 0x26, 0x6f, 0xd7,
        0xbd, 0x5b, 0x72, 0x5c, 0x51, 0x39, 0x03, 0xe3, 0x05, 0x5c, 0x36, 0x2a, 0xc8, 0x83, 0x02,
        0x35, 0x46, 0xbc, 0xdd,
    ];
    const CLIENT_DATA: &[u8] =
        br#"{"type":"webauthn.get","challenge":"PO6VyI1UTC1IhssjW84JLh8GTC5ntRtzMClmvb2xx2U","origin":"https://tollbox.faizzz.web.id"}"#;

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

    #[test]
    fn base64url_matches_rfc4648_vector() {
        let encoded = encode_base64url_32(&[0x42u8; 32]);
        assert_eq!(&encoded, b"QkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkI");
    }

    #[test]
    fn passkey_valid_assertion_succeeds() {
        let env = Env::default();
        let pk = BytesN::from_array(&env, &PK65);
        let id = env.register(TollboxAccount, (SignerKey::Passkey(pk.clone()),));
        let client = TollboxAccountClient::new(&env, &id);
        assert_eq!(client.signer(), SignerKey::Passkey(pk));

        let payload = env
            .crypto()
            .sha256(&Bytes::from_slice(&env, b"tollbox-passkey-test-1"));
        let auth = AccountSignature::Passkey(PasskeyAuth {
            authenticator_data: Bytes::from_slice(&env, &AUTH_DATA),
            client_data_json: Bytes::from_slice(&env, CLIENT_DATA),
            signature: BytesN::from_array(&env, &SIG_LOW),
        });
        let res = env.as_contract(&id, || {
            TollboxAccount::__check_auth(env.clone(), payload, auth, Vec::new(&env))
        });
        assert_eq!(res, Ok(()));
    }

    #[test]
    fn passkey_rejects_high_s_malleability() {
        let env = Env::default();
        let id = env.register(
            TollboxAccount,
            (SignerKey::Passkey(BytesN::from_array(&env, &PK65)),),
        );
        let payload = env
            .crypto()
            .sha256(&Bytes::from_slice(&env, b"tollbox-passkey-test-1"));
        let auth = AccountSignature::Passkey(PasskeyAuth {
            authenticator_data: Bytes::from_slice(&env, &AUTH_DATA),
            client_data_json: Bytes::from_slice(&env, CLIENT_DATA),
            signature: BytesN::from_array(&env, &SIG_HIGH),
        });
        let res = env.as_contract(&id, || {
            TollboxAccount::__check_auth(env.clone(), payload, auth, Vec::new(&env))
        });
        assert_eq!(res, Err(AccountError::HighSSignature));
    }

    #[test]
    fn passkey_rejects_missing_up_flag_wrong_type_and_challenge_mismatch() {
        let env = Env::default();
        let id = env.register(
            TollboxAccount,
            (SignerKey::Passkey(BytesN::from_array(&env, &PK65)),),
        );
        let payload = env
            .crypto()
            .sha256(&Bytes::from_slice(&env, b"tollbox-passkey-test-1"));

        let mut no_up = AUTH_DATA;
        no_up[32] = 0x00;
        let res_up = env.as_contract(&id, || {
            TollboxAccount::__check_auth(
                env.clone(),
                payload.clone(),
                AccountSignature::Passkey(PasskeyAuth {
                    authenticator_data: Bytes::from_slice(&env, &no_up),
                    client_data_json: Bytes::from_slice(&env, CLIENT_DATA),
                    signature: BytesN::from_array(&env, &SIG_LOW),
                }),
                Vec::new(&env),
            )
        });
        assert_eq!(res_up, Err(AccountError::InvalidAuthenticatorData));

        let wrong_type = br#"{"type":"webauthn.create","challenge":"PO6VyI1UTC1IhssjW84JLh8GTC5ntRtzMClmvb2xx2U","origin":"https://tollbox.faizzz.web.id"}"#;
        let res_type = env.as_contract(&id, || {
            TollboxAccount::__check_auth(
                env.clone(),
                payload,
                AccountSignature::Passkey(PasskeyAuth {
                    authenticator_data: Bytes::from_slice(&env, &AUTH_DATA),
                    client_data_json: Bytes::from_slice(&env, wrong_type),
                    signature: BytesN::from_array(&env, &SIG_LOW),
                }),
                Vec::new(&env),
            )
        });
        assert_eq!(res_type, Err(AccountError::InvalidClientDataType));

        let wrong_payload = env
            .crypto()
            .sha256(&Bytes::from_slice(&env, b"wrong-challenge"));
        let res_chal = env.as_contract(&id, || {
            TollboxAccount::__check_auth(
                env.clone(),
                wrong_payload,
                AccountSignature::Passkey(PasskeyAuth {
                    authenticator_data: Bytes::from_slice(&env, &AUTH_DATA),
                    client_data_json: Bytes::from_slice(&env, CLIENT_DATA),
                    signature: BytesN::from_array(&env, &SIG_LOW),
                }),
                Vec::new(&env),
            )
        });
        assert_eq!(res_chal, Err(AccountError::ChallengeMismatch));
    }
}
