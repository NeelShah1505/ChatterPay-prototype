import express from 'express';
import { handleWebhook } from '../controllers/webhookController';
import apiRouter from './api';

const router = express.Router();

// WhatsApp webhook endpoint
router.post('/webhook', handleWebhook);

// Mount API router
router.use('/api', apiRouter);

// Add root GET so browser / curl can hit '/'
router.get('/', (req, res) => {
    res.status(200).json({ status: 'ok', message: 'ChatterPay backend running' });
});

export default router;
