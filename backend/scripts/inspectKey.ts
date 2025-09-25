import { db } from '../src/config/database';
import { decrypt } from '../src/utils/encryption';

const phone = process.argv[2];
if (!phone) {
    console.error('Usage: npx ts-node scripts/inspectKey.ts "<phone>"');
    process.exit(1);
}

db.get('SELECT phone, aptos_address, private_key FROM users WHERE phone = ?', [phone], (err: any, row: any) => {
    if (err) {
        console.error('DB error:', err);
        process.exit(2);
    }
    if (!row) {
        console.error('No user found for', phone);
        process.exit(3);
    }

    console.log('DB row:', { phone: row.phone, aptos_address: row.aptos_address });
    let decrypted: string;
    try {
        decrypted = decrypt(row.private_key);
    } catch (e) {
        console.error('Decrypt failed:', e);
        process.exit(4);
    }

    console.log('Decrypted value:', decrypted);
    console.log('Length (chars):', decrypted.length);
    console.log('Starts with 0x?', decrypted.startsWith('0x'));
    try {
        const maybeJson = JSON.parse(decrypted);
        console.log('Decrypted is JSON with keys:', Object.keys(maybeJson));
    } catch {
        console.log('Decrypted is not JSON');
    }
    process.exit(0);
});