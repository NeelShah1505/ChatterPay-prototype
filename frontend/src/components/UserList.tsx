import React from 'react';

interface User {
    phone: string;
    aptos_address: string;
    created_at?: string;
}

interface UserListProps {
    users: User[];
}

const UserList: React.FC<UserListProps> = ({ users }) => {
    if (!users || users.length === 0) {
        return <div><h2>User List</h2><em>No users yet</em></div>;
    }

    return (
        <div>
            <h2>User List</h2>
            <ul style={{ paddingLeft: 16 }}>
                {users.map((user) => (
                    <li key={user.phone} style={{ marginBottom: 8 }}>
                        <div style={{ fontWeight: 600 }}>{user.phone}</div>
                        <div style={{ fontSize: 13, color: '#444' }}>{user.aptos_address}</div>
                        {user.created_at && <div style={{ fontSize: 12, color: '#888' }}>Created: {new Date(user.created_at).toLocaleString()}</div>}
                    </li>
                ))}
            </ul>
        </div>
    );
};

export default UserList;