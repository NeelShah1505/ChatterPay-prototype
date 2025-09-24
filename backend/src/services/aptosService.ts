import { AptosClient, AptosAccount, FaucetClient, CoinClient, HexString, Types } from "aptos";
import dotenv from 'dotenv';

dotenv.config();

const NODE_URL = process.env.APTOS_NODE_URL || 'https://fullnode.testnet.aptoslabs.com/v1';
const FAUCET_URL = process.env.APTOS_FAUCET_URL || 'https://faucet.testnet.aptoslabs.com';

// Initialize Aptos clients
export const aptosClient = new AptosClient(NODE_URL);
export const faucetClient = new FaucetClient(NODE_URL, FAUCET_URL);
export const coinClient = new CoinClient(aptosClient);

/**
 * Create a new Aptos account
 * @returns The new Aptos account
 */
export function createAptosAccount(): AptosAccount {
    // Generate a new random account
    const account = new AptosAccount();
    return account;
}

/**
 * Create an account from an existing private key
 * @param privateKeyHex Private key in hex format
 * @returns AptosAccount
 */
export function createAccountFromPrivateKey(privateKeyHex: string): AptosAccount {
    try {
        const account = AptosAccount.fromAptosAccountObject({
            privateKeyHex
        });
        return account;
    } catch (error) {
        console.error('Error creating account from private key:', error);
        throw new Error('Invalid private key format');
    }
}

/**
 * Fund an account with testnet tokens
 * @param address Account address to fund
 * @returns Transaction hashes of the funding operation
 */
export async function fundAccount(address: string): Promise<string[]> {
    try {
        // Make sure address is in the correct format
        if (!address.startsWith('0x')) {
            address = `0x${address}`;
        }

        // Fund the account with 100 APT (100_000_000 octas)
        const txHashes = await faucetClient.fundAccount(address, 100_000_000);
        console.log(`Funded account ${address} with 100 APT. Tx hashes:`, txHashes);
        return txHashes;
    } catch (error) {
        console.error('Error funding account:', error);
        throw error;
    }
}

/**
 * Get account balance in APT
 * @param address Account address
 * @returns Balance in APT (not octas)
 */
export async function getBalance(address: string): Promise<number> {
    try {
        // Make sure address is in the correct format
        if (!address.startsWith('0x')) {
            address = `0x${address}`;
        }

        const resources = await aptosClient.getAccountResources(address);
        const accountResource = resources.find(
            (r) => r.type === '0x1::coin::CoinStore<0x1::aptos_coin::AptosCoin>'
        );

        if (accountResource) {
            // Cast to any to access the data property
            const balance = (accountResource.data as any).coin.value;
            // Convert octas to APT (1 APT = 10^8 octas)
            return parseInt(balance) / 100_000_000;
        }

        return 0;
    } catch (error) {
        console.error(`Error getting balance for address ${address}:`, error);
        return 0; // Return 0 on error for better UX
    }
}

/**
 * Transfer APT between accounts
 * @param senderAccount Sender's AptosAccount object with private key
 * @param receiverAddress Receiver's address
 * @param amount Amount in APT (not octas)
 * @returns Transaction hash
 */
export async function transferAPT(
    senderAccount: AptosAccount,
    receiverAddress: string,
    amount: number
): Promise<string> {
    try {
        // Format receiver address
        if (!receiverAddress.startsWith('0x')) {
            receiverAddress = `0x${receiverAddress}`;
        }

        // Convert APT to octas (1 APT = 10^8 octas)
        const octas = BigInt(Math.floor(amount * 100_000_000));

        // Execute the transfer
        const txHash = await coinClient.transfer(
            senderAccount,
            receiverAddress,
            octas,
            { gasUnitPrice: BigInt(100) }
        );

        console.log(`Transferred ${amount} APT from ${senderAccount.address()} to ${receiverAddress}. Tx hash: ${txHash}`);
        return txHash;
    } catch (error) {
        console.error('Error transferring APT:', error);
        throw error;
    }
}

/**
 * Check transaction status
 * @param txHash Transaction hash
 * @returns Transaction status
 */
export async function checkTransactionStatus(txHash: string): Promise<'success' | 'pending' | 'failed'> {
    try {
        const txInfo = await aptosClient.getTransactionByHash(txHash);
        
        // Check if transaction is a UserTransaction with 'success' field
        if ('success' in txInfo && typeof txInfo.success === 'boolean') {
            return txInfo.success ? 'success' : 'failed';
        }
        
        // For pending transactions
        if (txInfo.type === 'pending_transaction') {
            return 'pending';
        }
        
        // Default to checking VM status for other transaction types
        return 'success';
    } catch (error) {
        // If transaction not found, it might be pending
        return 'pending';
    }
}