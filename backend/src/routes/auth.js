const express = require('express');
const { v4: uuidv4 } = require('uuid');
const db = require('../config/database');
const {
  hashPassword,
  verifyPassword,
  generateAccessToken,
  generateRefreshToken,
  verifyToken,
  generatePasswordResetToken,
} = require('../utils/auth');
const { sendPasswordResetEmail, sendWelcomeEmail } = require('../config/email');
const { authenticateToken } = require('../middleware/auth');
const crypto = require('crypto');

const router = express.Router();

function isBcryptHash(hash) {
  return typeof hash === 'string' && /^\$2[aby]\$\d{2}\$/.test(hash);
}

function sha256Hex(value) {
  return crypto.createHash('sha256').update(value).digest('hex');
}

router.post('/register', async (req, res) => {
  try {
    const { email, name, password } = req.body;

    if (!email || !name || !password) {
      return res.status(400).json({ error: 'Email, name, and password required' });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ error: 'Invalid email format' });
    }

    if (password.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters' });
    }

    const existing = await db.query('SELECT id FROM users WHERE email = $1', [email.toLowerCase()]);
    if (existing.rows[0]) {
      return res.status(409).json({ error: 'Email already registered' });
    }

    const userId = uuidv4();
    const passwordHash = await hashPassword(password);

    await db.query(
      'INSERT INTO users (id, email, name, password_hash) VALUES ($1, $2, $3, $4)',
      [userId, email.toLowerCase(), name, passwordHash]
    );

    const smtpUser = (process.env.SMTP_USER || '').trim();
    const smtpPassword = (process.env.SMTP_PASSWORD || '').trim();
    const smtpConfigured = !!smtpUser && !!smtpPassword && smtpUser !== 'your_email@gmail.com' && smtpPassword !== 'your_app_password';

    if (smtpConfigured) {
      // Do not block registration on SMTP network latency/timeouts.
      Promise.resolve()
        .then(() => sendWelcomeEmail(email, name))
        .catch((emailError) => {
          console.warn('Welcome email failed but registration succeeded:', emailError);
        });
    } else {
      console.log('Welcome email skipped: SMTP not configured.');
    }

    const accessToken = generateAccessToken(userId, email);
    const refreshToken = generateRefreshToken(userId);

    res.status(201).json({
      userId,
      email,
      name,
      accessToken,
      refreshToken,
      expiresIn: 900,
    });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ error: 'Registration failed' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password required' });
    }

    const userResult = await db.query('SELECT * FROM users WHERE email = $1', [email.toLowerCase()]);
    const user = userResult.rows[0];
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    let validPassword = false;
    let needsUpgradeToBcrypt = false;

    if (isBcryptHash(user.password_hash)) {
      validPassword = await verifyPassword(password, user.password_hash);
    } else {
      // Legacy users were stored with client-side SHA-256 hashes.
      validPassword = sha256Hex(password) === user.password_hash;
      needsUpgradeToBcrypt = validPassword;
    }

    if (!validPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    if (needsUpgradeToBcrypt) {
      const upgradedHash = await hashPassword(password);
      await db.query(
        'UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2',
        [upgradedHash, user.id]
      );
    }

    const accessToken = generateAccessToken(user.id, user.email);
    const refreshToken = generateRefreshToken(user.id);

    res.json({
      userId: user.id,
      email: user.email,
      name: user.name,
      accessToken,
      refreshToken,
      expiresIn: 900,
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Login failed' });
  }
});

