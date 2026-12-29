#![no_std]

//! Minimal demo target contract for Tollbox live Stellar Testnet verification.
//!
//! Exposes two entrypoints:
//! - [`DemoTarget::ping`]: permissionless counter increment requiring no user auth
//!   (exercises the `OpenZeppelin/stellar-contracts#1080` replay precondition).
//! - [`DemoTarget::stamp`]: user-authorized counter write (exercises zero-XLM `C...`
//!   smart-account calls routed through `tollbox-paymaster`).

use soroban_sdk::{contract, contractevent, contractimpl, contracttype, Address, Env, Symbol};

const PERSISTENT_TTL_THRESHOLD: u32 = 17_280;
const PERSISTENT_TTL_EXTEND: u32 = 518_400;
const INSTANCE_TTL_THRESHOLD: u32 = 17_280;
const INSTANCE_TTL_EXTEND: u32 = 518_400;

#[contracttype]
#[derive(Clone)]
enum DataKey {
    PingCount,
    UserStamps(Address),
}

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Pinged {
    pub tag: Symbol,
    pub total: u64,
}

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Stamped {
    #[topic]
    pub user: Address,
    pub note: Symbol,
    pub count: u64,
}

#[contract]
pub struct DemoTarget;

#[contractimpl]
impl DemoTarget {
    /// Permissionless call requiring no authorization from the caller.
    /// Increments the global ping counter and emits a [`Pinged`] event.
    pub fn ping(env: Env, tag: Symbol) -> u64 {
        let key = DataKey::PingCount;
        let next = env
            .storage()
            .instance()
            .get::<_, u64>(&key)
            .unwrap_or(0)
            .saturating_add(1);
        env.storage().instance().set(&key, &next);
        env.storage()
            .instance()
            .extend_ttl(INSTANCE_TTL_THRESHOLD, INSTANCE_TTL_EXTEND);
        Pinged { tag, total: next }.publish(&env);
        next
    }

    /// User-authorized call proving delegated fee payment for a state-changing action.
    pub fn stamp(env: Env, user: Address, note: Symbol) -> u64 {
        user.require_auth();
        let key = DataKey::UserStamps(user.clone());
        let next = env
            .storage()
            .persistent()
            .get::<_, u64>(&key)
            .unwrap_or(0)
            .saturating_add(1);
        env.storage().persistent().set(&key, &next);
        env.storage().persistent().extend_ttl(
            &key,
            PERSISTENT_TTL_THRESHOLD,
            PERSISTENT_TTL_EXTEND,
        );
        env.storage()
            .instance()
            .extend_ttl(INSTANCE_TTL_THRESHOLD, INSTANCE_TTL_EXTEND);
        Stamped {
            user,
            note,
            count: next,
        }
        .publish(&env);
        next
    }

    /// Returns total pings recorded on this target.
    pub fn get_pings(env: Env) -> u64 {
        env.storage()
            .instance()
            .get::<_, u64>(&DataKey::PingCount)
            .unwrap_or(0)
    }

    /// Returns total stamps recorded for `user`.
    pub fn get_stamps(env: Env, user: Address) -> u64 {
        env.storage()
            .persistent()
            .get::<_, u64>(&DataKey::UserStamps(user))
            .unwrap_or(0)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use soroban_sdk::{symbol_short, testutils::Address as _, Env};

    #[test]
    fn ping_increments_without_auth() {
        let env = Env::default();
        let id = env.register(DemoTarget, ());
        let client = DemoTargetClient::new(&env, &id);

        assert_eq!(client.get_pings(), 0);
        assert_eq!(client.ping(&symbol_short!("hello")), 1);
        assert_eq!(client.ping(&symbol_short!("hello")), 2);
        assert_eq!(client.get_pings(), 2);
    }

    #[test]
    fn stamp_requires_user_auth_and_tracks_per_user() {
        let env = Env::default();
        env.mock_all_auths();
        let id = env.register(DemoTarget, ());
        let client = DemoTargetClient::new(&env, &id);
        let alice = Address::generate(&env);
        let bob = Address::generate(&env);

        assert_eq!(client.stamp(&alice, &symbol_short!("ok")), 1);
        assert_eq!(client.stamp(&alice, &symbol_short!("ok2")), 2);
        assert_eq!(client.stamp(&bob, &symbol_short!("hi")), 1);
        assert_eq!(client.get_stamps(&alice), 2);
        assert_eq!(client.get_stamps(&bob), 1);
    }
}
