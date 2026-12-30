"use client";

/**
 * Pure WebAuthn / Passkey (ES256 / secp256r1) client helper for Soroban smart accounts.
 * - Extracts the exact 65-byte SEC1 uncompressed public key (0x04 || X || Y).
 * - Converts WebAuthn DER ECDSA signatures to raw 64-byte (r || s) with strict low-S
 *   normalization matching `tollbox-account::__check_auth`.
 */

const SECP256R1_ORDER = BigInt(
  "0xffffffff00000000ffffffffffffffffbce6faada7179e84f3b9cac2fc632551",
);
const SECP256R1_HALF_ORDER = BigInt(
  "0x7fffffff800000007fffffffffffffffde737d56d38bcf4279dce5617e3192a8",
);

export interface PasskeyCredential {
  credentialId: Uint8Array;
  publicKey65: Uint8Array;
  publicKeyHex: string;
}

export interface PasskeyAssertion {
  authenticatorDataHex: string;
  clientDataJsonHex: string;
  signatureHex: string;
}

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return copy.buffer;
}

function bigIntToBytes32(value: bigint): Uint8Array {
  const hex = value.toString(16).padStart(64, "0");
  const out = new Uint8Array(32);
  for (let i = 0; i < 32; i++) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function bytesToBigInt(bytes: Uint8Array): bigint {
  let out = 0n;
  for (let i = 0; i < bytes.length; i++) {
    out = (out << 8n) | BigInt(bytes[i]);
  }
  return out;
}

/**
 * Fallback extractor reading P-256 X (-2) and Y (-3) coordinates from the
 * COSE key inside WebAuthn authenticatorData (authData offset 37+).
 */
function extractP256FromAuthData(authData: Uint8Array): Uint8Array {
  if (authData.length < 55) {
    throw new Error("Authenticator data too short to contain credential key.");
  }
  const flags = authData[32];
  if ((flags & 0x40) === 0) {
    throw new Error("Authenticator did not include attested credential data.");
  }
  const credIdLen = (authData[53] << 8) | authData[54];
  const cose = authData.subarray(55 + credIdLen);

  // Locate COSE EC2 P-256 labels: -2 (0x21 0x58 0x20 <32B X>) and -3 (0x22 0x58 0x20 <32B Y>)
  const findCoord = (labelByte: number): Uint8Array => {
    for (let i = 0; i + 35 <= cose.length; i++) {
      if (cose[i] === labelByte && cose[i + 1] === 0x58 && cose[i + 2] === 0x20) {
        return cose.subarray(i + 3, i + 35);
      }
    }
    throw new Error("Could not extract P-256 coordinate from passkey attestation.");
  };

  const x = findCoord(0x21);
  const y = findCoord(0x22);
  const pk65 = new Uint8Array(65);
  pk65[0] = 0x04;
  pk65.set(x, 1);
  pk65.set(y, 33);
  return pk65;
}

function derEcdsaToLowSRaw64(der: Uint8Array): Uint8Array {
  if (der.length < 8 || der[0] !== 0x30) {
    throw new Error("Invalid DER ECDSA signature header.");
  }
  let offset = 2;
  if (der[1] & 0x80) {
    const lenBytes = der[1] & 0x7f;
    offset = 2 + lenBytes;
  }
  if (offset + 2 > der.length || der[offset] !== 0x02) {
    throw new Error("Invalid DER R integer tag.");
  }
  const rLen = der[offset + 1];
  if (rLen === 0 || offset + 2 + rLen > der.length) {
    throw new Error("Invalid DER R integer bounds.");
  }
  const rRaw = der.subarray(offset + 2, offset + 2 + rLen);
  offset = offset + 2 + rLen;

  if (offset + 2 > der.length || der[offset] !== 0x02) {
    throw new Error("Invalid DER S integer tag.");
  }
  const sLen = der[offset + 1];
  if (sLen === 0 || offset + 2 + sLen > der.length) {
    throw new Error("Invalid DER S integer bounds.");
  }
  const sRaw = der.subarray(offset + 2, offset + 2 + sLen);

  const rBig = bytesToBigInt(rRaw);
  let sBig = bytesToBigInt(sRaw);
  if (rBig <= 0n || rBig >= SECP256R1_ORDER || sBig <= 0n || sBig >= SECP256R1_ORDER) {
    throw new Error("ECDSA signature scalar out of secp256r1 curve range.");
  }
  if (sBig > SECP256R1_HALF_ORDER) {
    sBig = SECP256R1_ORDER - sBig;
  }

  const out = new Uint8Array(64);
  out.set(bigIntToBytes32(rBig), 0);
  out.set(bigIntToBytes32(sBig), 32);
  return out;
}

export function isPasskeySupported(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.PublicKeyCredential !== "undefined" &&
    typeof navigator !== "undefined" &&
    typeof navigator.credentials?.create === "function" &&
    typeof navigator.credentials?.get === "function"
  );
}

