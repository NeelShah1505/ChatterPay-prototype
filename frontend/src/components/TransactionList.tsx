import React, { useEffect, useState } from 'react';

interface Tx {
    tx_hash?: string;
    from_phone?: string | null;
    to_phone?: string | null;
    amount: number;
    status?: string;
    timestamp?: string;
}

interface Props {
    transactions: Tx[];
}

const TransactionList: React.FC<Props> = ({ transactions }) => {
    if (!transactions || transactions.length === 0) {
        return <div><h2>Transaction History</h2><em>No transactions yet</em></div>;
    }

    return (
        <div>
            <h2>Transaction History</h2>
            <ul style={{ paddingLeft: 16 }}>
                {transactions.map((tx) => (
                    <li key={tx.tx_hash || `${tx.timestamp}-${Math.random()}`} style={{ marginBottom: 10 }}>
                        <div style={{ fontWeight: 600 }}>{(tx.status || 'unknown').toUpperCase()} — {tx.amount} APT</div>
                        <div style={{ fontSize: 13, color: '#444' }}>{tx.from_phone || '—'} → {tx.to_phone || '—'}</div>
                        {tx.tx_hash && <div style={{ fontSize: 12, color: '#666' }}>tx: {tx.tx_hash}</div>}
                        {tx.timestamp && <div style={{ fontSize: 12, color: '#888' }}>{new Date(tx.timestamp).toLocaleString()}</div>}
                    </li>
                ))}
            </ul>
        </div>
    );
};

export default TransactionList;