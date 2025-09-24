import React, { useEffect, useState } from 'react';

const TransactionList = () => {
    const [transactions, setTransactions] = useState([]);

    useEffect(() => {
        const fetchTransactions = async () => {
            try {
                const response = await fetch('/api/transactions');
                const data = await response.json();
                setTransactions(data);
            } catch (error) {
                console.error('Error fetching transactions:', error);
            }
        };

        fetchTransactions();
    }, []);

    return (
        <div>
            <h2>Transaction History</h2>
            <ul>
                {transactions.map((transaction) => (
                    <li key={transaction.tx_hash}>
                        {transaction.amount} APT sent from {transaction.from} to {transaction.to} on {new Date(transaction.timestamp).toLocaleString()} - Status: {transaction.status}
                    </li>
                ))}
            </ul>
        </div>
    );
};

export default TransactionList;