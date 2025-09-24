import { Schema, model } from 'mongoose';

const userSchema = new Schema({
  phone: {
    type: String,
    required: true,
    unique: true,
  },
  aptos_address: {
    type: String,
    required: true,
  },
  private_key: {
    type: String,
    required: true,
  },
  created_at: {
    type: Date,
    default: Date.now,
  },
});

const User = model('User', userSchema);

export default User;