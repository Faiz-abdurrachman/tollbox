"use client";

import { Keypair } from "@stellar/stellar-sdk";
import { ml_dsa65 } from "@noble/post-quantum/ml-dsa.js";
import { MLDSA_CONTEXT } from "./constants";
import { createPasskeySigner, isPasskeySupported, signWithPasskey } from "./webauthn";

export type AppMode = "cold" | "wallet";
export type SignerScheme = "ed25519" | "mldsa65" | "passkey";
export type FeeAsset = "USDC" | "EURC";

export interface StatusPayload {
  ledger: number;
  protocolVersion: number;
  oracle: {
    xlm: { usd: number; timestamp: number } | null;
    usdc: { usd: number; timestamp: number } | null;
    eurc: { usd: number; timestamp: number } | null;
    ageSecs: number | null;
    maxAgeSecs: number;
    fxBufferBps: number;
  };
  quote: {
    rawFeeUnits: string;
    bufferedFeeUnits: string;
    finalFeeUnits: string;
    minFloorApplied: boolean;
    eurcEstimatedRawUnits: number | null;
  };
  treasury: {
    circleUsdcUnits: string;
    sessionsRemaining: number;
    lowBalance: boolean;
  };
  tenant: {
    id: number;
    muxedDeposit: string;
    balanceUnits: string;
    daySpentUnits: string;
    dailyCapUnits: string;
  };
}

export interface EphemeralSigner {
  scheme: SignerScheme;
  publicKeyHex: string;
  edKp?: Keypair;
  pqSecret?: Uint8Array;
  credentialId?: Uint8Array;
}

export interface ProvisionedAccount {
  accountId: string;
  scheme: SignerScheme;
  deployExplorerUrl?: string;
  dripExplorerUrl?: string;
  usdcUnits: string;
}

export interface AuthPayloadItem {
  entryBase64: string;
  payloadHex: string;
}

export type SignedAuthPayload =
  | {
      entryBase64: string;
      expirationLedger: number;
      scheme: "mldsa65" | "ed25519";
      signatureHex: string;
    }
  | {
      entryBase64: string;
      expirationLedger: number;
      scheme: "passkey";
      authenticatorDataHex: string;
      clientDataJsonHex: string;
      signatureHex: string;
    };

export function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export function hexToBytes(hex: string): Uint8Array {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

export async function generateLocalSigner(scheme: SignerScheme): Promise<EphemeralSigner> {
  if (scheme === "mldsa65") {
    const kp = ml_dsa65.keygen();
    return {
      scheme: "mldsa65",
      publicKeyHex: bytesToHex(kp.publicKey),
      pqSecret: kp.secretKey,
    };
  }
  if (scheme === "passkey") {
    if (!isPasskeySupported()) {
      throw new Error("Passkeys are unavailable on this browser. Try Quick Demo or Quantum-Safe.");
    }
    const cred = await createPasskeySigner();
    return {
      scheme: "passkey",
      publicKeyHex: cred.publicKeyHex,
      credentialId: cred.credentialId,
    };
  }
  const kp = Keypair.random();
  return {
    scheme: "ed25519",
    publicKeyHex: bytesToHex(new Uint8Array(kp.rawPublicKey())),
    edKp: kp,
  };
}

export async function signLocalAuthPayloads(
  signer: EphemeralSigner,
  payloads: ReadonlyArray<AuthPayloadItem>,
  expirationLedger: number,
  isStale?: () => boolean,
): Promise<SignedAuthPayload[]> {
  const ctxBytes = new TextEncoder().encode(MLDSA_CONTEXT);
  const signedAuths: SignedAuthPayload[] = [];

  for (const item of payloads) {
    const payloadBytes = hexToBytes(item.payloadHex);
    if (signer.scheme === "mldsa65") {
      if (!signer.pqSecret) throw new Error("ML-DSA-65 signer key missing.");
      const sig = ml_dsa65.sign(payloadBytes, signer.pqSecret, { context: ctxBytes });
      signedAuths.push({
        entryBase64: item.entryBase64,
        expirationLedger,
        scheme: "mldsa65",
        signatureHex: bytesToHex(sig),
      });
    } else if (signer.scheme === "passkey") {
      if (!signer.credentialId) {
        throw new Error("Passkey credential missing. Create a new passkey account.");
      }
      const assertion = await signWithPasskey(signer.credentialId, payloadBytes);
      if (isStale?.()) return [];
      signedAuths.push({
        entryBase64: item.entryBase64,
        expirationLedger,
        scheme: "passkey",
        authenticatorDataHex: assertion.authenticatorDataHex,
        clientDataJsonHex: assertion.clientDataJsonHex,
        signatureHex: assertion.signatureHex,
      });
    } else {
      if (!signer.edKp) throw new Error("Ed25519 signer key missing.");
      const sig = signer.edKp.sign(Buffer.from(payloadBytes));
      signedAuths.push({
        entryBase64: item.entryBase64,
        expirationLedger,
        scheme: "ed25519",
        signatureHex: bytesToHex(new Uint8Array(sig)),
      });
    }
  }

  return signedAuths;
}
