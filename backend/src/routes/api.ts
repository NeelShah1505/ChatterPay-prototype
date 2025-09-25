import express from 'express';
import { db } from '../config/database';
import * as walletService from '../services/walletService';
import * as transactionService from '../services/transactionService';

const router = express.Router();

// GET /api/users - list users
router.get('/users', (req, res) => {
    db.all('SELECT phone, aptos_address, created_at FROM users ORDER BY created_at DESC', [], (err, rows) => {
        if (err) return res.status(500).json({ error: 'DB error', details: err?.message });
        res.json(rows || []);
    });
});

// POST /api/users - create wallet for phone
// body: { phone: "+123..." }
router.post('/users', async (req, res) => {
    const { phone } = req.body;
    if (!phone) return res.status(400).json({ error: 'phone is required' });
    try {
        const normalized = phone.startsWith('whatsapp:') ? phone : `whatsapp:${phone}`;
        const result = await walletService.createWallet(normalized);
        return res.json({ success: true, address: result.address });
    } catch (err: any) {
        console.error('create wallet error', err);
        return res.status(500).json({ success: false, error: err?.message || 'failed' });
    }
});

// POST /api/users/:phone/balance - get balance for phone
// body optional
router.post('/users/:phone/balance', async (req, res) => {
    const raw = req.params.phone;
    if (!raw) return res.status(400).json({ error: 'phone required' });
    try {
        const phone = raw.startsWith('whatsapp:') ? raw : `whatsapp:${raw}`;
        const balance = await walletService.getBalance(phone);
        return res.json({ success: true, phone, balance });
    } catch (err: any) {
        console.error('get balance error', err);
        return res.status(500).json({ success: false, error: err?.message || 'failed' });
    }
});

// POST /api/send - send APT programmatically
// body: { from: "whatsapp:+123..." or "+123...", to: "whatsapp:+123...|+123...|0x...", amount: 1.23 }
router.post('/send', async (req, res) => {
    const { from, to, amount } = req.body;
    if (!from || !to || typeof amount !== 'number') return res.status(400).json({ error: 'from, to and numeric amount are required' });

    const fromPhone = from.startsWith('whatsapp:') ? from : `whatsapp:${from}`;
    let toPhoneOrAddr = to;
    // if recipient is provided without 0x and looks like a phone, normalize to whatsapp:...
    if (/^\+/.test(to) && !to.startsWith('whatsapp:')) {
        toPhoneOrAddr = `whatsapp:${to}`;
    }

    try {
        const result = await transactionService.sendTransaction(fromPhone, toPhoneOrAddr, amount);
        if (result.success) return res.json({ success: true, txHash: result.txHash, message: result.message });
        return res.status(400).json({ success: false, message: result.message });
    } catch (err: any) {
        console.error('send api error', err);
        return res.status(500).json({ success: false, error: err?.message || 'failed' });
    }
});

// GET /api/transactions - list recent transactions
router.get('/transactions', (req, res) => {
    db.all('SELECT id, from_phone, to_phone, amount, tx_hash, status, timestamp FROM transactions ORDER BY timestamp DESC LIMIT 100', [], (err, rows) => {
        if (err) return res.status(500).json({ error: 'DB error', details: err?.message });
        res.json(rows || []);
    });
});

export default router;