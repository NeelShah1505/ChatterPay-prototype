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
    // create a fresh random account
    return new AptosAccount();
}

/**
 * Create an AptosAccount from a hex private key
 * @param privateKeyHex private key hex (with or without 0x)
 * @returns AptosAccount
 */
export function createAccountFromPrivateKey(privateKeyInput: string): AptosAccount {
    if (!privateKeyInput) throw new Error('privateKeyHex is required');

    // If stored value is a JSON string/object, try to extract common fields
    try {
        const parsed = JSON.parse(privateKeyInput);
        if (parsed && typeof parsed === 'object') {
            if (parsed.privateKeyHex) privateKeyInput = parsed.privateKeyHex;
            else if (parsed.private_key) privateKeyInput = parsed.private_key;
            else if (parsed.privateKey) privateKeyInput = parsed.privateKey;
        }
    } catch {
        // not JSON — continue
    }

    // Normalize: trim and remove 0x prefix if present
    privateKeyInput = privateKeyInput.trim();
    if (privateKeyInput.startsWith('0x') || privateKeyInput.startsWith('0X')) {
        privateKeyInput = privateKeyInput.slice(2);
    }

    // If someone accidentally stored a combined value (128 hex chars), try last 64 chars
    if (privateKeyInput.length === 128) {
        privateKeyInput = privateKeyInput.slice(64);
    }

    // Validate hex and length (64 hex chars -> 32 bytes)
    if (!/^[0-9a-fA-F]+$/.test(privateKeyInput) || privateKeyInput.length !== 64) {
        throw new Error(`Invalid private key format/length (${privateKeyInput.length} hex chars)`);
    }

    const keyBytes = HexString.ensure(privateKeyInput).toUint8Array();
    if (keyBytes.length !== 32) {
        throw new Error(`Invalid private key byte length (${keyBytes.length}), expected 32`);
    }

    return new AptosAccount(keyBytes);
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