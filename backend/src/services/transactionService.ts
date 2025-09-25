import { db } from '../config/database';
import { getAccountByPhone, getWalletByPhone } from './walletService';
import { transferAPT } from './aptosService';

/**
 * Send APT from one user to another
 * @param fromPhone Sender's phone number
 * @param toPhone Recipient's phone number
 * @param amount Amount to send in APT
 * @returns Transaction information
 */
export async function sendTransaction(
    fromPhone: string,
    toPhone: string,
    amount: number
): Promise<{ success: boolean; txHash?: string; message: string }> {
    try {
        // Get sender's account
        const senderAccount = await getAccountByPhone(fromPhone);
        if (!senderAccount) {
            return {
                success: false,
                message: 'Sender wallet not found. Send "create wallet" to create one.'
            };
        }

        // Get or create recipient's wallet
        const receiverAddress = await getWalletByPhone(toPhone);
        if (!receiverAddress) {
            return {
                success: false,
                message: 'Recipient wallet not found. They need to send "create wallet" to create one.'
            };
        }

        // Execute the transfer
        const txHash = await transferAPT(senderAccount.account, receiverAddress, amount);

        // Record transaction in database
        await recordTransaction(fromPhone, toPhone, amount, txHash, 'completed');

        return {
            success: true,
            txHash,
            message: `✅ Sent ${amount} APT to ${toPhone}.\nTx: ${txHash}`
        };
    } catch (error) {
        console.error('Error sending transaction:', error);

        // Record failed transaction
        if (fromPhone && toPhone && amount) {
            await recordTransaction(fromPhone, toPhone, amount, '', 'failed');
        }

        return {
            success: false,
            message: `Failed to send APT: ${
                typeof error === 'object' && error !== null && 'message' in error
                    ? (error as any).message
                    : 'Unknown error'
            }`
        };
    }
}

/**
 * Record a transaction in the database
 * @param fromPhone Sender's phone number
 * @param toPhone Recipient's phone number
 * @param amount Amount in APT
 * @param txHash Transaction hash
 * @param status Transaction status
 * @returns Promise<void>
 */
export async function recordTransaction(
    fromPhone: string,
    toPhone: string,
    amount: number,
    txHash: string,
    status: string
): Promise<void> {
    return new Promise((resolve, reject) => {
        db.run(
            'INSERT INTO transactions (from_phone, to_phone, amount, tx_hash, status) VALUES (?, ?, ?, ?, ?)',
            [fromPhone, toPhone, amount, txHash, status],
            (err) => {
                if (err) {
                    console.error('Error recording transaction:', err);
                    reject(err);
                } else {
                    resolve();
                }
            }
        );
    });
}

/**
 * Get transaction history for a phone number
 * @param phone Phone number
 * @param limit Number of transactions to return
 * @returns Array of transactions
 */
export async function getTransactionHistory(
    phone: string,
    limit: number = 5
): Promise<any[]> {
    return new Promise((resolve, reject) => {
        db.all(
            `SELECT * FROM transactions 
       WHERE from_phone = ? OR to_phone = ?
       ORDER BY timestamp DESC
       LIMIT ?`,
            [phone, phone, limit],
            (err, rows) => {
                if (err) {
                    console.error('Error fetching transaction history:', err);
                    reject(err);
                } else {
                    // Format transactions for display
                    const formattedTxs = rows.map((tx: any) => {
                        const isSender = tx.from_phone === phone;
                        return {
                            ...tx,
                            direction: isSender ? 'sent' : 'received',
                            counterparty: isSender ? tx.to_phone : tx.from_phone
                        };
                    });
                    resolve(formattedTxs);
                }
            }
        );
    });
}