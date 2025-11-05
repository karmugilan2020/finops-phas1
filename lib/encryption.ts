/**
 * Encryption Utilities
 * For encrypting cloud credentials and sensitive data
 */

import crypto from 'crypto';

const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY || 'cloudoptima-encryption-key-32bytes-change-this-in-production';
const ALGORITHM = 'aes-256-cbc';
const IV_LENGTH = 16;

export class EncryptionService {
  /**
   * Encrypt text using AES-256-CBC
   */
  static encrypt(text: string): string {
    try {
      const iv = crypto.randomBytes(IV_LENGTH);
      const cipher = crypto.createCipheriv(
        ALGORITHM,
        Buffer.from(ENCRYPTION_KEY.slice(0, 32)),
        iv
      );

      let encrypted = cipher.update(text, 'utf8', 'hex');
      encrypted += cipher.final('hex');

      return iv.toString('hex') + ':' + encrypted;
    } catch (error) {
      console.error('Encryption error:', error);
      throw new Error('Failed to encrypt data');
    }
  }

  /**
   * Decrypt text using AES-256-CBC
   */
  static decrypt(encryptedText: string): string {
    try {
      // Handle the case where encryptedText might not be a string
      if (typeof encryptedText !== 'string') {
        console.error('Decryption error: encryptedText is not a string, type:', typeof encryptedText);
        throw new Error('Failed to decrypt data: invalid input type');
      }

      const parts = encryptedText.split(':');
      if (parts.length < 2) {
        throw new Error('Invalid encrypted text format');
      }

      const iv = Buffer.from(parts.shift()!, 'hex');
      const encrypted = parts.join(':');

      const decipher = crypto.createDecipheriv(
        ALGORITHM,
        Buffer.from(ENCRYPTION_KEY.slice(0, 32)),
        iv
      );

      let decrypted = decipher.update(encrypted, 'hex', 'utf8');
      decrypted += decipher.final('utf8');

      return decrypted;
    } catch (error) {
      console.error('Decryption error:', error);
      throw new Error('Failed to decrypt data');
    }
  }

  /**
   * Encrypt cloud credentials object
   */
  static encryptCredentials(credentials: any): string {
    return this.encrypt(JSON.stringify(credentials));
  }

  /**
   * Decrypt cloud credentials object
   * Handles both encrypted strings and plain JSON objects (for backwards compatibility)
   */
  static decryptCredentials(encryptedCredentials: string | any): any {
    // If it's already an object (not encrypted), return as-is
    if (typeof encryptedCredentials === 'object' && encryptedCredentials !== null) {
      console.log('⚠️  Credentials are stored as plain JSON (not encrypted). This is a security risk.');
      return encryptedCredentials;
    }

    // If it's a string, try to decrypt
    if (typeof encryptedCredentials === 'string') {
      try {
        const decrypted = this.decrypt(encryptedCredentials);
        return JSON.parse(decrypted);
      } catch (error) {
        // If decryption fails, try parsing as JSON (legacy format)
        console.warn('⚠️  Failed to decrypt, attempting to parse as plain JSON');
        try {
          return JSON.parse(encryptedCredentials);
        } catch (parseError) {
          throw new Error('Failed to decrypt or parse credentials');
        }
      }
    }

    throw new Error('Invalid credentials format');
  }
}

export default EncryptionService;
