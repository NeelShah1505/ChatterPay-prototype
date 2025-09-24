import { Sequelize } from 'sequelize';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import sqlite3 from 'sqlite3';

dotenv.config();

// SQLite connection
const dbPath = process.env.DB_PATH || path.join(__dirname, '../../database.sqlite');

// Create database directory if it doesn't exist
const dbDir = path.dirname(dbPath);
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

// Initialize SQLite database
export const db = new sqlite3.Database(dbPath);

// Initialize Sequelize for model definitions
export const sequelize = new Sequelize({
  dialect: 'sqlite',
  storage: dbPath,
  logging: false
});

export function initializeDatabase(): void {
  db.serialize(() => {
    // Create users table
    db.run(`
      CREATE TABLE IF NOT EXISTS users (
        phone TEXT PRIMARY KEY,
        aptos_address TEXT NOT NULL,
        private_key TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create transactions table
    db.run(`
      CREATE TABLE IF NOT EXISTS transactions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        from_phone TEXT,
        to_phone TEXT,
        amount REAL NOT NULL,
        tx_hash TEXT,
        status TEXT NOT NULL,
        timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (from_phone) REFERENCES users (phone),
        FOREIGN KEY (to_phone) REFERENCES users (phone)
      )
    `);

    console.log('Database initialized');
  });
}