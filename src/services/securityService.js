/**
 * Security Service
 * Implements PBKDF2 hashing with Web Crypto API and secure random recovery key generation.
 * Offline-first, secure, and complies with industry standards.
 */

const PBKDF2_ITERATIONS = 100000;
const HASH_ALGO = 'SHA-256';

// Helper: Convert ArrayBuffer to Hex string
function bufferToHex(buffer) {
  const byteArray = new Uint8Array(buffer);
  const hexCodes = [...byteArray].map(value => {
    const hexCode = value.toString(16);
    return hexCode.padStart(2, '0');
  });
  return hexCodes.join('');
}

// Helper: Convert Hex string to Uint8Array
function hexToBuffer(hex) {
  const bytes = new Uint8Array(Math.ceil(hex.length / 2));
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(hex.substr(i * 2, 2), 16);
  }
  return bytes;
}

export const securityService = {
  /**
   * Generates a cryptographically secure random salt in hex
   */
  generateSalt(length = 16) {
    const array = new Uint8Array(length);
    crypto.getRandomValues(array);
    return bufferToHex(array);
  },

  /**
   * Hashes text using PBKDF2 with SHA-256 and the provided/generated salt
   */
  async hashWithSalt(text, saltHex = null) {
    if (!saltHex) {
      saltHex = this.generateSalt(16);
    }
    const saltBuffer = hexToBuffer(saltHex);

    const enc = new TextEncoder();
    const keyMaterial = await crypto.subtle.importKey(
      'raw',
      enc.encode(text),
      { name: 'PBKDF2' },
      false,
      ['deriveBits', 'deriveKey']
    );

    const derivedBits = await crypto.subtle.deriveBits(
      {
        name: 'PBKDF2',
        salt: saltBuffer,
        iterations: PBKDF2_ITERATIONS,
        hash: HASH_ALGO,
      },
      keyMaterial,
      256 // 256 bits = 32 bytes
    );

    const hashHex = bufferToHex(derivedBits);
    return {
      hash: hashHex,
      salt: saltHex,
    };
  },

  /**
   * Verifies if rawText matches the stored hash given the salt
   */
  async verifyHash(rawText, storedHash, storedSalt) {
    if (!rawText || !storedHash || !storedSalt) return false;
    const { hash } = await this.hashWithSalt(rawText, storedSalt);
    // Constant-time check comparison
    if (hash.length !== storedHash.length) return false;
    let mismatch = 0;
    for (let i = 0; i < hash.length; i++) {
      mismatch |= hash.charCodeAt(i) ^ storedHash.charCodeAt(i);
    }
    return mismatch === 0;
  },

  /**
   * Generates a unique 16-character Recovery Key (e.g., A7K9-W3X2-M8P4-Q1Z9)
   * Uses uppercase letters and numbers excluding ambiguous characters (0, O, 1, I).
   */
  generateRecoveryKey() {
    const charset = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
    const randomBytes = new Uint8Array(16);
    crypto.getRandomValues(randomBytes);

    let key = '';
    for (let i = 0; i < 16; i++) {
      key += charset[randomBytes[i] % charset.length];
      if ((i + 1) % 4 === 0 && i !== 15) {
        key += '-';
      }
    }
    return key;
  },

  /**
   * Evaluates password strength:
   * Returns: { score: 0-4, label: string, checks: { minLength, hasNumber, hasUpper, hasSpecial } }
   */
  evaluatePassword(password) {
    const checks = {
      minLength: password.length >= 8,
      hasNumber: /\d/.test(password),
      hasUpper: /[A-Z]/.test(password),
      hasSpecial: /[^A-Za-z0-9]/.test(password),
    };

    let score = 0;
    if (password.length > 0) score += 1;
    if (checks.minLength) score += 1;
    if (checks.hasNumber && checks.hasUpper) score += 1;
    if (checks.hasSpecial && checks.minLength) score += 1;

    let label = 'Very Weak';
    if (score === 2) label = 'Moderate';
    else if (score === 3) label = 'Strong';
    else if (score === 4) label = 'Very Strong';

    return {
      score,
      label,
      checks,
    };
  },
};
