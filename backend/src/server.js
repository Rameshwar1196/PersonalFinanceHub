require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const authRoutes = require('./routes/auth');
const dataRoutes = require('./routes/data');
const { errorHandler } = require('./middleware/auth');
const { initDatabase } = require('./config/database');

const app = express();
const PORT = process.env.PORT || 4000;

// Vercel has a read-only filesystem except /tmp; skip data dir creation in serverless env
if (!process.env.VERCEL) {
  const dataDir = path.join(__dirname, '../data');
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
}

app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));

app.use(cors({
  origin: [
    'http://localhost:3000',
    'http://127.0.0.1:3000',
    process.env.FRONTEND_URL,
  ].filter(Boolean),
  credentials: true,
}));

app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

app.use(errorHandler);

// Initialize DB once (works for both local and Vercel serverless cold starts)
let dbInitialized = false;
let dbInitPromise = null;

function ensureDatabase() {
  if (dbInitialized) return Promise.resolve();
  if (dbInitPromise) return dbInitPromise;
  dbInitPromise = initDatabase()
    .then(() => { dbInitialized = true; console.log('Database ready.'); })
    .catch(err => { dbInitPromise = null; throw err; });
  return dbInitPromise;
}

// Ensure DB is connected then delegate to route handlers
app.use('/api/auth', (req, res, next) => {
  ensureDatabase().then(next).catch(() => res.status(503).json({ error: 'Database not ready. Please retry.' }));
}, authRoutes);
app.use('/api/data', (req, res, next) => {
  ensureDatabase().then(next).catch(() => res.status(503).json({ error: 'Database not ready. Please retry.' }));
}, dataRoutes);

// Export app for Vercel serverless
module.exports = app;

// Start local server when run directly (not on Vercel)
if (require.main === module) {
  ensureDatabase().catch(() => {});
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Personal Finance Hub API running on http://localhost:${PORT}`);
    console.log(`Frontend expected at: ${process.env.FRONTEND_URL || 'http://localhost:3000'}`);
  });
}
