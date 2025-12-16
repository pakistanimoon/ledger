const express = require('express');
const pool = require('../config/database');
const authenticateToken = require('../middleware/auth');

const router = express.Router();

// Get all accounts
router.get('/', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM accounts WHERE user_id = $1 ORDER BY created_at DESC',
      [req.user.id]
    );
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Create account
router.post('/', authenticateToken, async (req, res) => {
  try {
    const { name, phone, address } = req.body;

    const result = await pool.query(
      'INSERT INTO accounts (name, phone, address, user_id) VALUES ($1, $2, $3, $4) RETURNING *',
      [name, phone, address, req.user.id]
    );

    await pool.query(
      'INSERT INTO activity_logs (user_id, action, details) VALUES ($1, $2, $3)',
      [req.user.id, 'ACCOUNT_CREATED', `Created account: ${name}`]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Update account
router.put('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { name, phone, address } = req.body;

    const result = await pool.query(
      'UPDATE accounts SET name = $1, phone = $2, address = $3, updated_at = NOW() WHERE id = $4 AND user_id = $5 RETURNING *',
      [name, phone, address, id, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Account not found' });
    }

    await pool.query(
      'INSERT INTO activity_logs (user_id, action, details) VALUES ($1, $2, $3)',
      [req.user.id, 'ACCOUNT_UPDATED', `Updated account: ${name}`]
    );

    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Delete account
router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;

    const account = await pool.query('SELECT name FROM accounts WHERE id = $1', [id]);

    await pool.query('DELETE FROM transactions WHERE account_id = $1', [id]);
    await pool.query('DELETE FROM accounts WHERE id = $1 AND user_id = $2', [id, req.user.id]);

    await pool.query(
      'INSERT INTO activity_logs (user_id, action, details) VALUES ($1, $2, $3)',
      [req.user.id, 'ACCOUNT_DELETED', `Deleted account: ${account.rows[0]?.name}`]
    );

    res.json({ message: 'Account deleted' });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;