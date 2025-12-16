const express = require('express');
const pool = require('../config/database');
const authenticateToken = require('../middleware/auth');

const router = express.Router();

// Get ledger report for account with date filter
router.get('/ledger/:accountId', authenticateToken, async (req, res) => {
  try {
    const { accountId } = req.params;
    const { startDate, endDate } = req.query;

    let query = `
      SELECT t.* FROM transactions t 
      JOIN accounts a ON t.account_id = a.id 
      WHERE t.account_id = $1 AND a.user_id = $2
    `;
    const params = [accountId, req.user.id];

    if (startDate) {
      query += ` AND t.date >= $3`;
      params.push(startDate);
    }
    if (endDate) {
      const endIdx = startDate ? 4 : 3;
      query += ` AND t.date <= $${endIdx}`;
      params.push(endDate);
    }

    query += ` ORDER BY t.date ASC, t.created_at ASC`;

    const result = await pool.query(query, params);
    
    // Calculate running balance
    let balance = 0;
    const transactions = result.rows.map(t => {
      balance += parseFloat(t.debit) - parseFloat(t.credit);
      return { ...t, running_balance: balance };
    });

    // Get account info
    const accountResult = await pool.query(
      'SELECT * FROM accounts WHERE id = $1 AND user_id = $2',
      [accountId, req.user.id]
    );

    res.json({
      account: accountResult.rows[0],
      transactions,
      summary: {
        total_debit: transactions.reduce((sum, t) => sum + parseFloat(t.debit), 0),
        total_credit: transactions.reduce((sum, t) => sum + parseFloat(t.credit), 0),
        final_balance: balance
      }
    });
  } catch (error) {
    console.error('Report error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get dashboard statistics
router.get('/dashboard', authenticateToken, async (req, res) => {
  try {
    // Total accounts
    const accountsResult = await pool.query(
      'SELECT COUNT(*) as count FROM accounts WHERE user_id = $1',
      [req.user.id]
    );

    // Total transactions
    const transactionsResult = await pool.query(
      `SELECT COUNT(*) as count FROM transactions t
       JOIN accounts a ON t.account_id = a.id
       WHERE a.user_id = $1`,
      [req.user.id]
    );

    // Total receivable (positive balances)
    const receivableResult = await pool.query(
      `SELECT a.id, a.name, 
        COALESCE(SUM(t.debit), 0) - COALESCE(SUM(t.credit), 0) as balance
       FROM accounts a
       LEFT JOIN transactions t ON a.id = t.account_id
       WHERE a.user_id = $1
       GROUP BY a.id, a.name
       HAVING COALESCE(SUM(t.debit), 0) - COALESCE(SUM(t.credit), 0) > 0`,
      [req.user.id]
    );

    // Total payable (negative balances)
    const payableResult = await pool.query(
      `SELECT a.id, a.name,
        COALESCE(SUM(t.debit), 0) - COALESCE(SUM(t.credit), 0) as balance
       FROM accounts a
       LEFT JOIN transactions t ON a.id = t.account_id
       WHERE a.user_id = $1
       GROUP BY a.id, a.name
       HAVING COALESCE(SUM(t.debit), 0) - COALESCE(SUM(t.credit), 0) < 0`,
      [req.user.id]
    );

    // Monthly transaction summary (last 6 months)
    const monthlyResult = await pool.query(
      `SELECT 
        DATE_TRUNC('month', t.date) as month,
        SUM(t.debit) as total_debit,
        SUM(t.credit) as total_credit,
        COUNT(*) as transaction_count
       FROM transactions t
       JOIN accounts a ON t.account_id = a.id
       WHERE a.user_id = $1 AND t.date >= NOW() - INTERVAL '6 months'
       GROUP BY DATE_TRUNC('month', t.date)
       ORDER BY month DESC`,
      [req.user.id]
    );

    // Top accounts by transaction volume
    const topAccountsResult = await pool.query(
      `SELECT a.name, COUNT(t.id) as transaction_count,
        SUM(t.debit) as total_debit,
        SUM(t.credit) as total_credit,
        SUM(t.debit) - SUM(t.credit) as balance
       FROM accounts a
       LEFT JOIN transactions t ON a.id = t.account_id
       WHERE a.user_id = $1
       GROUP BY a.id, a.name
       ORDER BY transaction_count DESC
       LIMIT 10`,
      [req.user.id]
    );

    // Recent activity (last 10 transactions)
    const recentResult = await pool.query(
      `SELECT t.*, a.name as account_name
       FROM transactions t
       JOIN accounts a ON t.account_id = a.id
       WHERE a.user_id = $1
       ORDER BY t.created_at DESC
       LIMIT 10`,
      [req.user.id]
    );

    const totalReceivable = receivableResult.rows.reduce((sum, row) => sum + parseFloat(row.balance), 0);
    const totalPayable = Math.abs(payableResult.rows.reduce((sum, row) => sum + parseFloat(row.balance), 0));

    res.json({
      counts: {
        total_accounts: parseInt(accountsResult.rows[0].count),
        total_transactions: parseInt(transactionsResult.rows[0].count),
        accounts_receivable_count: receivableResult.rows.length,
        accounts_payable_count: payableResult.rows.length
      },
      financial: {
        total_receivable: totalReceivable,
        total_payable: totalPayable,
        net_position: totalReceivable - totalPayable
      },
      monthly_summary: monthlyResult.rows,
      top_accounts: topAccountsResult.rows,
      recent_transactions: recentResult.rows,
      receivable_accounts: receivableResult.rows,
      payable_accounts: payableResult.rows
    });
  } catch (error) {
    console.error('Dashboard error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get all accounts summary report
router.get('/accounts-summary', authenticateToken, async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    let transactionFilter = '';
    const params = [req.user.id];

    if (startDate) {
      transactionFilter += ` AND t.date >= $2`;
      params.push(startDate);
    }
    if (endDate) {
      const endIdx = startDate ? 3 : 2;
      transactionFilter += ` AND t.date <= $${endIdx}`;
      params.push(endDate);
    }

    const result = await pool.query(
      `SELECT 
        a.id, a.name, a.phone, a.address,
        COUNT(t.id) as transaction_count,
        COALESCE(SUM(t.debit), 0) as total_debit,
        COALESCE(SUM(t.credit), 0) as total_credit,
        COALESCE(SUM(t.debit), 0) - COALESCE(SUM(t.credit), 0) as balance
       FROM accounts a
       LEFT JOIN transactions t ON a.id = t.account_id ${transactionFilter ? 'AND 1=1' + transactionFilter.replace('AND', '') : ''}
       WHERE a.user_id = $1
       GROUP BY a.id, a.name, a.phone, a.address
       ORDER BY a.name`,
      params
    );

    const summary = {
      total_accounts: result.rows.length,
      total_debit: result.rows.reduce((sum, row) => sum + parseFloat(row.total_debit), 0),
      total_credit: result.rows.reduce((sum, row) => sum + parseFloat(row.total_credit), 0),
      total_receivable: result.rows.filter(r => parseFloat(r.balance) > 0).reduce((sum, row) => sum + parseFloat(row.balance), 0),
      total_payable: Math.abs(result.rows.filter(r => parseFloat(r.balance) < 0).reduce((sum, row) => sum + parseFloat(row.balance), 0))
    };

    res.json({
      accounts: result.rows,
      summary
    });
  } catch (error) {
    console.error('Accounts summary error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;