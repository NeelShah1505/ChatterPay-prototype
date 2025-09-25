import { AptosAccount } from 'aptos';
import { db } from '../config/database';
import { encrypt, decrypt } from '../utils/encryption';
import { createAptosAccount, fundAccount, getBalance as getAptosBalance, createAccountFromPrivateKey } from './aptosService';

/**
 * Create a new wallet for a phone number
 * @param phone The phone number to create wallet for
 * @returns The wallet details
 */
export async function createWallet(phone: string): Promise<{ address: string }> {
    return new Promise((resolve, reject) => {
        // Check if wallet already exists
        db.get('SELECT * FROM users WHERE phone = ?', [phone], async (err, row: { aptos_address: string } | undefined) => {
            if (err) {
                return reject(err);
            }

            if (row) {
                return resolve({ address: row.aptos_address });
            }

            try {
                // Create new Aptos account
                const account = createAptosAccount();
                const address = account.address().hex(); // Use hex() for consistent format

                // Get private key - fixed implementation
                const privateKeyHex = account.toPrivateKeyObject().privateKeyHex;

                // Encrypt private key before storing
                const encryptedPrivateKey = encrypt(privateKeyHex);

                // Store in database
                db.run(
                    'INSERT INTO users (phone, aptos_address, private_key) VALUES (?, ?, ?)',
                    [phone, address, encryptedPrivateKey],
                    async function (err) {
                        if (err) {
                            return reject(err);
                        }

                        try {
                            // Fund the account from faucet - pass address string
                            await fundAccount(address);
                            resolve({ address });
                        } catch (fundError) {
                            console.error('Error funding account:', fundError);
                            // Still resolve as the wallet was created
                            resolve({ address });
                        }
                    }
                );
            } catch (error) {
                console.error('Error creating wallet:', error);
                reject(error);
            }
        });
    });
}

/**
 * Get wallet address for a phone number
 * @param phone The phone number
 * @returns The wallet address or null if not found
 */
export async function getWalletByPhone(phone: string): Promise<string | null> {
    return new Promise((resolve, reject) => {
        db.get('SELECT aptos_address FROM users WHERE phone = ?', [phone], (err, row: { aptos_address: string } | undefined) => {
            if (err) {
                return reject(err);
            }
            resolve(row ? row.aptos_address : null);
        });
    });
}

/**
 * Return an AptosAccount for a given phone (decrypts stored private_key and normalizes)
 */
export async function getAccountByPhone(phone: string): Promise<{ account: AptosAccount; address: string } | null> {
    return new Promise((resolve, reject) => {
        db.get('SELECT phone, aptos_address, private_key FROM users WHERE phone = ?', [phone], (err: any, row: any) => {
            if (err) return reject(err);
            if (!row) return resolve(null);

            let decrypted: string;
            try {
                decrypted = decrypt(row.private_key);
            } catch (e) {
                return reject(new Error('decrypt_failed'));
            }

            try {
                const account = createAccountFromPrivateKey(decrypted);
                return resolve({ account, address: row.aptos_address });
            } catch (e) {
                return reject(e);
            }
        });
    });
}

/**
 * Get balance for a phone number
 * @param phone The phone number
 * @returns The balance in APT
 */
export async function getBalance(phone: string): Promise<number> {
    const address = await getWalletByPhone(phone);
    if (!address) {
        return 0;
    }
    return getAptosBalance(address);
}

export default {
    createWallet,
    getWalletByPhone,
    getAccountByPhone,
    getBalance,
};