import { db } from '../src/config/database';
import { decrypt } from '../src/utils/encryption';
import { createAccountFromPrivateKey } from '../src/services/aptosService';

const phone = process.argv[2];
if (!phone) {
    console.error('Usage: npx ts-node scripts/testImportKey.ts "<phone>"');
    process.exit(1);
}

db.get('SELECT phone, aptos_address, private_key FROM users WHERE phone = ?', [phone], (err: any, row: any) => {
    if (err) { console.error('DB error:', err); process.exit(2); }
    if (!row) { console.error('No user for', phone); process.exit(3); }

    console.log('DB row:', { phone: row.phone, aptos_address: row.aptos_address });
    let decrypted: string;
    try {
        decrypted = decrypt(row.private_key);
    } catch (e) {
        console.error('Decrypt failed:', e);
        process.exit(4);
    }

    console.log('Decrypted raw:', decrypted);
    const normalized = decrypted.trim().replace(/^0x/i, '');
    console.log('Normalized hex:', normalized);
    console.log('Hex length:', normalized.length);

    try {
        const acct = createAccountFromPrivateKey(decrypted);
        console.log('Created AptosAccount. Address:', acct.address().hex());
        process.exit(0);
    } catch (e: any) {
        console.error('Failed to create AptosAccount:', e?.message || e);
        console.error(e);
        process.exit(5);
    }
});