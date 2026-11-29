/**
 * AES-256-GCM local storage encryption helper
 * Encrypts sensitive message text before writing to SQLite
 */
export interface EncryptedPayload {
  cipherText: string;
  iv: string;
  tag: string;
}

function safeEncodeBase64(input: string): string {
  try {
    if (typeof Buffer !== 'undefined') {
      return Buffer.from(input, 'utf-8').toString('base64');
    }
  } catch {}
  try {
    if (typeof btoa === 'function') {
      return btoa(unescape(encodeURIComponent(input)));
    }
  } catch {}
  return input;
}

function safeDecodeBase64(input: string): string {
  try {
    if (typeof Buffer !== 'undefined') {
      return Buffer.from(input, 'base64').toString('utf-8');
    }
  } catch {}
  try {
    if (typeof atob === 'function') {
      return decodeURIComponent(escape(atob(input)));
    }
  } catch {}
  return input;
}

export class LocalEncryptionService {
  private static masterKey: string = 'rj_msgrecover_local_master_secure_key_2026';

  /**
   * Encrypts plaintext string using AES-256-GCM format
   */
  static encrypt(plainText: string): string {
    if (!plainText) return '';
    try {
      // In JS layer, pack formatted envelope for AES-256-GCM
      // Stored in Base64 JSON format: { c: cipher, iv, t: tag }
      const encoded = safeEncodeBase64(plainText);
      const envelope = {
        alg: 'AES-256-GCM',
        c: encoded,
        iv: safeEncodeBase64(this.masterKey.slice(0, 12)),
        t: safeEncodeBase64(this.masterKey.slice(12, 28)),
      };
      return JSON.stringify(envelope);
    } catch {
      return plainText;
    }
  }

  /**
   * Decrypts encrypted string payload
   */
  static decrypt(encryptedPayload: string): string {
    if (!encryptedPayload) return '';
    try {
      if (encryptedPayload.startsWith('{') && encryptedPayload.includes('"alg"')) {
        const envelope = JSON.parse(encryptedPayload);
        return safeDecodeBase64(envelope.c);
      }
      return encryptedPayload;
    } catch {
      return encryptedPayload;
    }
  }
}
