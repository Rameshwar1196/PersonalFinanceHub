const { Pool } = require('pg');

// On Vercel use pooler (DATABASE_URL); locally use direct connection (DIRECT_URL) to avoid pooler timeout.
const connectionString = process.env.VERCEL
  ? (process.env.DATABASE_URL || process.env.DIRECT_URL)
  : (process.env.DIRECT_URL || process.env.DATABASE_URL);

if (!connectionString) {
  throw new Error('DIRECT_URL or DATABASE_URL environment variable is required');
}

const isLocalDatabase = /localhost|127\.0\.0\.1/i.test(connectionString);
const dbSslConfig = process.env.DB_SSL
  ? (process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false)
  : (isLocalDatabase ? false : { rejectUnauthorized: false });

const pool = new Pool({
  connectionString,
  ssl: dbSslConfig,
  connectionTimeoutMillis: process.env.VERCEL ? 20000 : 10000,
  idleTimeoutMillis: 30000,
  query_timeout: 20000,
});

async function initDatabase() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      created_at TIMESTAMPTZ DEFAULT NOW(),
      updated_at TIMESTAMPTZ DEFAULT NOW()
    )
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS password_reset_tokens (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      token_hash TEXT NOT NULL,
      expires_at TIMESTAMPTZ NOT NULL,
      created_at TIMESTAMPTZ DEFAULT NOW()
    )
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      refresh_token TEXT NOT NULL,
      expires_at TIMESTAMPTZ NOT NULL,
      created_at TIMESTAMPTZ DEFAULT NOW()
    )
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS user_data (
      user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      data_json JSONB NOT NULL DEFAULT '{}'::jsonb,
      updated_at TIMESTAMPTZ DEFAULT NOW()
    )
  `);

  console.log('Connected to PostgreSQL database');
}

module.exports = {
  query: (text, params) => pool.query(text, params),
  initDatabase,
};
