// AES-GCM 256 encryption of the vault with a key derived from the family seed (PBKDF2).
export type Blob64 = { iv: string; ct: string };

const enc = new TextEncoder();
const dec = new TextDecoder();
const b64 = (u: Uint8Array) => btoa(String.fromCharCode(...u));
const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

async function keyFrom(seed: string): Promise<CryptoKey> {
  const base = await crypto.subtle.importKey(
    "raw",
    enc.encode(seed.toUpperCase()),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  return crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      // Kept from before the rename to SafeCall: changing the salt would lock every saved vault.
      salt: enc.encode("echoguard-vault-v1"),
      iterations: 150_000,
      hash: "SHA-256",
    },
    base,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

export async function encryptJson(seed: string, data: unknown): Promise<Blob64> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await keyFrom(seed);
  const ct = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    enc.encode(JSON.stringify(data)),
  );
  return { iv: b64(iv), ct: b64(new Uint8Array(ct)) };
}

export async function decryptJson<T>(seed: string, blob: Blob64): Promise<T> {
  const key = await keyFrom(seed);
  const pt = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: unb64(blob.iv) },
    key,
    unb64(blob.ct),
  );
  return JSON.parse(dec.decode(pt)) as T;
}
