// AES-GCM 256 encryption with a key derived from a secret (PBKDF2-SHA256), via Web Crypto.
// Used for the vault on this phone, and for everything SafeCall sends to the sync server.
export type Blob64 = { iv: string; ct: string };

const enc = new TextEncoder();
const dec = new TextDecoder();
const b64 = (u: Uint8Array) => btoa(String.fromCharCode(...u));
const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

/**
 * Browsers switch Web Crypto off on plain-http pages that are not localhost (for example
 * http://192.168.x.x when testing on a phone over Wi-Fi). Saving the vault then cannot work,
 * so screens use this to say "open the secure https link" instead of a vague error.
 */
export const canEncrypt = () => typeof crypto !== "undefined" && !!crypto.subtle;

/** The error message key to show after a failed save: the https hint when encryption is off. */
export const saveErrorKey = (fallback = "common.error") =>
  canEncrypt() ? fallback : "common.needsHttps";

// Kept from before the rename to SafeCall: changing the salt would lock every saved vault.
const VAULT_SALT = "echoguard-vault-v1";

// Deriving a key takes ~100 ms on a budget phone; do it once per secret.
const keys = new Map<string, Promise<CryptoKey>>();

function keyFrom(secret: string, salt: string): Promise<CryptoKey> {
  const id = `${salt}\u0000${secret}`;
  let k = keys.get(id);
  if (!k) {
    k = (async () => {
      const base = await crypto.subtle.importKey(
        "raw",
        enc.encode(secret.toUpperCase()),
        "PBKDF2",
        false,
        ["deriveKey"],
      );
      return crypto.subtle.deriveKey(
        { name: "PBKDF2", salt: enc.encode(salt), iterations: 150_000, hash: "SHA-256" },
        base,
        { name: "AES-GCM", length: 256 },
        false,
        ["encrypt", "decrypt"],
      );
    })();
    k.catch(() => keys.delete(id));
    keys.set(id, k);
  }
  return k;
}

export async function encryptJson(
  secret: string,
  data: unknown,
  salt: string = VAULT_SALT,
): Promise<Blob64> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await keyFrom(secret, salt);
  const ct = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    enc.encode(JSON.stringify(data)),
  );
  return { iv: b64(iv), ct: b64(new Uint8Array(ct)) };
}

export async function decryptJson<T>(
  secret: string,
  blob: Blob64,
  salt: string = VAULT_SALT,
): Promise<T> {
  const key = await keyFrom(secret, salt);
  const pt = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: unb64(blob.iv) },
    key,
    unb64(blob.ct),
  );
  return JSON.parse(dec.decode(pt)) as T;
}

/** The same, packed into one string ("iv.ciphertext") for a database text column. */
export async function lock(secret: string, data: unknown, salt?: string): Promise<string> {
  const b = await encryptJson(secret, data, salt);
  return `${b.iv}.${b.ct}`;
}

export async function unlock<T>(secret: string, s: string, salt?: string): Promise<T> {
  const [iv = "", ct = ""] = s.split(".");
  return decryptJson<T>(secret, { iv, ct }, salt);
}
