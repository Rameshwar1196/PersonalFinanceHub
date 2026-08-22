const path = require('path');

// On Vercel use pooler (DATABASE_URL); locally use direct connection (DIRECT_URL) to avoid pooler timeout.
const connectionString = process.env.VERCEL
  ? (process.env.DATABASE_URL || process.env.DIRECT_URL)
  : (process.env.DIRECT_URL || process.env.DATABASE_URL);

// A placeholder value from .env.example counts as "not configured".
const isPlaceholder = /username:password@host/i.test(connectionString || '');
const useEmbedded = !process.env.VERCEL && (!connectionString || isPlaceholder);

let pool;

if (useEmbedded) {
  // No real DATABASE_URL: run an embedded Postgres (PGlite) persisted in backend/data.
  const { PGlite } = require('@electric-sql/pglite');
  const dataDir = path.join(__dirname, '../../data/pgdata');
  const pglite = new PGlite(dataDir);
  pool = {
    query: (text, params) => pglite.query(text, params),
  };
  console.log('Using embedded local database (PGlite) at', dataDir);
} else {
  if (!connectionString) {
    throw new Error('DIRECT_URL or DATABASE_URL environment variable is required');
  }

  const { Pool } = require('pg');
  const isLocalDatabase = /localhost|127\.0\.0\.1/i.test(connectionString);

  // Supabase direct hosts are IPv6-only; IPv4 networks (incl. Vercel) must use the Supavisor pooler.
  if (/@db\.[a-z0-9]+\.supabase\.co/i.test(connectionString)) {
    console.warn('WARNING: Using Supabase direct host (db.*.supabase.co). This is IPv6-only and will fail with ENOTFOUND on IPv4 networks such as Vercel. Use the pooler host (aws-*.pooler.supabase.com) instead.');
  }

  const dbSslConfig = process.env.DB_SSL
    ? (process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false)
    : (isLocalDatabase ? false : { rejectUnauthorized: false });

  pool = new Pool({
    connectionString,
    ssl: dbSslConfig,
    connectionTimeoutMillis: process.env.VERCEL ? 20000 : 10000,
    idleTimeoutMillis: 30000,
    query_timeout: 20000,
  });
}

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
