import { Model, DataTypes } from 'sequelize';
import { sequelize } from '../config/database';

class User extends Model {
  public phone!: string;
  public aptos_address!: string;
  public private_key!: string;
  public created_at!: Date;
}

User.init({
  phone: {
    type: DataTypes.STRING,
    allowNull: false,
    primaryKey: true,
  },
  aptos_address: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  private_key: {
    type: DataTypes.TEXT,
    allowNull: false,
  },
  created_at: {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: DataTypes.NOW,
  },
}, {
  sequelize,
  modelName: 'User',
  tableName: 'users',
  timestamps: false,
});

export default User;