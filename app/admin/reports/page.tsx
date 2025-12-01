'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { DollarSign, TrendingUp, Wifi, Download } from 'lucide-react';

interface ReportStats {
  totalRevenue: number;
  totalTransactions: number;
  activeRouters: number;
  monthlyRevenue: { month: string; revenue: number; transactions: number }[];
  topRouters: { business_name: string; revenue: number; transactions: number }[];
}

export default function AdminReportsPage() {
  const [stats, setStats] = useState<ReportStats>({
    totalRevenue: 0,
    totalTransactions: 0,
    activeRouters: 0,
    monthlyRevenue: [],
    topRouters: [],
  });
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState('30'); // days

  useEffect(() => {
    fetchReportData();
  }, [dateRange]);

  const fetchReportData = async () => {
    try {
      const daysAgo = new Date();
      daysAgo.setDate(daysAgo.getDate() - parseInt(dateRange));

      // Get transactions within date range
      const { data: transactions } = await supabase
        .from('transactions')
        .select(`
          *,
          profile:profiles(business_name)
        `)
        .eq('status', 'completed')
        .gte('created_at', daysAgo.toISOString());

      // Calculate basic stats
      const totalRevenue = transactions?.reduce((sum, t) => sum + Number(t.amount), 0) || 0;
      const totalTransactions = transactions?.length || 0;

      // Get active routers (users with transactions in period)
      const activeRouterIds = new Set(transactions?.map(t => t.user_id) || []);
      const activeRouters = activeRouterIds.size;

      // Calculate monthly revenue (last 6 months)
      const monthlyRevenue = [];
      for (let i = 5; i >= 0; i--) {
        const monthStart = new Date();
        monthStart.setMonth(monthStart.getMonth() - i);
        monthStart.setDate(1);
        monthStart.setHours(0, 0, 0, 0);

        const monthEnd = new Date(monthStart);
        monthEnd.setMonth(monthEnd.getMonth() + 1);
        monthEnd.setSeconds(-1);

        const monthTransactions = transactions?.filter(t => {
          const transactionDate = new Date(t.created_at);
          return transactionDate >= monthStart && transactionDate <= monthEnd;
        }) || [];

        const monthRevenue = monthTransactions.reduce((sum, t) => sum + Number(t.amount), 0);

        monthlyRevenue.push({
          month: monthStart.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
          revenue: monthRevenue,
          transactions: monthTransactions.length,
        });
      }

      // Get top routers by revenue
      const routerRevenue: { [key: string]: { business_name: string; revenue: number; transactions: number } } = {};

      transactions?.forEach(t => {
        const userId = t.user_id;
        if (!routerRevenue[userId]) {
          routerRevenue[userId] = {
            business_name: t.profile?.business_name || 'Unknown',
            revenue: 0,
            transactions: 0,
          };
        }
        routerRevenue[userId].revenue += Number(t.amount);
        routerRevenue[userId].transactions++;
      });

      const topRouters = Object.values(routerRevenue)
        .sort((a, b) => b.revenue - a.revenue)
        .slice(0, 10);

      setStats({
        totalRevenue,
        totalTransactions,
        activeRouters,
        monthlyRevenue,
        topRouters,
      });
    } catch (error) {
      console.error('Error fetching report data:', error);
    } finally {
      setLoading(false);
    }
  };

  const exportReport = () => {
    const reportData = [
      ['Metric', 'Value'],
      ['Total Revenue', `KSh ${stats.totalRevenue.toLocaleString()}`],
      ['Total Transactions', stats.totalTransactions.toString()],
      ['Active Routers', stats.activeRouters.toString()],
      [''],
      ['Monthly Revenue'],
      ['Month', 'Revenue', 'Transactions'],
      ...stats.monthlyRevenue.map(m => [m.month, m.revenue.toString(), m.transactions.toString()]),
      [''],
      ['Top Routers'],
      ['Router Name', 'Revenue', 'Transactions'],
      ...stats.topRouters.map(r => [r.business_name, r.revenue.toString(), r.transactions.toString()]),
    ];

    const csv = reportData.map(row => row.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `revenue-report-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2">Platform Reports</h1>
          <p className="text-gray-400">Analytics and performance metrics</p>
        </div>
        <div className="flex items-center space-x-4">
          <select
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value)}
            className="bg-gray-700 text-white px-4 py-2 rounded-lg border border-gray-600 focus:border-primary focus:outline-none"
          >
            <option value="7">Last 7 days</option>
            <option value="30">Last 30 days</option>
            <option value="90">Last 90 days</option>
            <option value="365">Last year</option>
          </select>
          <button
            onClick={exportReport}
            className="bg-primary hover:bg-green-600 text-white px-4 py-2 rounded-lg flex items-center space-x-2"
          >
            <Download className="w-5 h-5" />
            <span>Export</span>
          </button>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-gray-800 rounded-xl p-6 border-t-4 border-green-500">
          <div className="flex items-center justify-between mb-4">
            <div className="bg-green-500/10 p-3 rounded-lg">
              <DollarSign className="w-6 h-6 text-green-500" />
            </div>
          </div>
          <h3 className="text-gray-400 text-sm font-medium mb-1">TOTAL REVENUE</h3>
          <p className="text-3xl font-bold text-white">
            KSh {stats.totalRevenue.toLocaleString()}
          </p>
          <p className="text-sm text-gray-400 mt-2">Last {dateRange} days</p>
        </div>

        <div className="bg-gray-800 rounded-xl p-6 border-t-4 border-purple-500">
          <div className="flex items-center justify-between mb-4">
            <div className="bg-purple-500/10 p-3 rounded-lg">
              <TrendingUp className="w-6 h-6 text-purple-500" />
            </div>
          </div>
          <h3 className="text-gray-400 text-sm font-medium mb-1">TOTAL TRANSACTIONS</h3>
          <p className="text-3xl font-bold text-white">{stats.totalTransactions}</p>
          <p className="text-sm text-gray-400 mt-2">Completed sales</p>
        </div>

        <div className="bg-gray-800 rounded-xl p-6 border-t-4 border-blue-500">
          <div className="flex items-center justify-between mb-4">
            <div className="bg-blue-500/10 p-3 rounded-lg">
              <Wifi className="w-6 h-6 text-blue-500" />
            </div>
          </div>
          <h3 className="text-gray-400 text-sm font-medium mb-1">ACTIVE ROUTERS</h3>
          <p className="text-3xl font-bold text-white">{stats.activeRouters}</p>
          <p className="text-sm text-gray-400 mt-2">With transactions</p>
        </div>
      </div>

      {/* Monthly Revenue Chart */}
      <div className="bg-gray-800 rounded-xl p-6 mb-8">
        <h2 className="text-xl font-bold text-white mb-6">Monthly Revenue Trend</h2>
        <div className="space-y-4">
          {stats.monthlyRevenue.map((month, index) => (
            <div key={index} className="flex items-center justify-between">
              <div className="flex items-center space-x-4 flex-1">
                <span className="text-gray-300 w-16">{month.month}</span>
                <div className="flex-1 bg-gray-700 rounded-full h-4 relative">
                  <div
                    className="bg-green-500 h-4 rounded-full"
                    style={{
                      width: `${Math.max((month.revenue / Math.max(...stats.monthlyRevenue.map(m => m.revenue), 1)) * 100, 2)}%`
                    }}
                  />
                </div>
              </div>
              <div className="text-right ml-4">
                <p className="text-white font-semibold">KSh {month.revenue.toLocaleString()}</p>
                <p className="text-gray-400 text-sm">{month.transactions} transactions</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Top Routers */}
      <div className="bg-gray-800 rounded-xl overflow-hidden">
        <div className="p-6 border-b border-gray-700">
          <h2 className="text-xl font-bold text-white">Top Performing Routers</h2>
          <p className="text-gray-400 text-sm">Highest revenue generators in selected period</p>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-700">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Rank</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Router Name</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Revenue</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Transactions</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Avg per Transaction</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-700">
              {stats.topRouters.map((router, index) => (
                <tr key={index} className="hover:bg-gray-700/50">
                  <td className="px-6 py-4 text-sm">
                    <span className={`inline-flex items-center justify-center w-8 h-8 rounded-full text-sm font-bold ${
                      index === 0 ? 'bg-yellow-500 text-black' :
                      index === 1 ? 'bg-gray-400 text-black' :
                      index === 2 ? 'bg-orange-600 text-white' :
                      'bg-gray-600 text-white'
                    }`}>
                      {index + 1}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm text-white font-medium">{router.business_name}</td>
                  <td className="px-6 py-4 text-sm text-green-400 font-semibold">
                    KSh {router.revenue.toLocaleString()}
                  </td>
                  <td className="px-6 py-4 text-sm text-white">{router.transactions}</td>
                  <td className="px-6 py-4 text-sm text-gray-300">
                    KSh {router.transactions > 0 ? Math.round(router.revenue / router.transactions).toLocaleString() : 0}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
