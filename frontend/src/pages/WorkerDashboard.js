import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { ShieldCheck, TrendingUp, AlertCircle, CloudRain, LogOut, User, CreditCard } from 'lucide-react';
import { toast } from 'sonner';

const API_BASE = `${process.env.REACT_APP_BACKEND_URL}/api`;

function WorkerDashboard() {
  const { user, logout, getAuthHeader } = useAuth();
  const navigate = useNavigate();
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboard();
  }, []);

  const fetchDashboard = async () => {
    try {
      const response = await axios.get(`${API_BASE}/dashboard/worker`, {
        headers: getAuthHeader()
      });
      setDashboardData(response.data);
    } catch (error) {
      toast.error('Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    logout();
    toast.success('Logged out successfully');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-lg text-slate-600">Loading dashboard...</div>
      </div>
    );
  }

  const { active_policy, total_claims, total_payout, active_disruptions, recent_claims } = dashboardData || {};

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Top Navigation */}
      <nav className="bg-gradient-to-r from-blue-600 to-blue-800 text-white shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-3">
              <ShieldCheck className="w-8 h-8" />
              <h1 className="text-xl font-bold">InSureGig AI</h1>
            </div>
            <div className="flex items-center gap-4">
              <button
                onClick={() => navigate('/weather-alert')}
                className="flex items-center gap-2 px-3 py-2 hover:bg-blue-700 rounded-md transition-colors"
                data-testid="weather-alert-nav-btn"
              >
                <CloudRain className="w-4 h-4" />
                <span className="text-sm font-medium">Alerts</span>
              </button>
              <button
                onClick={() => navigate('/claim-history')}
                className="flex items-center gap-2 px-3 py-2 hover:bg-blue-700 rounded-md transition-colors"
                data-testid="claim-history-nav-btn"
              >
                <CreditCard className="w-4 h-4" />
                <span className="text-sm font-medium">Claims</span>
              </button>
              <button
                onClick={() => navigate('/profile')}
                className="flex items-center gap-2 px-3 py-2 hover:bg-blue-700 rounded-md transition-colors"
                data-testid="profile-nav-btn"
              >
                <User className="w-4 h-4" />
                <span className="text-sm font-medium">Profile</span>
              </button>
              <button
                onClick={handleLogout}
                className="flex items-center gap-2 px-3 py-2 hover:bg-blue-700 rounded-md transition-colors"
                data-testid="logout-btn"
              >
                <LogOut className="w-4 h-4" />
                <span className="text-sm font-medium">Logout</span>
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Dashboard Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome Section */}
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-slate-900 mb-2">Welcome back, {user?.name}!</h2>
          <p className="text-slate-600">Here's your income protection overview</p>
        </div>

        {/* Key Metrics */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <div className="bg-white border border-slate-200 rounded-lg p-6" data-testid="policy-status-card">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-slate-500 uppercase tracking-wider">Policy Status</span>
              <ShieldCheck className={`w-5 h-5 ${active_policy ? 'text-green-600' : 'text-slate-400'}`} />
            </div>
            <div className="text-3xl font-semibold text-slate-900 font-mono">
              {active_policy ? 'Active' : 'Inactive'}
            </div>
            {active_policy && (
              <div className="mt-2 text-sm text-slate-600">
                Coverage: ₹{active_policy.coverage}
              </div>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-6" data-testid="total-claims-card">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-slate-500 uppercase tracking-wider">Total Claims</span>
              <CreditCard className="w-5 h-5 text-blue-600" />
            </div>
            <div className="text-3xl font-semibold text-slate-900 font-mono">{total_claims || 0}</div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-6" data-testid="total-payout-card">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-slate-500 uppercase tracking-wider">Total Payout</span>
              <TrendingUp className="w-5 h-5 text-green-600" />
            </div>
            <div className="text-3xl font-semibold text-slate-900 font-mono">₹{total_payout || 0}</div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-6" data-testid="disruptions-card">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-slate-500 uppercase tracking-wider">Active Disruptions</span>
              <AlertCircle className={`w-5 h-5 ${active_disruptions > 0 ? 'text-red-600' : 'text-slate-400'}`} />
            </div>
            <div className="text-3xl font-semibold text-slate-900 font-mono">{active_disruptions || 0}</div>
            <div className="mt-2 text-sm text-slate-600">In {user?.city}</div>
          </div>
        </div>

        {/* Policy Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <div className="bg-white border border-slate-200 rounded-lg p-6" data-testid="policy-details-section">
            <h3 className="text-xl font-semibold text-slate-900 mb-4">Your Policy</h3>
            {active_policy ? (
              <div className="space-y-3">
                <div className="flex justify-between items-center pb-3 border-b border-slate-100">
                  <span className="text-slate-600">Plan</span>
                  <span className="font-semibold text-slate-900">{active_policy.plan_name}</span>
                </div>
                <div className="flex justify-between items-center pb-3 border-b border-slate-100">
                  <span className="text-slate-600">Premium</span>
                  <span className="font-semibold text-slate-900 font-mono">₹{active_policy.premium}</span>
                </div>
                <div className="flex justify-between items-center pb-3 border-b border-slate-100">
                  <span className="text-slate-600">Coverage</span>
                  <span className="font-semibold text-slate-900 font-mono">₹{active_policy.coverage}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-600">Valid Until</span>
                  <span className="font-semibold text-slate-900">
                    {new Date(active_policy.end_date).toLocaleDateString()}
                  </span>
                </div>
              </div>
            ) : (
              <div className="text-center py-8">
                <AlertCircle className="w-12 h-12 text-slate-400 mx-auto mb-3" />
                <p className="text-slate-600 mb-4">You don't have an active policy</p>
                <button
                  onClick={() => navigate('/policies')}
                  className="bg-blue-600 text-white rounded-md px-6 py-2 hover:bg-blue-700 transition-colors"
                  data-testid="buy-policy-btn"
                >
                  Buy Policy Now
                </button>
              </div>
            )}
          </div>

          {/* Worker Info */}
          <div className="bg-white border border-slate-200 rounded-lg p-6" data-testid="worker-info-section">
            <h3 className="text-xl font-semibold text-slate-900 mb-4">Worker Information</h3>
            <div className="space-y-3">
              <div className="flex justify-between items-center pb-3 border-b border-slate-100">
                <span className="text-slate-600">City</span>
                <span className="font-semibold text-slate-900">{user?.city}</span>
              </div>
              <div className="flex justify-between items-center pb-3 border-b border-slate-100">
                <span className="text-slate-600">Platform</span>
                <span className="font-semibold text-slate-900">{user?.platform}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-600">Avg. Weekly Income</span>
                <span className="font-semibold text-slate-900 font-mono">₹{user?.average_income}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Recent Claims */}
        <div className="bg-white border border-slate-200 rounded-lg p-6" data-testid="recent-claims-section">
          <h3 className="text-xl font-semibold text-slate-900 mb-4">Recent Claims</h3>
          {recent_claims && recent_claims.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-xs uppercase tracking-wider text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="pb-3">Date</th>
                    <th className="pb-3">Amount</th>
                    <th className="pb-3">Status</th>
                  </tr>
                </thead>
                <tbody className="text-slate-600">
                  {recent_claims.map((claim) => (
                    <tr key={claim.id} className="border-b border-slate-100">
                      <td className="py-3">{new Date(claim.created_at).toLocaleDateString()}</td>
                      <td className="py-3 font-mono font-semibold">₹{claim.amount}</td>
                      <td className="py-3">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                          claim.status === 'approved' ? 'bg-green-100 text-green-800' :
                          claim.status === 'rejected' ? 'bg-red-100 text-red-800' :
                          'bg-yellow-100 text-yellow-800'
                        }`}>
                          {claim.status.toUpperCase()}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-8 text-slate-500">
              No claims yet
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default WorkerDashboard;
