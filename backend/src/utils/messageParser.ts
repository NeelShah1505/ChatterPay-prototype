/**
 * Parse incoming WhatsApp message to identify commands
 * @param message The incoming message text
 * @returns Parsed command details
 */
export function parseMessage(message: string): {
    command: string;
    amount?: number;
    recipient?: string;
} {
    const text = message.trim().toLowerCase();

    // Check for "create wallet" command
    if (text === 'create wallet' || text === 'createwallet') {
        return { command: 'create_wallet' };
    }

    // Check for "balance" command
    if (text === 'balance' || text === 'bal') {
        return { command: 'balance' };
    }

    // Check for "history" command
    if (text === 'history' || text === 'transactions' || text === 'tx') {
        return { command: 'history' };
    }

    // Check for "help" command
    if (text === 'help' || text === '?') {
        return { command: 'help' };
    }

    // Check for "send" command: "send 5 apt to +1234567890" or "send 5 apt to 0x123..."
    const sendRegex = /^send\s+(\d+(?:\.\d+)?)\s*(?:apt)?\s+to\s+(.+)$/i;
    const sendMatch = text.match(sendRegex);

    if (sendMatch) {
        const amount = parseFloat(sendMatch[1]);
        const recipient = sendMatch[2].trim();
        return { command: 'send', amount, recipient };
    }

    // If no command matched
    return { command: 'unknown' };
}