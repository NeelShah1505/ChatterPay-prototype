import { Request, Response } from 'express';
import MessagingResponse = require("twilio/lib/twiml/MessagingResponse");
import { getAccountByPhone } from '../services/walletService';
import { coinClient } from '../services/aptosService';
import { db } from '../config/database';
import { twiml } from 'twilio';

export async function handleWebhook(req: Request, res: Response) {
    console.log('DEBUG webhook received', { path: req.path, headers: req.headers });
    // quick safety: ensure we always respond within N ms during debugging
    const timedOut = setTimeout(() => {
        try { res.status(504).type('text/plain').send('Webhook handler timed out (debug)'); } catch { }
    }, 15000); // 15s

    try {
        const body = req.body.Body || '';
        const from = req.body.From || ''; // e.g. "whatsapp:+14155550000"
        const twiml = new MessagingResponse();

        const normalized = body.trim().toLowerCase();

        if (normalized.startsWith('send ')) {
            // parse "send <amount> apt to <recipient>"
            const m = body.match(/send\s+([0-9]*(?:\.[0-9]+)?)\s*apt\s+to\s+(.+)/i);
            if (!m) {
                twiml.message("❌ Couldn't parse send command. Use: send <amount> apt to <+phone|0xaddress>");
                return res.type('text/xml').send(twiml.toString());
            }
            const amount = Number(m[1]);
            const recipientRaw = m[2].trim();

            // find recipient address (phone -> user row) or use 0x address directly
            let recipientAddress = recipientRaw;
            if (/^\+/.test(recipientRaw)) {
                // phone given, lookup
                const row = await new Promise<any>((resolve, reject) => {
                    db.get('SELECT aptos_address FROM users WHERE phone = ?', [recipientRaw.startsWith('whatsapp:') ? recipientRaw : `whatsapp:${recipientRaw}`], (err: any, r: any) => {
                        if (err) return reject(err);
                        resolve(r);
                    });
                });
                if (!row || !row.aptos_address) {
                    twiml.message('❌ Recipient phone not found. Ask them to "create wallet" first.');
                    return res.type('text/xml').send(twiml.toString());
                }
                recipientAddress = row.aptos_address;
            }

            // get sender account
            const senderPhone = from.startsWith('whatsapp:') ? from : `whatsapp:${from}`;
            let sender;
            try {
                const got = await getAccountByPhone(senderPhone);
                if (!got) {
                    twiml.message('❌ Sender wallet not found. Send "create wallet" first.');
                    return res.type('text/xml').send(twiml.toString());
                }
                sender = got.account;
            } catch (e) {
                console.error('getAccountByPhone error', e);
                twiml.message('❌ Failed to load your wallet (decrypt/import error).');
                return res.type('text/xml').send(twiml.toString());
            }

            try {
                // convert APT -> octas (1 APT = 1e8)
                const octas = Math.round(amount * 1e8);
                const tx = await coinClient.transfer(sender, recipientAddress, octas);
                // normalize tx hash from different return shapes
                const txAny: any = tx as any;
                const txHash =
                    txAny.hash ||
                    txAny.name ||
                    txAny.hash_hex ||
                    txAny.transactionHash ||
                    txAny.transaction_hash ||
                    (typeof txAny === 'string' ? txAny : '') ||
                    '';

                // record transaction in DB (best-effort)
                db.run(
                    'INSERT INTO transactions (from_phone, to_phone, amount, tx_hash, status) VALUES (?, ?, ?, ?, ?)',
                    [senderPhone, recipientRaw, amount, txHash, txHash ? 'pending' : 'pending'],
                    () => { }
                );

                twiml.message(`✅ Sent ${amount} APT\ntx: ${txHash || 'pending'}`);
                return res.type('text/xml').send(twiml.toString());
            } catch (err: any) {
                console.error('send error', err);
                db.run('INSERT INTO transactions (from_phone, to_phone, amount, tx_hash, status) VALUES (?, ?, ?, ?, ?)', [senderPhone, recipientRaw, amount, '', 'failed'], () => { });
                twiml.message(`❌ Failed to send APT: ${err?.message || 'unknown error'}`);
                return res.type('text/xml').send(twiml.toString());
            }
        }

        // ...other command handlers...

    } catch (err) {
        console.error('webhook error', err);
        const errorTwiml = new MessagingResponse();
        errorTwiml.message('❌ Internal error');
        return res.type('text/xml').send(errorTwiml.toString());
    }
}