export async function createPasskeySigner(): Promise<PasskeyCredential> {
  if (!isPasskeySupported()) {
    throw new Error("Passkeys are unavailable on this browser. Try Ed25519 or ML-DSA-65.");
  }

  const challenge = crypto.getRandomValues(new Uint8Array(32));
  const userId = crypto.getRandomValues(new Uint8Array(16));
  const rpId = window.location.hostname;

  const cred = (await navigator.credentials.create({
    publicKey: {
      challenge: toArrayBuffer(challenge),
      rp: { name: "Tollbox", id: rpId },
      user: {
        id: toArrayBuffer(userId),
        name: `tollbox-${toHex(userId.subarray(0, 4))}`,
        displayName: "Tollbox Zero-XLM Account",
      },
      pubKeyCredParams: [{ type: "public-key", alg: -7 }],
      authenticatorSelection: {
        userVerification: "preferred",
        residentKey: "preferred",
      },
      attestation: "none",
      timeout: 60_000,
    },
  })) as PublicKeyCredential | null;

  if (!cred) {
    throw new Error("Passkey setup was cancelled.");
  }
  const resp = cred.response as AuthenticatorAttestationResponse;
  let pk65: Uint8Array | null = null;

  if (typeof resp.getPublicKey === "function") {
    const spkiBuf = resp.getPublicKey();
    if (spkiBuf) {
      const spki = new Uint8Array(spkiBuf);
      if (spki.length >= 65 && spki[spki.length - 65] === 0x04) {
        pk65 = spki.subarray(spki.length - 65);
      }
    }
  }
  if (!pk65 && typeof resp.getAuthenticatorData === "function") {
    pk65 = extractP256FromAuthData(new Uint8Array(resp.getAuthenticatorData()));
  }
  if (!pk65 || pk65.length !== 65 || pk65[0] !== 0x04) {
    throw new Error("Browser returned an unsupported key format (expected P-256).");
  }

  return {
    credentialId: new Uint8Array(cred.rawId),
    publicKey65: pk65,
    publicKeyHex: toHex(pk65),
  };
}

export async function signWithPasskey(
  credentialId: Uint8Array,
  payloadBytes32: Uint8Array,
): Promise<PasskeyAssertion> {
  if (!isPasskeySupported()) {
    throw new Error("Passkeys are unavailable on this browser.");
  }

  const assertion = (await navigator.credentials.get({
    publicKey: {
      challenge: toArrayBuffer(payloadBytes32),
      rpId: window.location.hostname,
      allowCredentials: [
        {
          id: toArrayBuffer(credentialId),
          type: "public-key",
        },
      ],
      userVerification: "preferred",
      timeout: 60_000,
    },
  })) as PublicKeyCredential | null;

  if (!assertion) {
    throw new Error("Passkey prompt was cancelled.");
  }
  const resp = assertion.response as AuthenticatorAssertionResponse;
  const authData = new Uint8Array(resp.authenticatorData);
  const clientDataJson = new Uint8Array(resp.clientDataJSON);
  const rawSig64 = derEcdsaToLowSRaw64(new Uint8Array(resp.signature));

  return {
    authenticatorDataHex: toHex(authData),
    clientDataJsonHex: toHex(clientDataJson),
    signatureHex: toHex(rawSig64),
  };
}
