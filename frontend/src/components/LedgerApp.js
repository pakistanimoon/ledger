import React, { useState, useEffect } from 'react';
import { Plus, Search, Book, Trash2, Edit2, Eye, FileText, Activity, LogOut, User, BarChart3, FileSpreadsheet, TrendingUp, TrendingDown, DollarSign } from 'lucide-react';
import api from '../services/api';
import Dashboard from './Dashboard';
import Reports from './Reports';

const LedgerApp = ({ user, onLogout }) => {
  const [accounts, setAccounts] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [logs, setLogs] = useState([]);
  const [view, setView] = useState('dashboard');
  const [selectedAccount, setSelectedAccount] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [modalType, setModalType] = useState('');
  const [formData, setFormData] = useState({
    accountName: '',
    phone: '',
    address: '',
    date: new Date().toISOString().split('T')[0],
    description: '',
    debit: '',
    credit: ''
  });
  const [allTransactions, setAllTransactions] = useState([]);
  const [editingItem, setEditingItem] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (view === 'accounts') {
      loadAccounts();
      loadAllTransactions();
    }
  }, [view]);

  useEffect(() => {
    if (view === 'logs') {
      loadLogs();
    }
  }, [view]);

  useEffect(() => {
    if (selectedAccount) {
      loadTransactions(selectedAccount.id);
    }
  }, [selectedAccount]);

  const loadAccounts = async () => {
    try {
      const response = await api.get('/accounts');
      setAccounts(response.data);
    } catch (error) {
      console.error('Error loading accounts:', error);
    }
  };

  const loadAllTransactions = async () => {
    try {
      // Get all accounts first
      const accountsResponse = await api.get('/accounts');
      
      // Get transactions for each account
      const allTrans = [];
      for (const account of accountsResponse.data) {
        const transResponse = await api.get(`/transactions/${account.id}`);
        allTrans.push(...transResponse.data);
      }
      setAllTransactions(allTrans);
    } catch (error) {
      console.error('Error loading all transactions:', error);
    }
  };

  const loadTransactions = async (accountId) => {
    try {
      const response = await api.get(`/transactions/${accountId}`);
      setTransactions(response.data);
    } catch (error) {
      console.error('Error loading transactions:', error);
    }
  };

  const loadLogs = async () => {
    try {
      const response = await api.get('/logs');
      setLogs(response.data);
    } catch (error) {
      console.error('Error loading logs:', error);
    }
  };

  const openModal = (type, account = null, transaction = null) => {
    setModalType(type);
    setEditingItem(null);
    
    if (type === 'account' && account) {
      setFormData({
        ...formData,
        accountName: account.name,
        phone: account.phone || '',
        address: account.address || ''
      });
      setEditingItem(account);
    } else if (type === 'transaction') {
      if (transaction) {
        setFormData({
          ...formData,
          date: transaction.date.split('T')[0],
          description: transaction.description,
          debit: transaction.debit || '',
          credit: transaction.credit || ''
        });
        setEditingItem(transaction);
      } else {
        setFormData({
          ...formData,
          date: new Date().toISOString().split('T')[0],
          description: '',
          debit: '',
          credit: ''
        });
      }
    }
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingItem(null);
    setFormData({
      accountName: '',
      phone: '',
      address: '',
      date: new Date().toISOString().split('T')[0],
      description: '',
      debit: '',
      credit: ''
    });
  };

  const handleAddAccount = async () => {
    if (!formData.accountName.trim()) return;
    setLoading(true);

    try {
      if (editingItem) {
        await api.put(`/accounts/${editingItem.id}`, {
          name: formData.accountName,
          phone: formData.phone,
          address: formData.address
        });
      } else {
        await api.post('/accounts', {
          name: formData.accountName,
          phone: formData.phone,
          address: formData.address
        });
      }
      await loadAccounts();
      closeModal();
    } catch (error) {
      alert('Error saving account');
    } finally {
      setLoading(false);
    }
  };

  const handleAddTransaction = async () => {
    if (!selectedAccount || (!formData.debit && !formData.credit)) return;
    setLoading(true);

    try {
      if (editingItem) {
        await api.put(`/transactions/${editingItem.id}`, {
          date: formData.date,
          description: formData.description,
          debit: parseFloat(formData.debit) || 0,
          credit: parseFloat(formData.credit) || 0
        });
      } else {
        await api.post('/transactions', {
          account_id: selectedAccount.id,
          date: formData.date,
          description: formData.description,
          debit: parseFloat(formData.debit) || 0,
          credit: parseFloat(formData.credit) || 0
        });
      }
      await loadTransactions(selectedAccount.id);
      closeModal();
    } catch (error) {
      alert('Error saving transaction');
    } finally {
      setLoading(false);
    }
  };

  const deleteAccount = async (accountId, accountName) => {
    if (!confirm(`Delete ${accountName}?`)) return;

    try {
      await api.delete(`/accounts/${accountId}`);
      await loadAccounts();
    } catch (error) {
      alert('Error deleting account');
    }
  };

  const deleteTransaction = async (transactionId) => {
    if (!confirm('Delete transaction?')) return;

    try {
      await api.delete(`/transactions/${transactionId}`);
      await loadTransactions(selectedAccount.id);
    } catch (error) {
      alert('Error deleting transaction');
    }
  };

  const getAccountBalance = (accountId) => {
    const accountTrans = transactions.filter(t => t.account_id === accountId);
    return accountTrans.reduce((sum, t) => sum + parseFloat(t.debit) - parseFloat(t.credit), 0);
  };

  const getAccountTransactions = () => {
    return transactions.map((t, index, arr) => {
      const runningBalance = arr
        .slice(0, index + 1)
        .reduce((sum, trans) => sum + parseFloat(trans.debit) - parseFloat(trans.credit), 0);
      return { ...t, balance: runningBalance };
    });
  };

  const filteredAccounts = accounts.filter(acc => 
    acc.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (acc.phone && acc.phone.includes(searchTerm))
  );

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-PK', {
      maximumFractionDigits: 0
    }).format(Math.abs(amount));
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-PK');
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-800 text-white shadow-lg">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center gap-3">
              <Book className="w-8 h-8" />
              <h1 className="text-2xl font-bold">Ledger Management System</h1>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <div className="flex items-center gap-2 bg-blue-700 px-3 py-2 rounded-lg">
                <User className="w-4 h-4" />
                <span className="text-sm font-semibold">{user.full_name}</span>
              </div>
              <button
                onClick={() => setView('dashboard')}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg transition-colors ${view === 'dashboard' ? 'bg-white text-blue-600' : 'bg-blue-700 hover:bg-blue-600'}`}
              >
                <BarChart3 className="w-4 h-4" />
                <span className="text-sm">Dashboard</span>
              </button>
              <button
                onClick={() => setView('accounts')}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg transition-colors ${view === 'accounts' || view === 'ledger' ? 'bg-white text-blue-600' : 'bg-blue-700 hover:bg-blue-600'}`}
              >
                <Book className="w-4 h-4" />
                <span className="text-sm">Accounts</span>
              </button>
              <button
                onClick={() => setView('reports')}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg transition-colors ${view === 'reports' ? 'bg-white text-blue-600' : 'bg-blue-700 hover:bg-blue-600'}`}
              >
                <FileSpreadsheet className="w-4 h-4" />
                <span className="text-sm">Reports</span>
              </button>
              <button
                onClick={() => setView('logs')}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg transition-colors ${view === 'logs' ? 'bg-white text-blue-600' : 'bg-blue-700 hover:bg-blue-600'}`}
              >
                <Activity className="w-4 h-4" />
                <span className="text-sm">Logs</span>
              </button>
              <button
                onClick={onLogout}
                className="flex items-center gap-2 bg-red-600 px-3 py-2 rounded-lg hover:bg-red-700"
              >
                <LogOut className="w-4 h-4" />
                <span className="text-sm">Logout</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8">
        {view === 'dashboard' ? (
          <Dashboard formatCurrency={formatCurrency} />
        ) : view === 'reports' ? (
          <Reports formatCurrency={formatCurrency} formatDate={formatDate} />
        ) : view === 'logs' ? (
          <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
              <Activity className="w-6 h-6" />
              Activity Logs ({logs.length})
            </h2>
            <div className="space-y-3">
              {logs.map(log => (
                <div key={log.id} className="border rounded-lg p-4 hover:bg-gray-50">
                  <div className="flex justify-between mb-2">
                    <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                      log.action.includes('CREATE') ? 'bg-green-100 text-green-700' :
                      log.action.includes('UPDATE') ? 'bg-blue-100 text-blue-700' :
                      'bg-red-100 text-red-700'
                    }`}>
                      {log.action.replace(/_/g, ' ')}
                    </span>
                    <span className="text-sm text-gray-500">
                      {formatDate(log.created_at)} - {log.username}
                    </span>
                  </div>
                  <p>{log.details}</p>
                </div>
              ))}
              {logs.length === 0 && (
                <div className="text-center py-12 text-gray-500">No logs yet</div>
              )}
            </div>
          </div>
        ) : view === 'accounts' ? (
          <>
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold">Accounts</h2>
              <button
                onClick={() => openModal('account')}
                className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
              >
                <Plus className="w-5 h-5" />
                New Account
              </button>
            </div>

            <div className="mb-6">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                <input
                  type="text"
                  placeholder="Search accounts..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 border rounded-lg"
                />
              </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredAccounts.map(account => {
                //const accountTransactions = transactions.filter(t => t.account_id === account.id);
                const accountTransactions = allTransactions.filter(t => t.account_id === account.id);
                const balance = accountTransactions.reduce((sum, t) => sum + parseFloat(t.debit) - parseFloat(t.credit), 0);
                
                return (
                  <div key={account.id} className="bg-white rounded-lg shadow-md p-6 border hover:shadow-lg transition-shadow">
                    <div className="flex justify-between mb-4">
                      <div className="flex-1">
                        <h3 className="text-xl font-bold mb-2">{account.name}</h3>
                        {account.phone && <p className="text-sm text-gray-600">📞 {account.phone}</p>}
                        {account.address && <p className="text-sm text-gray-600">📍 {account.address}</p>}
                      </div>
                      <div className="flex gap-1">
                        <button
                          onClick={() => deleteAccount(account.id, account.name)}
                          className="text-red-500 p-1 hover:bg-red-50 rounded"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => openModal('account', account)}
                          className="text-blue-500 p-1 hover:bg-blue-50 rounded"
                          title="Edit"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    
                    <div className="border-t pt-4 mb-4">
                      <div className="flex justify-between mb-2">
                        <span className="text-gray-600">Balance:</span>
                        <span className={`text-xl font-bold ${balance >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                          {balance >= 0 ? '+' : '-'} Rs. {formatCurrency(balance)}
                        </span>
                      </div>
                    </div>
                    
                    <div className="flex gap-2">
                      <button
                        onClick={() => {
                          setSelectedAccount(account);
                          loadTransactions(account.id);
                          setView('ledger');
                        }}
                        className="flex-1 flex items-center justify-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
                      >
                        <Eye className="w-4 h-4" />
                        View Ledger
                      </button>
                      <button
                        onClick={() => {
                          setSelectedAccount(account);
                          openModal('transaction');
                        }}
                        className="flex items-center gap-2 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
            
            {filteredAccounts.length === 0 && (
              <div className="text-center py-12 text-gray-500">
                <Book className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <p>No accounts found</p>
              </div>
            )}
          </>
        ) : (
          <div className="bg-white rounded-lg shadow-md p-6">
            <button onClick={() => setView('accounts')} className="text-blue-600 mb-4 hover:text-blue-700">
              ← Back to Accounts
            </button>
            <div className="flex justify-between items-start mb-6 flex-wrap gap-4">
              <div>
                <h2 className="text-2xl font-bold">{selectedAccount?.name}</h2>
                {selectedAccount?.phone && <p className="text-gray-600">📞 {selectedAccount.phone}</p>}
              </div>
              <button
                onClick={() => openModal('transaction')}
                className="flex items-center gap-2 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700"
              >
                <Plus className="w-5 h-5" />
                Add Entry
              </button>
            </div>
            
            <div className="bg-gradient-to-r from-blue-50 to-blue-100 rounded-lg p-6 mb-6">
              <div className="flex justify-between items-center">
                <span className="text-gray-700 font-semibold text-lg">Current Balance:</span>
                <span className={`text-4xl font-bold ${getAccountBalance(selectedAccount?.id) >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {getAccountBalance(selectedAccount?.id) >= 0 ? '+' : '-'} Rs. {formatCurrency(getAccountBalance(selectedAccount?.id))}
                </span>
              </div>
            </div>
            
            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="bg-gray-100 border-b-2">
                    <th className="px-4 py-3 text-left text-sm font-semibold">Date</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold">Description</th>
                    <th className="px-4 py-3 text-right text-sm font-semibold">Debit</th>
                    <th className="px-4 py-3 text-right text-sm font-semibold">Credit</th>
                    <th className="px-4 py-3 text-right text-sm font-semibold">Balance</th>
                    <th className="px-4 py-3 text-center text-sm font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {getAccountTransactions().map(trans => (
                    <tr key={trans.id} className="border-b hover:bg-gray-50">
                      <td className="px-4 py-3 text-sm">{formatDate(trans.date)}</td>
                      <td className="px-4 py-3 text-sm">{trans.description}</td>
                      <td className="px-4 py-3 text-sm text-right text-green-600 font-semibold">
                        {trans.debit > 0 ? formatCurrency(trans.debit) : '-'}
                      </td>
                      <td className="px-4 py-3 text-sm text-right text-red-600 font-semibold">
                        {trans.credit > 0 ? formatCurrency(trans.credit) : '-'}
                      </td>
                      <td className={`px-4 py-3 text-sm text-right font-bold ${trans.balance >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                        {formatCurrency(trans.balance)}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <div className="flex gap-2 justify-center">
                          <button
                            onClick={() => openModal('transaction', null, trans)}
                            className="text-blue-500 hover:bg-blue-50 p-1 rounded"
                            title="Edit"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => deleteTransaction(trans.id)}
                            className="text-red-500 hover:bg-red-50 p-1 rounded"
                            title="Delete"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            
            {getAccountTransactions().length === 0 && (
              <div className="text-center py-12 text-gray-500">
                <FileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <p>No transactions yet. Add your first entry above.</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-md w-full p-6">
            <h3 className="text-xl font-bold mb-4">
              {modalType === 'account' ? 
                (editingItem ? 'Edit Account' : 'Add Account') : 
                (editingItem ? 'Edit Transaction' : 'Add Transaction')
              }
            </h3>
            
            {modalType === 'account' ? (
              <>
                <input
                  type="text"
                  placeholder="Account Name *"
                  value={formData.accountName}
                  onChange={(e) => setFormData({...formData, accountName: e.target.value})}
                  className="w-full px-4 py-2 border rounded-lg mb-3 focus:ring-2 focus:ring-blue-500"
                />
                <input
                  type="text"
                  placeholder="Phone"
                  value={formData.phone}
                  onChange={(e) => setFormData({...formData, phone: e.target.value})}
                  className="w-full px-4 py-2 border rounded-lg mb-3 focus:ring-2 focus:ring-blue-500"
                />
                <textarea
                  placeholder="Address"
                  value={formData.address}
                  onChange={(e) => setFormData({...formData, address: e.target.value})}
                  className="w-full px-4 py-2 border rounded-lg mb-3 focus:ring-2 focus:ring-blue-500"
                  rows="2"
                />
              </>
            ) : (
              <>
                <input
                  type="date"
                  value={formData.date}
                  onChange={(e) => setFormData({...formData, date: e.target.value})}
                  className="w-full px-4 py-2 border rounded-lg mb-3 focus:ring-2 focus:ring-blue-500"
                />
                <input
                  type="text"
                  placeholder="Description"
                  value={formData.description}
                  onChange={(e) => setFormData({...formData, description: e.target.value})}
                  className="w-full px-4 py-2 border rounded-lg mb-3 focus:ring-2 focus:ring-blue-500"
                />
                <input
                  type="number"
                  placeholder="Debit Amount (جمع)"
                  value={formData.debit}
                  onChange={(e) => setFormData({...formData, debit: e.target.value, credit: ''})}
                  className="w-full px-4 py-2 border border-green-300 rounded-lg mb-3 focus:ring-2 focus:ring-green-500"
                />
                <input
                  type="number"
                  placeholder="Credit Amount (بنام)"
                  value={formData.credit}
                  onChange={(e) => setFormData({...formData, credit: e.target.value, debit: ''})}
                  className="w-full px-4 py-2 border border-red-300 rounded-lg mb-3 focus:ring-2 focus:ring-red-500"
                />
                <p className="text-xs text-gray-500 mb-3">* Enter either Debit OR Credit amount</p>
              </>
            )}
            
            <div className="flex gap-3 mt-6">
              <button
                onClick={closeModal}
                disabled={loading}
                className="flex-1 px-4 py-2 border rounded-lg hover:bg-gray-50 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={modalType === 'account' ? handleAddAccount : handleAddTransaction}
                disabled={loading}
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
              >
                {loading ? 'Saving...' : (editingItem ? 'Update' : 'Save')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default LedgerApp;