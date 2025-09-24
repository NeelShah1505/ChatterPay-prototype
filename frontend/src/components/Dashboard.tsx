import React, { useEffect, useState } from 'react';

const Dashboard: React.FC = () => {
    const [users, setUsers] = useState([]);
    const [transactions, setTransactions] = useState([]);

    useEffect(() => {
        const fetchUsers = async () => {
            const response = await fetch('/api/users');
            const data = await response.json();
            setUsers(data);
        };

        const fetchTransactions = async () => {
            const response = await fetch('/api/transactions');
            const data = await response.json();
            setTransactions(data);
        };

        fetchUsers();
        fetchTransactions();
    }, []);

    return (
        <div>
            <h1>Dashboard</h1>
            <h2>Users</h2>
            <ul>
                {users.map(user => (
                    <li key={user.phone}>
                        {user.phone} - {user.aptos_address}
                    </li>
                ))}
            </ul>
            <h2>Transactions</h2>
            <ul>
                {transactions.map(tx => (
                    <li key={tx.tx_hash}>
                        {tx.from} sent {tx.amount} APT to {tx.to} - Status: {tx.status}
                    </li>
                ))}
            </ul>
        </div>
    );
};

export default Dashboard;