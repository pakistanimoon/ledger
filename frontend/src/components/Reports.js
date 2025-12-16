import React, { useState, useEffect } from 'react';
import { FileSpreadsheet, Calendar, Download, Printer, Filter } from 'lucide-react';
import api from '../services/api';

const Reports = ({ formatCurrency, formatDate }) => {
  const [reportType, setReportType] = useState('accounts-summary');
  const [accounts, setAccounts] = useState([]);
  const [selectedAccount, setSelectedAccount] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [reportData, setReportData] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadAccounts();
  }, []);

  const loadAccounts = async () => {
    try {
      const response = await api.get('/accounts');
      setAccounts(response.data);
    } catch (error) {
      console.error('Error loading accounts:', error);
    }
  };

  const generateReport = async () => {
    setLoading(true);
    try {
      if (reportType === 'ledger' && selectedAccount) {
        const params = new URLSearchParams();
        if (startDate) params.append('startDate', startDate);
        if (endDate) params.append('endDate', endDate);
        
        const response = await api.get(`/reports/ledger/${selectedAccount}?${params}`);
        setReportData(response.data);
      } else if (reportType === 'accounts-summary') {
        const params = new URLSearchParams();
        if (startDate) params.append('startDate', startDate);
        if (endDate) params.append('endDate', endDate);
        
        const response = await api.get(`/reports/accounts-summary?${params}`);
        setReportData(response.data);
      }
    } catch (error) {
      alert('Error generating report');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const printReport = () => {
    window.print();
  };

  const exportToCSV = () => {
    if (!reportData) return;

    let csvContent = '';
    
    if (reportType === 'ledger') {
      csvContent = 'Date,Description,Debit,Credit,Balance\n';
      reportData.transactions.forEach(t => {
        csvContent += `${t.date},"${t.description}",${t.debit},${t.credit},${t.running_balance}\n`;
      });
    } else {
      csvContent = 'Account Name,Phone,Transactions,Total Debit,Total Credit,Balance\n';
      reportData.accounts.forEach(a => {
        csvContent += `"${a.name}","${a.phone || ''}",${a.transaction_count},${a.total_debit},${a.total_credit},${a.balance}\n`;
      });
    }

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `report-${Date.now()}.csv`;
    a.click();
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold mb-2">Reports</h2>
        <p className="text-gray-600">Generate detailed reports with date filters</p>
      </div>

      {/* Report Configuration */}
      <div className="bg-white rounded-lg shadow-md p-6 no-print">
        <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
          <Filter className="w-5 h-5" />
          Report Configuration
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-semibold mb-2">Report Type</label>
            <select
              value={reportType}
              onChange={(e) => {
                setReportType(e.target.value);
                setReportData(null);
              }}
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
            >
              <option value="accounts-summary">All Accounts Summary</option>
              <option value="ledger">Single Account Ledger</option>
            </select>
          </div>

          {reportType === 'ledger' && (
            <div>
              <label className="block text-sm font-semibold mb-2">Select Account</label>
              <select
                value={selectedAccount}
                onChange={(e) => {
                  setSelectedAccount(e.target.value);
                  setReportData(null);
                }}
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Choose Account</option>
                {accounts.map(acc => (
                  <option key={acc.id} value={acc.id}>{acc.name}</option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-sm font-semibold mb-2">Start Date</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                setReportData(null);
              }}
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold mb-2">End Date</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => {
                setEndDate(e.target.value);
                setReportData(null);
              }}
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        <div className="mt-6 flex gap-3">
          <button
            onClick={generateReport}
            disabled={loading || (reportType === 'ledger' && !selectedAccount)}
            className="flex items-center gap-2 bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50"
          >
            <FileSpreadsheet className="w-5 h-5" />
            {loading ? 'Generating...' : 'Generate Report'}
          </button>

          {reportData && (
            <>
              <button
                onClick={printReport}
                className="flex items-center gap-2 bg-gray-600 text-white px-6 py-2 rounded-lg hover:bg-gray-700"
              >
                <Printer className="w-5 h-5" />
                Print
              </button>
              <button
                onClick={exportToCSV}
                className="flex items-center gap-2 bg-green-600 text-white px-6 py-2 rounded-lg hover:bg-green-700"
              >
                <Download className="w-5 h-5" />
                Export CSV
              </button>
            </>
          )}
        </div>
      </div>

      {/* Report Display */}
      {reportData && (
        <div className="bg-white rounded-lg shadow-md p-8 print:shadow-none print-content">
          {/* Report Header */}
          <div className="text-center mb-6 pb-4 border-b-2">
            <h1 className="text-2xl font-bold mb-2">Ledger System</h1>
            <h2 className="text-xl font-semibold mb-2">
              {reportType === 'ledger' ? 'Account Ledger Report' : 'Accounts Summary Report'}
            </h2>
            {reportType === 'ledger' && reportData.account && (
              <p className="text-gray-600 font-semibold">{reportData.account.name}</p>
            )}
            <div className="text-sm text-gray-600 mt-2">
              {startDate && endDate ? (
                <p>Period: {formatDate(startDate)} to {formatDate(endDate)}</p>
              ) : startDate ? (
                <p>From: {formatDate(startDate)}</p>
              ) : endDate ? (
                <p>Until: {formatDate(endDate)}</p>
              ) : (
                <p>All Time</p>
              )}
              <p className="mt-1">Generated on: {new Date().toLocaleString()}</p>
            </div>
          </div>

          {reportType === 'ledger' ? (
            /* Ledger Report */
            <>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse">
                  <thead>
                    <tr className="bg-gray-100 border-b-2">
                      <th className="px-4 py-3 text-left font-semibold">Date</th>
                      <th className="px-4 py-3 text-left font-semibold">Description</th>
                      <th className="px-4 py-3 text-right font-semibold">Debit</th>
                      <th className="px-4 py-3 text-right font-semibold">Credit</th>
                      <th className="px-4 py-3 text-right font-semibold">Balance</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reportData.transactions.map((trans, idx) => (
                      <tr key={idx} className="border-b">
                        <td className="px-4 py-2">{formatDate(trans.date)}</td>
                        <td className="px-4 py-2">{trans.description}</td>
                        <td className="px-4 py-2 text-right text-green-600 font-semibold">
                          {trans.debit > 0 ? formatCurrency(trans.debit) : '-'}
                        </td>
                        <td className="px-4 py-2 text-right text-red-600 font-semibold">
                          {trans.credit > 0 ? formatCurrency(trans.credit) : '-'}
                        </td>
                        <td className={`px-4 py-2 text-right font-bold ${trans.running_balance >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                          {formatCurrency(trans.running_balance)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="mt-6 bg-gray-50 rounded-lg p-6">
                <h3 className="text-lg font-bold mb-4">Summary</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <p className="text-sm text-gray-600">Total Debit</p>
                    <p className="text-2xl font-bold text-green-600">Rs. {formatCurrency(reportData.summary.total_debit)}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Total Credit</p>
                    <p className="text-2xl font-bold text-red-600">Rs. {formatCurrency(reportData.summary.total_credit)}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Final Balance</p>
                    <p className={`text-2xl font-bold ${reportData.summary.final_balance >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                      {reportData.summary.final_balance >= 0 ? '+' : '-'} Rs. {formatCurrency(reportData.summary.final_balance)}
                    </p>
                  </div>
                </div>
              </div>
            </>
          ) : (
            /* Accounts Summary Report */
            <>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse">
                  <thead>
                    <tr className="bg-gray-100 border-b-2">
                      <th className="px-4 py-3 text-left font-semibold">Account Name</th>
                      <th className="px-4 py-3 text-left font-semibold">Phone</th>
                      <th className="px-4 py-3 text-center font-semibold">Trans.</th>
                      <th className="px-4 py-3 text-right font-semibold">Total Debit</th>
                      <th className="px-4 py-3 text-right font-semibold">Total Credit</th>
                      <th className="px-4 py-3 text-right font-semibold">Balance</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reportData.accounts.map((account, idx) => {
                      const balance = parseFloat(account.balance);
                      return (
                        <tr key={idx} className="border-b hover:bg-gray-50">
                          <td className="px-4 py-2 font-semibold">{account.name}</td>
                          <td className="px-4 py-2 text-sm text-gray-600">{account.phone || '-'}</td>
                          <td className="px-4 py-2 text-center">{account.transaction_count}</td>
                          <td className="px-4 py-2 text-right text-green-600 font-semibold">
                            {formatCurrency(account.total_debit)}
                          </td>
                          <td className="px-4 py-2 text-right text-red-600 font-semibold">
                            {formatCurrency(account.total_credit)}
                          </td>
                          <td className={`px-4 py-2 text-right font-bold ${balance >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                            {balance >= 0 ? '+' : '-'} {formatCurrency(balance)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="mt-6 bg-gray-50 rounded-lg p-6">
                <h3 className="text-lg font-bold mb-4">Overall Summary</h3>
                <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                  <div>
                    <p className="text-sm text-gray-600">Total Accounts</p>
                    <p className="text-2xl font-bold text-blue-600">{reportData.summary.total_accounts}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Total Debit</p>
                    <p className="text-2xl font-bold text-green-600">Rs. {formatCurrency(reportData.summary.total_debit)}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Total Credit</p>
                    <p className="text-2xl font-bold text-red-600">Rs. {formatCurrency(reportData.summary.total_credit)}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Total Receivable</p>
                    <p className="text-2xl font-bold text-green-600">Rs. {formatCurrency(reportData.summary.total_receivable)}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Total Payable</p>
                    <p className="text-2xl font-bold text-red-600">Rs. {formatCurrency(reportData.summary.total_payable)}</p>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {!reportData && !loading && (
        <div className="text-center py-12 text-gray-500 no-print">
          <FileSpreadsheet className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <p>Configure filters above and click "Generate Report"</p>
        </div>
      )}
    </div>
  );
};

export default Reports;