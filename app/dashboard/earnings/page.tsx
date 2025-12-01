'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Transaction } from '@/lib/types';
import { DollarSign, Calendar, TrendingUp, Download } from 'lucide-react';

interface RevenueStats {
  todayRevenue: number;
  weeklyRevenue: number;
  monthlyRevenue: number;
  totalRevenue: number;
  todayTransactions: number;
  weeklyTransactions: number;
  monthlyTransactions: number;
  totalTransactions: number;
}

export default function EarningsPage() {
  const [stats, setStats] = useState<RevenueStats>({
    todayRevenue: 0,
    weeklyRevenue: 0,
    monthlyRevenue: 0,
    totalRevenue: 0,
    todayTransactions: 0,
    weeklyTransactions: 0,
    monthlyTransactions: 0,
    totalTransactions: 0,
  });
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState<'today' | 'week' | 'month' | 'all'>('month');

  useEffect(() => {
    fetchRevenueData();
  }, []);

  const fetchRevenueData = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const now = new Date();

      // Calculate date ranges
      const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const weekStart = new Date(now);
      weekStart.setDate(now.getDate() - 7);
      const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

      // Fetch all completed transactions
      const { data: allTransactions } = await supabase
        .from('transactions')
        .select(`
          *,
          plan:plans(*),
          voucher:vouchers(*)
        `)
        .eq('user_id', user.id)
        .eq('status', 'completed')
        .order('created_at', { ascending: false });

      if (allTransactions) {
        // Calculate revenue for different periods
        const todayTxns = allTransactions.filter(t => new Date(t.created_at) >= todayStart);
        const weekTxns = allTransactions.filter(t => new Date(t.created_at) >= weekStart);
        const monthTxns = allTransactions.filter(t => new Date(t.created_at) >= monthStart);

        setStats({
          todayRevenue: todayTxns.reduce((sum, t) => sum + Number(t.amount || 0), 0),
          weeklyRevenue: weekTxns.reduce((sum, t) => sum + Number(t.amount || 0), 0),
          monthlyRevenue: monthTxns.reduce((sum, t) => sum + Number(t.amount || 0), 0),
          totalRevenue: allTransactions.reduce((sum, t) => sum + Number(t.amount || 0), 0),
          todayTransactions: todayTxns.length,
          weeklyTransactions: weekTxns.length,
          monthlyTransactions: monthTxns.length,
          totalTransactions: allTransactions.length,
        });

        setTransactions(allTransactions);
      }
    } catch (error) {
      console.error('Error fetching revenue data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getFilteredTransactions = () => {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const weekStart = new Date(now);
    weekStart.setDate(now.getDate() - 7);
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    switch (activeFilter) {
      case 'today':
        return transactions.filter(t => new Date(t.created_at) >= todayStart);
      case 'week':
        return transactions.filter(t => new Date(t.created_at) >= weekStart);
      case 'month':
        return transactions.filter(t => new Date(t.created_at) >= monthStart);
      default:
        return transactions;
    }
  };

  const exportTransactions = () => {
    const filteredTxns = getFilteredTransactions();
    const csv = [
      ['Date', 'Plan', 'Customer Phone', 'Amount', 'Status'],
      ...filteredTxns.map((t) => [
        new Date(t.created_at).toLocaleString(),
        t.plan?.name || '',
        t.phone_number || '',
        t.amount,
        t.status,
      ]),
    ]
      .map((row) => row.join(','))
      .join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `revenue-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  const filteredTransactions = getFilteredTransactions();

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-marketplace-text mb-2">Revenue</h1>
          <p className="text-marketplace-text-muted">Track your voucher sales and revenue</p>
        </div>
        <button
          onClick={exportTransactions}
          className="bg-marketplace-card hover:bg-marketplace-hover text-marketplace-text px-4 py-2 rounded-lg flex items-center space-x-2 border border-marketplace-border"
        >
          <Download className="w-5 h-5" />
          <span>Export</span>
        </button>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {/* Today's Revenue */}
        <div className="bg-marketplace-card rounded-xl p-6 border-t-4 border-blue-500 border border-marketplace-border">
          <div className="flex items-center justify-between mb-4">
            <div className="bg-blue-500/10 p-3 rounded-lg">
              <Calendar className="w-6 h-6 text-blue-500" />
            </div>
          </div>
          <h3 className="text-marketplace-text-muted text-sm font-medium mb-1">TODAY&apos;S REVENUE</h3>
          <p className="text-3xl font-bold text-marketplace-text">
            KSh {stats.todayRevenue.toLocaleString()}
          </p>
          <p className="text-sm text-marketplace-text-muted mt-2">
            {stats.todayTransactions} transactions
          </p>
        </div>

        {/* Weekly Revenue */}
        <div className="bg-marketplace-card rounded-xl p-6 border-t-4 border-purple-500 border border-marketplace-border">
          <div className="flex items-center justify-between mb-4">
            <div className="bg-purple-500/10 p-3 rounded-lg">
              <TrendingUp className="w-6 h-6 text-purple-500" />
            </div>
          </div>
          <h3 className="text-marketplace-text-muted text-sm font-medium mb-1">WEEKLY REVENUE</h3>
          <p className="text-3xl font-bold text-marketplace-text">
            KSh {stats.weeklyRevenue.toLocaleString()}
          </p>
          <p className="text-sm text-marketplace-text-muted mt-2">
            {stats.weeklyTransactions} transactions
          </p>
        </div>

        {/* Monthly Revenue */}
        <div className="bg-marketplace-card rounded-xl p-6 border-t-4 border-yellow-500 border border-marketplace-border">
          <div className="flex items-center justify-between mb-4">
            <div className="bg-yellow-500/10 p-3 rounded-lg">
              <DollarSign className="w-6 h-6 text-yellow-500" />
            </div>
          </div>
          <h3 className="text-marketplace-text-muted text-sm font-medium mb-1">MONTHLY REVENUE</h3>
          <p className="text-3xl font-bold text-marketplace-text">
            KSh {stats.monthlyRevenue.toLocaleString()}
          </p>
          <p className="text-sm text-marketplace-text-muted mt-2">
            {stats.monthlyTransactions} transactions
          </p>
        </div>

        {/* Total Revenue */}
        <div className="bg-marketplace-card rounded-xl p-6 border-t-4 border-green-500 border border-marketplace-border">
          <div className="flex items-center justify-between mb-4">
            <div className="bg-green-500/10 p-3 rounded-lg">
              <DollarSign className="w-6 h-6 text-green-500" />
            </div>
          </div>
          <h3 className="text-marketplace-text-muted text-sm font-medium mb-1">TOTAL REVENUE</h3>
          <p className="text-3xl font-bold text-marketplace-text">
            KSh {stats.totalRevenue.toLocaleString()}
          </p>
          <p className="text-sm text-marketplace-text-muted mt-2">
            {stats.totalTransactions} transactions
          </p>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex space-x-1 mb-6">
        {(['today', 'week', 'month', 'all'] as const).map((filter) => (
          <button
            key={filter}
            onClick={() => setActiveFilter(filter)}
            className={`px-4 py-2 rounded-lg font-medium transition ${
              activeFilter === filter
                ? 'bg-primary text-white'
                : 'bg-marketplace-card text-marketplace-text-muted hover:bg-marketplace-hover border border-marketplace-border'
            }`}
          >
            {filter === 'today' ? 'Today' : filter === 'week' ? 'This Week' : filter === 'month' ? 'This Month' : 'All Time'}
          </button>
        ))}
      </div>

      {/* Transactions Table */}
      <div className="bg-marketplace-card rounded-xl overflow-hidden border border-marketplace-border">
        <div className="p-6 border-b border-marketplace-border">
          <h2 className="text-xl font-bold text-marketplace-text">Transaction History</h2>
          <p className="text-marketplace-text-muted text-sm">
            {filteredTransactions.length} transactions found
          </p>
        </div>

        {filteredTransactions.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-marketplace-sidebar">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-marketplace-text-muted uppercase">Date</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-marketplace-text-muted uppercase">Plan</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-marketplace-text-muted uppercase">Customer</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-marketplace-text-muted uppercase">Amount</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-marketplace-text-muted uppercase">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-marketplace-border">
                {filteredTransactions.slice(0, 50).map((transaction) => (
                  <tr key={transaction.id} className="hover:bg-marketplace-hover">
                    <td className="px-6 py-4 text-sm text-marketplace-text-muted">
                      {new Date(transaction.created_at).toLocaleString()}
                    </td>
                    <td className="px-6 py-4 text-sm text-marketplace-text">
                      {transaction.plan?.name || 'N/A'}
                    </td>
                    <td className="px-6 py-4 text-sm text-marketplace-text">
                      {transaction.phone_number}
                    </td>
                    <td className="px-6 py-4 text-sm text-green-400 font-semibold">
                      KSh {Number(transaction.amount).toLocaleString()}
                    </td>
                    <td className="px-6 py-4 text-sm">
                      <span
                        className={`px-2 py-1 rounded-full text-xs font-semibold ${
                          transaction.status === 'completed'
                            ? 'bg-green-500/20 text-green-500'
                            : transaction.status === 'pending'
                            ? 'bg-yellow-500/20 text-yellow-500'
                            : 'bg-red-500/20 text-red-500'
                        }`}
                      >
                        {transaction.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center py-12">
            <p className="text-marketplace-text-muted">No transactions found</p>
            <p className="text-sm text-marketplace-text-muted mt-2">
              Transactions will appear here as you make sales
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
