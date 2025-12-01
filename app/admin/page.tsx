'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { DollarSign, Wifi, TrendingUp, Calendar } from 'lucide-react';

interface AdminStats {
  totalRouters: number;
  totalRevenue: number;
  todayRevenue: number;
  monthlyRevenue: number;
  totalTransactions: number;
  todayTransactions: number;
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<AdminStats>({
    totalRouters: 0,
    totalRevenue: 0,
    todayRevenue: 0,
    monthlyRevenue: 0,
    totalTransactions: 0,
    todayTransactions: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAdminStats();
  }, []);

  const fetchAdminStats = async () => {
    try {
      // Get total routers (users/accounts)
      const { count: totalRouters } = await supabase
        .from('profiles')
        .select('*', { count: 'exact', head: true });

      // Get all completed transactions
      const { data: transactions } = await supabase
        .from('transactions')
        .select('amount, created_at')
        .eq('status', 'completed');

      const now = new Date();
      const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

      const totalRevenue = transactions?.reduce((sum, t) => sum + Number(t.amount), 0) || 0;
      const todayTransactions = transactions?.filter(t => new Date(t.created_at) >= todayStart) || [];
      const monthTransactions = transactions?.filter(t => new Date(t.created_at) >= monthStart) || [];

      const todayRevenue = todayTransactions.reduce((sum, t) => sum + Number(t.amount), 0);
      const monthlyRevenue = monthTransactions.reduce((sum, t) => sum + Number(t.amount), 0);

      setStats({
        totalRouters: totalRouters || 0,
        totalRevenue,
        todayRevenue,
        monthlyRevenue,
        totalTransactions: transactions?.length || 0,
        todayTransactions: todayTransactions.length,
      });
    } catch (error) {
      console.error('Error fetching admin stats:', error);
    } finally {
      setLoading(false);
    }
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
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white mb-2">Admin Dashboard</h1>
        <p className="text-gray-400">System overview and management</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {/* Total Routers */}
        <div className="bg-gray-800 rounded-xl p-6 border-t-4 border-blue-500">
          <div className="flex items-center justify-between mb-4">
            <div className="bg-blue-500/10 p-3 rounded-lg">
              <Wifi className="w-6 h-6 text-blue-500" />
            </div>
          </div>
          <h3 className="text-gray-400 text-sm font-medium mb-1">TOTAL ROUTERS</h3>
          <p className="text-3xl font-bold text-white">{stats.totalRouters}</p>
          <p className="text-sm text-gray-400 mt-2">Active accounts</p>
        </div>

        {/* Today's Revenue */}
        <div className="bg-gray-800 rounded-xl p-6 border-t-4 border-green-500">
          <div className="flex items-center justify-between mb-4">
            <div className="bg-green-500/10 p-3 rounded-lg">
              <DollarSign className="w-6 h-6 text-green-500" />
            </div>
          </div>
          <h3 className="text-gray-400 text-sm font-medium mb-1">TODAY&apos;S REVENUE</h3>
          <p className="text-3xl font-bold text-white">
            KSh {stats.todayRevenue.toLocaleString()}
          </p>
          <p className="text-sm text-gray-400 mt-2">{stats.todayTransactions} transactions</p>
        </div>

        {/* Monthly Revenue */}
        <div className="bg-gray-800 rounded-xl p-6 border-t-4 border-purple-500">
          <div className="flex items-center justify-between mb-4">
            <div className="bg-purple-500/10 p-3 rounded-lg">
              <Calendar className="w-6 h-6 text-purple-500" />
            </div>
          </div>
          <h3 className="text-gray-400 text-sm font-medium mb-1">MONTHLY REVENUE</h3>
          <p className="text-3xl font-bold text-white">
            KSh {stats.monthlyRevenue.toLocaleString()}
          </p>
          <p className="text-sm text-gray-400 mt-2">This month</p>
        </div>

        {/* Total Revenue */}
        <div className="bg-gray-800 rounded-xl p-6 border-t-4 border-yellow-500">
          <div className="flex items-center justify-between mb-4">
            <div className="bg-yellow-500/10 p-3 rounded-lg">
              <TrendingUp className="w-6 h-6 text-yellow-500" />
            </div>
          </div>
          <h3 className="text-gray-400 text-sm font-medium mb-1">TOTAL REVENUE</h3>
          <p className="text-3xl font-bold text-white">
            KSh {stats.totalRevenue.toLocaleString()}
          </p>
          <p className="text-sm text-gray-400 mt-2">{stats.totalTransactions} transactions</p>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="bg-gray-800 rounded-xl p-6 mb-8">
        <h2 className="text-xl font-bold text-white mb-4">Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <a
            href="/admin/users"
            className="bg-primary hover:bg-green-600 text-white font-semibold py-4 px-6 rounded-lg transition text-center"
          >
            Manage Routers
          </a>
          <a
            href="/admin/reports"
            className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-4 px-6 rounded-lg transition text-center"
          >
            View Reports
          </a>
          <a
            href="/admin/settings"
            className="bg-gray-700 hover:bg-gray-600 text-white font-semibold py-4 px-6 rounded-lg transition text-center"
          >
            Settings
          </a>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="bg-gray-800 rounded-xl p-6">
        <h2 className="text-xl font-bold text-white mb-4">Recent Activity</h2>
        <div className="space-y-4">
          <div className="flex items-center justify-between py-3 border-b border-gray-700">
            <div>
              <p className="text-white font-medium">New router added</p>
              <p className="text-gray-400 text-sm">New router account created</p>
            </div>
            <span className="text-gray-400 text-sm">2 hours ago</span>
          </div>
          <div className="flex items-center justify-between py-3 border-b border-gray-700">
            <div>
              <p className="text-white font-medium">Voucher sale</p>
              <p className="text-gray-400 text-sm">Customer purchased WiFi voucher</p>
            </div>
            <span className="text-gray-400 text-sm">1 day ago</span>
          </div>
          <div className="flex items-center justify-between py-3">
            <div>
              <p className="text-white font-medium">High volume sales</p>
              <p className="text-gray-400 text-sm">Router sold 50+ vouchers today</p>
            </div>
            <span className="text-gray-400 text-sm">2 days ago</span>
          </div>
        </div>
      </div>
    </div>
  );
}
