const express = require('express');
const router = express.Router();
const db = require('../config/database');
const { authenticateToken } = require('../middleware/auth');

router.get('/', authenticateToken, async (req, res) => {
  const userId = req.user.userId;

  try {
    const result = await db.query('SELECT data_json FROM user_data WHERE user_id = $1', [userId]);
    const row = result.rows[0];
    const data = row ? row.data_json : {};
    res.json({ data });
  } catch (error) {
    res.status(500).json({ error: 'Database error' });
  }
});

router.put('/', authenticateToken, async (req, res) => {
  const userId = req.user.userId;
  const { data } = req.body;

  if (data === undefined || typeof data !== 'object') {
    return res.status(400).json({ error: 'Invalid data payload' });
  }

  const dataJson = JSON.stringify(data);

  try {
    await db.query(
      `INSERT INTO user_data (user_id, data_json, updated_at)
       VALUES ($1, $2::jsonb, NOW())
       ON CONFLICT(user_id) DO UPDATE SET data_json = EXCLUDED.data_json, updated_at = EXCLUDED.updated_at`,
      [userId, dataJson]
    );
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Database error' });
  }
});

module.exports = router;
