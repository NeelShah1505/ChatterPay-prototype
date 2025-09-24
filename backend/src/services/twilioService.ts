import { MessagingResponse } from 'twilio';
import twilio from 'twilio';
import { config } from '../config';

const twilioClient = twilio(config.TWILIO_ACCOUNT_SID, config.TWILIO_AUTH_TOKEN);

export const sendMessage = async (to: string, body: string) => {
    try {
        const message = await twilioClient.messages.create({
            body,
            from: config.TWILIO_PHONE_NUMBER,
            to,
        });
        return message;
    } catch (error) {
        console.error('Error sending message:', error);
        throw error;
    }
};

export const handleIncomingMessage = (req: any, res: any) => {
    const twiml = new MessagingResponse();
    const incomingMessage = req.body.Body.trim();

    // Here you can add logic to handle different commands
    twiml.message(`You said: ${incomingMessage}`);

    res.writeHead(200, { 'Content-Type': 'text/xml' });
    res.end(twiml.toString());
};