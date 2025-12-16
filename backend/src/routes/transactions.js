const express = require('express');
const pool = require('../config/database');
const authenticateToken = require('../middleware/auth');

const router = express.Router();

// Get transactions for account
router.get('/:accountId', authenticateToken, async (req, res) => {
  try {
    const { accountId } = req.params;

    const result = await pool.query(
      'SELECT t.* FROM transactions t JOIN accounts a ON t.account_id = a.id WHERE t.account_id = $1 AND a.user_id = $2 ORDER BY t.date ASC, t.created_at ASC',
      [accountId, req.user.id]
    );

    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Create transaction
router.post('/', authenticateToken, async (req, res) => {
  try {
    const { account_id, date, description, debit, credit } = req.body;

    const result = await pool.query(
      'INSERT INTO transactions (account_id, date, description, debit, credit, user_id) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *',
      [account_id, date, description, debit || 0, credit || 0, req.user.id]
    );

    const account = await pool.query('SELECT name FROM accounts WHERE id = $1', [account_id]);

    await pool.query(
      'INSERT INTO activity_logs (user_id, action, details) VALUES ($1, $2, $3)',
      [req.user.id, 'TRANSACTION_CREATED', `Added transaction in ${account.rows[0].name}: Rs. ${debit || credit}`]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Update transaction
router.put('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { date, description, debit, credit } = req.body;

    const result = await pool.query(
      'UPDATE transactions SET date = $1, description = $2, debit = $3, credit = $4 WHERE id = $5 AND user_id = $6 RETURNING *',
      [date, description, debit || 0, credit || 0, id, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Transaction not found' });
    }

    await pool.query(
      'INSERT INTO activity_logs (user_id, action, details) VALUES ($1, $2, $3)',
      [req.user.id, 'TRANSACTION_UPDATED', `Updated transaction: ${description}`]
    );

    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Delete transaction
router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;

    const trans = await pool.query('SELECT description FROM transactions WHERE id = $1', [id]);
    await pool.query('DELETE FROM transactions WHERE id = $1 AND user_id = $2', [id, req.user.id]);

    await pool.query(
      'INSERT INTO activity_logs (user_id, action, details) VALUES ($1, $2, $3)',
      [req.user.id, 'TRANSACTION_DELETED', `Deleted transaction: ${trans.rows[0]?.description}`]
    );

    res.json({ message: 'Transaction deleted' });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;