router.post('/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ error: 'Email required' });
    }

    const userResult = await db.query('SELECT * FROM users WHERE email = $1', [email.toLowerCase()]);
    const user = userResult.rows[0];
    if (!user) {
      return res.status(404).json({ error: 'No account found with this email' });
    }

    const { token, hash, expiresAt } = generatePasswordResetToken();
    const resetId = uuidv4();

    await db.query(
      'INSERT INTO password_reset_tokens (id, user_id, token_hash, expires_at) VALUES ($1, $2, $3, $4)',
      [resetId, user.id, hash, expiresAt]
    );

    const resetUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}?reset-password=${token}`;
    const smtpUser = (process.env.SMTP_USER || '').trim();
    const smtpPassword = (process.env.SMTP_PASSWORD || '').trim();
    const smtpConfigured = !!smtpUser && !!smtpPassword && smtpUser !== 'your_email@gmail.com' && smtpPassword !== 'your_app_password';

    if (!smtpConfigured) {
      console.log(`Reset link for ${email}: ${resetUrl}`);
      return res.json({
        message: 'Email service is not configured. Use the reset link below for local testing.',
        email: user.email,
        resetUrl,
      });
    }

    try {
      await sendPasswordResetEmail(email, token, user.name);
    } catch (emailError) {
      console.error('Failed to send reset email:', emailError);
      return res.status(500).json({
        error: 'Failed to send reset email',
        resetUrl,
      });
    }

    res.json({
      message: 'Password reset email sent. Check your inbox.',
      email: user.email,
    });
  } catch (error) {
    console.error('Forgot password error:', error);
    res.status(500).json({ error: 'Failed to process request' });
  }
});

router.post('/reset-password', async (req, res) => {
  try {
    const { token, newPassword } = req.body;

    if (!token || !newPassword) {
      return res.status(400).json({ error: 'Token and new password required' });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters' });
    }

    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');

    const resetRecordResult = await db.query(
      'SELECT * FROM password_reset_tokens WHERE token_hash = $1 AND expires_at > NOW() ORDER BY created_at DESC LIMIT 1',
      [tokenHash]
    );
    const resetRecord = resetRecordResult.rows[0];

    if (!resetRecord) {
      return res.status(400).json({ error: 'Invalid or expired reset token' });
    }

    const passwordHash = await hashPassword(newPassword);

    await db.query(
      'UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2',
      [passwordHash, resetRecord.user_id]
    );

    await db.query(
      'DELETE FROM password_reset_tokens WHERE id = $1',
      [resetRecord.id]
    );

    res.json({ message: 'Password reset successfully. Please log in.' });
  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({ error: 'Failed to reset password' });
  }
});

router.post('/refresh', async (req, res) => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      return res.status(400).json({ error: 'Refresh token required' });
    }

    const payload = verifyToken(refreshToken);
    if (!payload || !payload.userId) {
      return res.status(403).json({ error: 'Invalid refresh token' });
    }

    const userResult = await db.query('SELECT * FROM users WHERE id = $1', [payload.userId]);
    const user = userResult.rows[0];
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const accessToken = generateAccessToken(user.id, user.email);
    const newRefreshToken = generateRefreshToken(user.id);

    res.json({
      accessToken,
      refreshToken: newRefreshToken,
      expiresIn: 900,
    });
  } catch (error) {
    console.error('Refresh token error:', error);
    res.status(500).json({ error: 'Failed to refresh token' });
  }
});

router.get('/me', authenticateToken, async (req, res) => {
  try {
    const userResult = await db.query(
      'SELECT id, email, name, created_at FROM users WHERE id = $1',
      [req.user.userId]
    );
    const user = userResult.rows[0];

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json(user);
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({ error: 'Failed to get profile' });
  }
});

router.post('/migrate', async (req, res) => {
  try {
    const { users } = req.body;

    if (!Array.isArray(users) || users.length === 0) {
      return res.status(400).json({ error: 'users array required' });
    }

    const results = {
      success: [],
      failed: [],
      skipped: [],
    };

    for (const user of users) {
      if (!user.email || !user.passwordHash) {
        results.failed.push({ email: user.email, reason: 'Missing email or passwordHash' });
        continue;
      }

      try {
        const existingResult = await db.query('SELECT id FROM users WHERE email = $1', [user.email.toLowerCase()]);
        const existing = existingResult.rows[0];
        
        if (existing) {
          results.skipped.push({ email: user.email, reason: 'Account already exists' });
          continue;
        }

        const userId = user.id || uuidv4();
        const createdAt = user.createdAt || new Date().toISOString();

        await db.query(
          'INSERT INTO users (id, email, name, password_hash, created_at) VALUES ($1, $2, $3, $4, $5)',
          [userId, user.email.toLowerCase(), user.name || 'Migrated User', user.passwordHash, createdAt]
        );

        results.success.push({ email: user.email });
        console.log(`Migrated user: ${user.email}`);
      } catch (error) {
        console.error(`Migration error for ${user.email}:`, error);
        results.failed.push({ email: user.email, reason: error.message });
      }
    }

    res.json({
      message: 'Migration completed',
      stats: {
        total: users.length,
        success: results.success.length,
        failed: results.failed.length,
        skipped: results.skipped.length,
      },
      results,
    });
  } catch (error) {
    console.error('Migration error:', error);
    res.status(500).json({ error: 'Migration failed' });
  }
});

module.exports = router;
