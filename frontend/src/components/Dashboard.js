import React, { useState, useEffect } from 'react';
import { BarChart3, TrendingUp, TrendingDown, DollarSign, Users, FileText, Activity } from 'lucide-react';
import api from '../services/api';

const Dashboard = ({ formatCurrency }) => {
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    try {
      const response = await api.get('/reports/dashboard');
      setDashboardData(response.data);
    } catch (error) {
      console.error('Dashboard error:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="text-center py-12">Loading dashboard...</div>;
  }

  if (!dashboardData) {
    return <div className="text-center py-12">No data available</div>;
  }

  const { counts, financial, monthly_summary, top_accounts, recent_transactions, receivable_accounts, payable_accounts } = dashboardData;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold mb-2">Dashboard</h2>
        <p className="text-gray-600">Overview of your ledger system</p>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg shadow-lg p-6 text-white">
          <div className="flex items-center justify-between mb-4">
            <Users className="w-8 h-8 opacity-80" />
            <span className="text-3xl font-bold">{counts.total_accounts}</span>
          </div>
          <p className="text-blue-100 font-semibold">Total Accounts</p>
        </div>

        <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-lg shadow-lg p-6 text-white">
          <div className="flex items-center justify-between mb-4">
            <TrendingUp className="w-8 h-8 opacity-80" />
            <span className="text-3xl font-bold">{counts.accounts_receivable_count}</span>
          </div>
          <p className="text-green-100 font-semibold">Receivable Accounts</p>
          <p className="text-sm text-green-100 mt-2">Rs. {formatCurrency(financial.total_receivable)}</p>
        </div>

        <div className="bg-gradient-to-br from-red-500 to-red-600 rounded-lg shadow-lg p-6 text-white">
          <div className="flex items-center justify-between mb-4">
            <TrendingDown className="w-8 h-8 opacity-80" />
            <span className="text-3xl font-bold">{counts.accounts_payable_count}</span>
          </div>
          <p className="text-red-100 font-semibold">Payable Accounts</p>
          <p className="text-sm text-red-100 mt-2">Rs. {formatCurrency(financial.total_payable)}</p>
        </div>

        <div className={`bg-gradient-to-br ${financial.net_position >= 0 ? 'from-emerald-500 to-emerald-600' : 'from-orange-500 to-orange-600'} rounded-lg shadow-lg p-6 text-white`}>
          <div className="flex items-center justify-between mb-4">
            <DollarSign className="w-8 h-8 opacity-80" />
            <span className="text-2xl font-bold">{financial.net_position >= 0 ? '+' : '-'}{formatCurrency(financial.net_position)}</span>
          </div>
          <p className="text-white font-semibold">Net Position</p>
          <p className="text-sm opacity-90 mt-2">{counts.total_transactions} transactions</p>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Monthly Summary */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
            <BarChart3 className="w-5 h-5" />
            Monthly Summary (Last 6 Months)
          </h3>
          <div className="space-y-3">
            {monthly_summary.slice(0, 6).map((month, idx) => {
              const date = new Date(month.month);
              const monthName = date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
              const maxValue = Math.max(...monthly_summary.map(m => Math.max(parseFloat(m.total_debit), parseFloat(m.total_credit))));
              
              return (
                <div key={idx} className="space-y-1">
                  <div className="flex justify-between text-sm">
                    <span className="font-semibold">{monthName}</span>
                    <span className="text-gray-600">{month.transaction_count} trans.</span>
                  </div>
                  <div className="flex gap-2">
                    <div className="flex-1">
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-green-600">Debit</span>
                        <span className="text-green-600 font-semibold">Rs. {formatCurrency(month.total_debit)}</span>
                      </div>
                      <div className="bg-gray-200 rounded-full h-2">
                        <div 
                          className="bg-green-500 h-2 rounded-full transition-all"
                          style={{ width: `${(parseFloat(month.total_debit) / maxValue) * 100}%` }}
                        ></div>
                      </div>
                    </div>
                    <div className="flex-1">
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-red-600">Credit</span>
                        <span className="text-red-600 font-semibold">Rs. {formatCurrency(month.total_credit)}</span>
                      </div>
                      <div className="bg-gray-200 rounded-full h-2">
                        <div 
                          className="bg-red-500 h-2 rounded-full transition-all"
                          style={{ width: `${(parseFloat(month.total_credit) / maxValue) * 100}%` }}
                        ></div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          {monthly_summary.length === 0 && (
            <p className="text-center text-gray-500 py-8">No transaction data available</p>
          )}
        </div>

        {/* Top Accounts */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
            <Users className="w-5 h-5" />
            Top 10 Accounts by Activity
          </h3>
          <div className="space-y-3">
            {top_accounts.slice(0, 10).map((account, idx) => {
              const balance = parseFloat(account.balance);
              return (
                <div key={idx} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                  <div className="flex-1">
                    <p className="font-semibold">{account.name}</p>
                    <p className="text-xs text-gray-600">{account.transaction_count} transactions</p>
                  </div>
                  <div className="text-right">
                    <p className={`font-bold ${balance >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                      {balance >= 0 ? '+' : '-'} Rs. {formatCurrency(balance)}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
          {top_accounts.length === 0 && (
            <p className="text-center text-gray-500 py-8">No accounts yet</p>
          )}
        </div>
      </div>

      {/* Receivable & Payable */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Accounts Receivable */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h3 className="text-xl font-bold mb-4 flex items-center gap-2 text-green-600">
            <TrendingUp className="w-5 h-5" />
            Accounts Receivable
          </h3>
          <div className="space-y-2">
            {receivable_accounts.slice(0, 10).map((account, idx) => (
              <div key={idx} className="flex justify-between items-center p-2 hover:bg-green-50 rounded">
                <span className="text-sm font-semibold">{account.name}</span>
                <span className="text-green-600 font-bold">+ Rs. {formatCurrency(account.balance)}</span>
              </div>
            ))}
          </div>
          {receivable_accounts.length === 0 && (
            <p className="text-center text-gray-500 py-8">No receivable accounts</p>
          )}
          {receivable_accounts.length > 10 && (
            <p className="text-sm text-gray-500 mt-3 text-center">
              + {receivable_accounts.length - 10} more accounts
            </p>
          )}
        </div>

        {/* Accounts Payable */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h3 className="text-xl font-bold mb-4 flex items-center gap-2 text-red-600">
            <TrendingDown className="w-5 h-5" />
            Accounts Payable
          </h3>
          <div className="space-y-2">
            {payable_accounts.slice(0, 10).map((account, idx) => (
              <div key={idx} className="flex justify-between items-center p-2 hover:bg-red-50 rounded">
                <span className="text-sm font-semibold">{account.name}</span>
                <span className="text-red-600 font-bold">- Rs. {formatCurrency(account.balance)}</span>
              </div>
            ))}
          </div>
          {payable_accounts.length === 0 && (
            <p className="text-center text-gray-500 py-8">No payable accounts</p>
          )}
          {payable_accounts.length > 10 && (
            <p className="text-sm text-gray-500 mt-3 text-center">
              + {payable_accounts.length - 10} more accounts
            </p>
          )}
        </div>
      </div>

      {/* Recent Transactions */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
          <Activity className="w-5 h-5" />
          Recent Transactions
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b">
                <th className="text-left py-2 px-2 text-sm font-semibold">Date</th>
                <th className="text-left py-2 px-2 text-sm font-semibold">Account</th>
                <th className="text-left py-2 px-2 text-sm font-semibold">Description</th>
                <th className="text-right py-2 px-2 text-sm font-semibold">Debit</th>
                <th className="text-right py-2 px-2 text-sm font-semibold">Credit</th>
              </tr>
            </thead>
            <tbody>
              {recent_transactions.map((trans, idx) => (
                <tr key={idx} className="border-b hover:bg-gray-50">
                  <td className="py-2 px-2 text-sm">{new Date(trans.date).toLocaleDateString()}</td>
                  <td className="py-2 px-2 text-sm font-semibold">{trans.account_name}</td>
                  <td className="py-2 px-2 text-sm text-gray-600">{trans.description}</td>
                  <td className="py-2 px-2 text-sm text-right text-green-600 font-semibold">
                    {trans.debit > 0 ? formatCurrency(trans.debit) : '-'}
                  </td>
                  <td className="py-2 px-2 text-sm text-right text-red-600 font-semibold">
                    {trans.credit > 0 ? formatCurrency(trans.credit) : '-'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {recent_transactions.length === 0 && (
          <p className="text-center text-gray-500 py-8">No recent transactions</p>
        )}
      </div>
    </div>
  );
};

export default Dashboard;