const encoder = new TextEncoder();
const decoder = new TextDecoder();

function toBase64(bytes) {
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(bytes).toString('base64');
  }
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function fromBase64(base64) {
  if (typeof Buffer !== 'undefined') {
    return new Uint8Array(Buffer.from(base64, 'base64'));
  }
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Derive a 256-bit AES-GCM CryptoKey from a Trusted Circle's Wax Seal passphrase.
 * The passphrase never leaves the user's browser.
 *
 * @param {string} passphrase
 * @param {string} circleCode
 * @returns {Promise<CryptoKey>}
 */
export async function deriveWaxSealKey(passphrase, circleCode) {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) {
    throw new Error('Web Crypto API (crypto.subtle) is unavailable in this context.');
  }

  const normalizedCircle = String(circleCode || 'DEFAULT').trim().toUpperCase();
  const baseKey = await subtle.importKey(
    'raw',
    encoder.encode(String(passphrase)),
    { name: 'PBKDF2' },
    false,
    ['deriveKey']
  );

  return subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: encoder.encode(`MARAUDERS_WAX_SEAL_V1:${normalizedCircle}`),
      iterations: 100000,
      hash: 'SHA-256',
    },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

/**
 * Encrypt any JSON-serializable Marauder location packet using AES-GCM.
 *
 * @param {CryptoKey} key
 * @param {object} payload
 * @returns {Promise<{ iv: string, ciphertext: string }>}
 */
export async function sealPayload(key, payload) {
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
  const plaintext = encoder.encode(JSON.stringify(payload));
  const encrypted = await globalThis.crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    plaintext
  );

  return {
    iv: toBase64(iv),
    ciphertext: toBase64(new Uint8Array(encrypted)),
  };
}

/**
 * Decrypt an incoming AES-GCM Wax Seal packet. Returns null if the seal key
 * does not match or the ciphertext was tampered with.
 *
 * @param {CryptoKey} key
 * @param {string} ivBase64
 * @param {string} ciphertextBase64
 * @returns {Promise<object | null>}
 */
export async function unsealPayload(key, ivBase64, ciphertextBase64) {
  try {
    const iv = fromBase64(ivBase64);
    const ciphertext = fromBase64(ciphertextBase64);
    const decrypted = await globalThis.crypto.subtle.decrypt(
      { name: 'AES-GCM', iv },
      key,
      ciphertext
    );
    return JSON.parse(decoder.decode(decrypted));
  } catch {
    return null;
  }
}

export const PUBLIC_REALM_CREDS = {
  circleCode: 'ALL-MARAUDERS',
  waxSealSecret: 'MARAUDERS-PUBLIC-REALM-SEAL-V1',
  isPrivate: false,
};

/**
 * Generate a fresh private Trusted Circle code and random Wax Seal secret.
 * @returns {{ circleCode: string, waxSealSecret: string, isPrivate: boolean }}
 */
export function generateCircleCredentials() {
  const prefixes = ['HOGS', 'MOON', 'PADF', 'PRON', 'GRIM', 'STAG', 'OWLS', 'WAND'];
  const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
  const num = Math.floor(100 + Math.random() * 900);
  const circleCode = `${prefix}-${num}`;

  const randomBytes = globalThis.crypto.getRandomValues(new Uint8Array(12));
  const waxSealSecret = Array.from(randomBytes, (b) => b.toString(16).padStart(2, '0')).join('');

  return { circleCode, waxSealSecret, isPrivate: true };
}
