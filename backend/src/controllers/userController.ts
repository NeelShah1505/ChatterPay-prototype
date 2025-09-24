import { Request, Response } from 'express';
import { User } from '../models/User';
import { createWallet, getBalance } from '../services/aptosService';
import { encryptPrivateKey } from '../utils/encryption';

export class UserController {
    // Create a new wallet for the user
    public async createWallet(req: Request, res: Response): Promise<void> {
        const { phone } = req.body;

        try {
            const { aptosAddress, privateKey } = await createWallet(phone);
            const encryptedPrivateKey = encryptPrivateKey(privateKey);

            const newUser = new User({
                phone,
                aptos_address: aptosAddress,
                private_key: encryptedPrivateKey,
                created_at: new Date(),
            });

            await newUser.save();
            res.status(201).json({ message: 'Wallet created', aptosAddress });
        } catch (error) {
            res.status(500).json({ message: 'Error creating wallet', error });
        }
    }

    // Fetch the balance of the user
    public async getBalance(req: Request, res: Response): Promise<void> {
        const { phone } = req.params;

        try {
            const user = await User.findOne({ phone });
            if (!user) {
                res.status(404).json({ message: 'User not found' });
                return;
            }

            const balance = await getBalance(user.aptos_address);
            res.status(200).json({ balance });
        } catch (error) {
            res.status(500).json({ message: 'Error fetching balance', error });
        }
    }
}