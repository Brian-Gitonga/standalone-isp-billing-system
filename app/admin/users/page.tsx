'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Profile } from '@/lib/types';
import { Wifi, DollarSign, Eye, Plus, X } from 'lucide-react';
import toast from 'react-hot-toast';

interface RouterStats {
  totalRevenue: number;
  totalTransactions: number;
  lastActivity: string;
}

interface RouterWithStats extends Profile {
  stats: RouterStats;
}

export default function AdminRoutersPage() {
  const [routers, setRouters] = useState<RouterWithStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedRouter, setSelectedRouter] = useState<RouterWithStats | null>(null);
  const [showRouterModal, setShowRouterModal] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newRouter, setNewRouter] = useState({
    email: '',
    password: '',
    business_name: '',
    phone_number: '',
    portal_slug: '',
  });

  useEffect(() => {
    fetchRouters();
  }, []);

  const fetchRouters = async () => {
    try {
      // Fetch all routers (user accounts)
      const { data: profiles } = await supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false });

      if (!profiles) return;

      // Fetch stats for each router
      const routersWithStats = await Promise.all(
        profiles.map(async (profile) => {
          const { data: transactions } = await supabase
            .from('transactions')
            .select('amount, created_at')
            .eq('user_id', profile.id)
            .eq('status', 'completed');

          const totalRevenue = transactions?.reduce((sum, t) => sum + Number(t.amount || 0), 0) || 0;
          const totalTransactions = transactions?.length || 0;
          const lastActivity = transactions?.[0]?.created_at || profile.created_at;

          return {
            ...profile,
            stats: {
              totalRevenue,
              totalTransactions,
              lastActivity,
            },
          };
        })
      );

      setRouters(routersWithStats);
    } catch (error) {
      console.error('Error fetching routers:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateRouter = async () => {
    if (!newRouter.email || !newRouter.password || !newRouter.business_name) {
      toast.error('Please fill in email, password, and business name');
      return;
    }

    if (newRouter.password.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }

    setCreating(true);
    const loadingToast = toast.loading('Creating router account...');

    try {
      // Get admin session token
      const sessionToken = localStorage.getItem('admin_session');
      if (!sessionToken) {
        toast.dismiss(loadingToast);
        toast.error('Admin session not found. Please log in again.');
        return;
      }

      // Call API to create new router account
      const response = await fetch('/api/admin/routers/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${sessionToken}`,
        },
        body: JSON.stringify(newRouter),
      });

      const result = await response.json();

      toast.dismiss(loadingToast);

      if (!response.ok || result.error) {
        toast.error(result.error || 'Failed to create router account');
        return;
      }

      if (result.success) {
        toast.success(`Router "${newRouter.business_name}" created successfully!`);
        setShowCreateModal(false);
        setNewRouter({
          email: '',
          password: '',
          business_name: '',
          phone_number: '',
          portal_slug: '',
        });
        fetchRouters();
      } else {
        toast.error('Failed to create router account');
      }
    } catch (error) {
      toast.dismiss(loadingToast);
      console.error('Error creating router:', error);
      toast.error(error instanceof Error ? error.message : 'An unexpected error occurred');
    } finally {
      setCreating(false);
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
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2">Router Management</h1>
          <p className="text-gray-400">Manage all router accounts and their settings</p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="bg-primary hover:bg-green-600 text-white px-4 py-2 rounded-lg flex items-center space-x-2"
        >
          <Plus className="w-5 h-5" />
          <span>Add Router</span>
        </button>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-gray-800 rounded-xl p-6">
          <div className="flex items-center space-x-3">
            <div className="bg-blue-500/10 p-3 rounded-lg">
              <Wifi className="w-6 h-6 text-blue-500" />
            </div>
            <div>
              <p className="text-gray-400 text-sm">Total Routers</p>
              <p className="text-2xl font-bold text-white">{routers.length}</p>
            </div>
          </div>
        </div>

        <div className="bg-gray-800 rounded-xl p-6">
          <div className="flex items-center space-x-3">
            <div className="bg-green-500/10 p-3 rounded-lg">
              <Wifi className="w-6 h-6 text-green-500" />
            </div>
            <div>
              <p className="text-gray-400 text-sm">Active Routers</p>
              <p className="text-2xl font-bold text-white">
                {routers.filter(r => r.stats.totalTransactions > 0).length}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-gray-800 rounded-xl p-6">
          <div className="flex items-center space-x-3">
            <div className="bg-purple-500/10 p-3 rounded-lg">
              <DollarSign className="w-6 h-6 text-purple-500" />
            </div>
            <div>
              <p className="text-gray-400 text-sm">Total Revenue</p>
              <p className="text-2xl font-bold text-white">
                KSh {routers.reduce((sum, r) => sum + r.stats.totalRevenue, 0).toLocaleString()}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Routers Table */}
      <div className="bg-gray-800 rounded-xl overflow-hidden">
        <div className="p-6 border-b border-gray-700">
          <h2 className="text-xl font-bold text-white">All Routers</h2>
          <p className="text-gray-400 text-sm">Manage router accounts</p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-700">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Router Name</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Contact</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Portal</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Transactions</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Total Revenue</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Last Activity</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-700">
              {routers.map((router) => (
                <tr key={router.id} className="hover:bg-gray-700/50">
                  <td className="px-6 py-4 text-sm">
                    <div>
                      <p className="text-white font-medium">{router.business_name || 'Unnamed Router'}</p>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm">
                    <p className="text-white">{router.phone_number || 'Not set'}</p>
                  </td>
                  <td className="px-6 py-4 text-sm">
                    <p className="text-gray-300">{router.portal_slug || 'No portal'}</p>
                  </td>
                  <td className="px-6 py-4 text-sm text-white">{router.stats.totalTransactions}</td>
                  <td className="px-6 py-4 text-sm text-green-400 font-medium">
                    KSh {router.stats.totalRevenue.toLocaleString()}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-300">
                    {new Date(router.stats.lastActivity).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4 text-sm">
                    <button
                      onClick={() => {
                        setSelectedRouter(router);
                        setShowRouterModal(true);
                      }}
                      className="bg-gray-600 hover:bg-gray-500 text-white px-3 py-1 rounded text-xs flex items-center space-x-1"
                    >
                      <Eye className="w-3 h-3" />
                      <span>View</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Router Details Modal */}
      {showRouterModal && selectedRouter && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-gray-800 rounded-xl p-6 max-w-2xl w-full mx-4 max-h-[80vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-white">Router Details</h3>
              <button
                onClick={() => {
                  setShowRouterModal(false);
                  setSelectedRouter(null);
                }}
                className="text-gray-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Basic Info */}
              <div className="space-y-4">
                <h4 className="text-lg font-semibold text-white">Router Information</h4>
                <div className="space-y-3">
                  <div>
                    <label className="text-gray-400 text-sm">Router Name</label>
                    <p className="text-white">{selectedRouter.business_name || 'Not set'}</p>
                  </div>
                  <div>
                    <label className="text-gray-400 text-sm">Phone Number</label>
                    <p className="text-white">{selectedRouter.phone_number || 'Not set'}</p>
                  </div>
                  <div>
                    <label className="text-gray-400 text-sm">Portal Slug</label>
                    <p className="text-white">{selectedRouter.portal_slug || 'Not set'}</p>
                  </div>
                  <div>
                    <label className="text-gray-400 text-sm">Created</label>
                    <p className="text-white">{new Date(selectedRouter.created_at).toLocaleDateString()}</p>
                  </div>
                </div>
              </div>

              {/* Statistics */}
              <div className="space-y-4">
                <h4 className="text-lg font-semibold text-white">Statistics</h4>
                <div className="space-y-3">
                  <div className="bg-gray-700 rounded-lg p-4">
                    <p className="text-gray-400 text-sm">Total Transactions</p>
                    <p className="text-2xl font-bold text-white">{selectedRouter.stats.totalTransactions}</p>
                  </div>
                  <div className="bg-gray-700 rounded-lg p-4">
                    <p className="text-gray-400 text-sm">Total Revenue</p>
                    <p className="text-xl font-bold text-green-400">
                      KSh {selectedRouter.stats.totalRevenue.toLocaleString()}
                    </p>
                  </div>
                  <div className="bg-gray-700 rounded-lg p-4">
                    <p className="text-gray-400 text-sm">Last Activity</p>
                    <p className="text-sm text-white">
                      {new Date(selectedRouter.stats.lastActivity).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create Router Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-gray-800 rounded-xl p-6 max-w-md w-full mx-4">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-white">Add New Router</h3>
              <button
                onClick={() => setShowCreateModal(false)}
                className="text-gray-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-gray-400 text-sm mb-1">Email *</label>
                <input
                  type="email"
                  value={newRouter.email}
                  onChange={(e) => setNewRouter({ ...newRouter, email: e.target.value })}
                  placeholder="nairobicbdrouter@gmail.com"
                  className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-primary"
                />
              </div>
              <div>
                <label className="block text-gray-400 text-sm mb-1">Password *</label>
                <input
                  type="password"
                  value={newRouter.password}
                  onChange={(e) => setNewRouter({ ...newRouter, password: e.target.value })}
                  placeholder="Enter password"
                  className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-primary"
                />
              </div>
              <div>
                <label className="block text-gray-400 text-sm mb-1">Router Name *</label>
                <input
                  type="text"
                  value={newRouter.business_name}
                  onChange={(e) => setNewRouter({ ...newRouter, business_name: e.target.value })}
                  placeholder="Nairobi CBD Router"
                  className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-primary"
                />
              </div>
              <div>
                <label className="block text-gray-400 text-sm mb-1">Phone Number</label>
                <input
                  type="text"
                  value={newRouter.phone_number}
                  onChange={(e) => setNewRouter({ ...newRouter, phone_number: e.target.value })}
                  placeholder="254712345678"
                  className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-primary"
                />
              </div>
              <div>
                <label className="block text-gray-400 text-sm mb-1">Portal Slug</label>
                <input
                  type="text"
                  value={newRouter.portal_slug}
                  onChange={(e) => setNewRouter({ ...newRouter, portal_slug: e.target.value })}
                  placeholder="nairobi-cbd"
                  className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-primary"
                />
              </div>

              <button
                onClick={handleCreateRouter}
                disabled={creating}
                className="w-full bg-primary hover:bg-green-600 disabled:bg-gray-600 text-white font-semibold py-3 rounded-lg transition"
              >
                {creating ? 'Creating...' : 'Create Router Account'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
