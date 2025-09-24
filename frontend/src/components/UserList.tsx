import React from 'react';

interface User {
    phone: string;
    aptosAddress: string;
}

interface UserListProps {
    users: User[];
}

const UserList: React.FC<UserListProps> = ({ users }) => {
    return (
        <div>
            <h2>User List</h2>
            <ul>
                {users.map((user, index) => (
                    <li key={index}>
                        Phone: {user.phone}, Aptos Address: {user.aptosAddress}
                    </li>
                ))}
            </ul>
        </div>
    );
};

export default UserList;