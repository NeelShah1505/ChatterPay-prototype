import express from 'express';
import { handleWebhook } from '../controllers/webhookController';

const router = express.Router();

// WhatsApp webhook endpoint
router.post('/webhook', handleWebhook);

export default router;
