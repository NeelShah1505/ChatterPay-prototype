import { Request, Response } from 'express';
import MessagingResponse = require('twilio/lib/twiml/MessagingResponse');
import { parseMessage } from '../utils/messageParser';
import { createWallet, getBalance, getWalletByPhone } from '../services/walletService';
import { sendTransaction, getTransactionHistory } from '../services/transactionService';

export const handleWebhook = async (req: Request, res: Response): Promise<void> => {
    try {
        const twiml = new MessagingResponse();
        const incomingMessage = req.body.Body;
        const fromNumber = req.body.From;

        console.log(`Received message: "${incomingMessage}" from ${fromNumber}`);

        // Parse the message to determine the command
        const parsedMessage = parseMessage(incomingMessage);

        // Handle different commands
        switch (parsedMessage.command) {
            case 'create_wallet':
                await handleCreateWallet(fromNumber, twiml);
                break;

            case 'balance':
                await handleBalance(fromNumber, twiml);
                break;

            case 'send':
                if (parsedMessage.amount && parsedMessage.recipient) {
                    await handleSendTransaction(fromNumber, parsedMessage.recipient, parsedMessage.amount, twiml);
                } else {
                    twiml.message('⚠️ Invalid send format. Use: "send 5 apt to +1234567890"');
                }
                break;

            case 'history':
                await handleHistory(fromNumber, twiml);
                break;

            case 'help':
                handleHelp(twiml);
                break;

            case 'unknown':
            default:
                handleUnknown(twiml);
                break;
        }

        res.writeHead(200, { 'Content-Type': 'text/xml' });
        res.end(twiml.toString());
    } catch (error) {
        console.error('Error in webhook handler:', error);
        res.status(500).send('Internal Server Error');
    }
};

/**
 * Handle create wallet command
 */
async function handleCreateWallet(phone: string, twiml: any): Promise<void> {
    try {
        const { address } = await createWallet(phone);
        twiml.message(
            `✅ Wallet created!\n\n` +
            `Your Aptos address: ${address}\n\n` +
            `You've been funded with test APT. Send "balance" to check your balance.`
        );
    } catch (error) {
        console.error('Error creating wallet:', error);
        twiml.message('❌ Failed to create wallet. Please try again later.');
    }
}

/**
 * Handle balance command
 */
async function handleBalance(phone: string, twiml: any): Promise<void> {
    try {
        const balance = await getBalance(phone);
        twiml.message(
            `💰 Your balance: ${balance.toFixed(2)} APT\n\n` +
            `Address: ${await getWalletByPhone(phone)}`
        );
    } catch (error) {
        console.error('Error getting balance:', error);
        twiml.message('❌ Failed to get balance. Do you have a wallet? Send "create wallet" to create one.');
    }
}

/**
 * Handle send transaction command
 */
async function handleSendTransaction(fromPhone: string, recipient: string, amount: number, twiml: any): Promise<void> {
    try {
        // Determine if recipient is a phone number or address
        const isPhone = recipient.startsWith('+');
        const recipientPhone = isPhone ? recipient : '';

        const result = await sendTransaction(fromPhone, recipientPhone, amount);

        if (result.success) {
            twiml.message(
                `${result.message}\n\n` +
                `View on Explorer: https://explorer.aptoslabs.com/txn/${result.txHash}?network=testnet`
            );
        } else {
            twiml.message(`❌ ${result.message}`);
        }
    } catch (error) {
        console.error('Error sending transaction:', error);
        twiml.message('❌ Failed to send transaction. Please check your balance and try again.');
    }
}

/**
 * Handle transaction history command
 */
async function handleHistory(phone: string, twiml: any): Promise<void> {
    try {
        const transactions = await getTransactionHistory(phone);

        if (transactions.length === 0) {
            twiml.message('No transaction history found.');
            return;
        }

        let message = '📝 Transaction History:\n\n';

        transactions.forEach((tx, index) => {
            const direction = tx.direction === 'sent' ? '↗️ Sent' : '↘️ Received';
            const counterparty = tx.counterparty.substring(0, 10) + '...';
            message += `${index + 1}. ${direction} ${tx.amount} APT ${tx.direction === 'sent' ? 'to' : 'from'} ${counterparty}\n`;
        });

        twiml.message(message);
    } catch (error) {
        console.error('Error getting transaction history:', error);
        twiml.message('❌ Failed to get transaction history.');
    }
}

/**
 * Handle help command
 */
function handleHelp(twiml: any): void {
    twiml.message(
        '🤖 ChatterPay Commands:\n\n' +
        '• "create wallet" - Create new Aptos wallet\n' +
        '• "balance" - Check your balance\n' +
        '• "send 5 apt to +1234567890" - Send APT\n' +
        '• "history" - View transaction history\n' +
        '• "help" - Show this menu'
    );
}

/**
 * Handle unknown command
 */
function handleUnknown(twiml: any): void {
    twiml.message(
        '❓ Unknown command. Send "help" to see available commands.'
    );
}