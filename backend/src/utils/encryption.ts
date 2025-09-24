import * as crypto from 'crypto-js';
import dotenv from 'dotenv';

dotenv.config();

// Make sure to set a strong SECRET_KEY in your .env file
const SECRET_KEY = process.env.SECRET_KEY || 'default-encryption-key-change-this';

if (process.env.NODE_ENV !== 'test' && SECRET_KEY === 'default-encryption-key-change-this') {
  console.warn('WARNING: Using default encryption key. Set SECRET_KEY in your .env file for security!');
}

/**
 * Encrypt sensitive data
 * @param text Text to encrypt
 * @returns Encrypted text
 */
export function encrypt(text: string): string {
  try {
    if (!text) return '';
    return crypto.AES.encrypt(text, SECRET_KEY).toString();
  } catch (error) {
    console.error('Encryption error:', error);
    throw new Error('Failed to encrypt data');
  }
}

/**
 * Decrypt sensitive data
 * @param encryptedText Encrypted text
 * @returns Decrypted text
 */
export function decrypt(encryptedText: string): string {
  try {
    if (!encryptedText) return '';
    const bytes = crypto.AES.decrypt(encryptedText, SECRET_KEY);
    return bytes.toString(crypto.enc.Utf8);
  } catch (error) {
    console.error('Decryption error:', error);
    throw new Error('Failed to decrypt data');
  }
}
