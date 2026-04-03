import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Users, Shield, AlertTriangle, DollarSign, CloudRain, AlertCircle, LogOut, Menu } from 'lucide-react';
import { toast } from 'sonner';

const API_BASE = `${process.env.REACT_APP_BACKEND_URL}/api`;

function AdminDashboard() {
  const { user, logout, getAuthHeader } = useAuth();
  const navigate = useNavigate();
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboard();
  }, []);

  const fetchDashboard = async () => {
    try {
      const response = await axios.get(`${API_BASE}/dashboard/admin`, {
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

  const { stats, recent_claims, recent_disruptions } = dashboardData || {};

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Top Navigation */}
      <nav className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-3">
              <Shield className="w-8 h-8 text-blue-600" />
              <h1 className="text-xl font-bold text-slate-900">InSureGig AI - Admin</h1>
            </div>
            <div className="flex items-center gap-4">
              <button
                onClick={() => navigate('/admin/disruptions')}
                className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-md transition-colors"
                data-testid="disruptions-nav-btn"
              >
                Disruptions
              </button>
              <button
                onClick={() => navigate('/admin/claims')}
                className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-md transition-colors"
                data-testid="claims-nav-btn"
              >
                Claims
              </button>
              <button
                onClick={handleLogout}
                className="flex items-center gap-2 px-3 py-2 text-slate-700 hover:bg-slate-100 rounded-md transition-colors"
                data-testid="admin-logout-btn"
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
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-slate-900 mb-2">Control Center</h2>
          <p className="text-slate-600">Monitor users, policies, disruptions, and claims</p>
        </div>

        {/* Key Metrics Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6 mb-8">
          <div className="bg-white border border-slate-200 rounded-lg p-6" data-testid="total-users-card">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500">Total Users</span>
              <Users className="w-5 h-5 text-blue-600" />
            </div>
            <div className="text-3xl sm:text-4xl font-semibold tracking-tighter text-slate-900 font-mono">
              {stats?.total_users || 0}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-6" data-testid="active-policies-card">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500">Active Policies</span>
              <Shield className="w-5 h-5 text-green-600" />
            </div>
            <div className="text-3xl sm:text-4xl font-semibold tracking-tighter text-slate-900 font-mono">
              {stats?.active_policies || 0}
            </div>
            <div className="mt-1 text-sm text-slate-600">of {stats?.total_policies || 0} total</div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-6" data-testid="active-disruptions-card">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500">Disruptions</span>
              <CloudRain className="w-5 h-5 text-red-600" />
            </div>
            <div className="text-3xl sm:text-4xl font-semibold tracking-tighter text-slate-900 font-mono">
              {stats?.active_disruptions || 0}
            </div>
            <div className="mt-1 text-sm text-slate-600">active now</div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-6" data-testid="fraud-alerts-card">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500">Fraud Alerts</span>
              <AlertTriangle className="w-5 h-5 text-amber-600" />
            </div>
            <div className="text-3xl sm:text-4xl font-semibold tracking-tighter text-slate-900 font-mono">
              {stats?.fraud_alerts || 0}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-6 md:col-span-2" data-testid="total-claims-card">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500">Total Claims</span>
              <AlertCircle className="w-5 h-5 text-blue-600" />
            </div>
            <div className="text-3xl sm:text-4xl font-semibold tracking-tighter text-slate-900 font-mono">
              {stats?.total_claims || 0}
            </div>
            <div className="mt-1 text-sm text-slate-600">
              {stats?.approved_claims || 0} approved
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-6 md:col-span-2" data-testid="total-payout-card">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500">Total Payout</span>
              <DollarSign className="w-5 h-5 text-green-600" />
            </div>
            <div className="text-3xl sm:text-4xl font-semibold tracking-tighter text-slate-900 font-mono">
              ₹{stats?.total_payout?.toFixed(2) || 0}
            </div>
          </div>
        </div>

        {/* Recent Activities */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Recent Claims */}
          <div className="bg-white border border-slate-200 rounded-lg p-6" data-testid="recent-claims-section">
            <h3 className="text-xl font-semibold text-slate-900 mb-4">Recent Claims</h3>
            {recent_claims && recent_claims.length > 0 ? (
              <div className="space-y-3">
                {recent_claims.map((claim) => (
                  <div key={claim.id} className="flex justify-between items-center py-3 border-b border-slate-100 last:border-0">
                    <div>
                      <div className="font-medium text-slate-900">User: {claim.user_id.substring(0, 8)}...</div>
                      <div className="text-sm text-slate-500">{new Date(claim.created_at).toLocaleString()}</div>
                    </div>
                    <div className="text-right">
                      <div className="font-semibold text-slate-900 font-mono">₹{claim.amount}</div>
                      <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                        claim.status === 'approved' ? 'bg-green-100 text-green-800' :
                        claim.status === 'rejected' ? 'bg-red-100 text-red-800' :
                        'bg-yellow-100 text-yellow-800'
                      }`}>
                        {claim.status.toUpperCase()}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-slate-500">No claims yet</div>
            )}
          </div>

          {/* Recent Disruptions */}
          <div className="bg-white border border-slate-200 rounded-lg p-6" data-testid="recent-disruptions-section">
            <h3 className="text-xl font-semibold text-slate-900 mb-4">Recent Disruptions</h3>
            {recent_disruptions && recent_disruptions.length > 0 ? (
              <div className="space-y-3">
                {recent_disruptions.map((disruption) => (
                  <div key={disruption.id} className="flex justify-between items-center py-3 border-b border-slate-100 last:border-0">
                    <div>
                      <div className="font-medium text-slate-900">
                        {disruption.city} - {disruption.type}
                      </div>
                      <div className="text-sm text-slate-500">{new Date(disruption.created_at).toLocaleString()}</div>
                    </div>
                    <div>
                      <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                        disruption.status === 'active' ? 'bg-red-100 text-red-800' : 'bg-slate-100 text-slate-800'
                      }`}>
                        {disruption.status.toUpperCase()}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-slate-500">No disruptions</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default AdminDashboard;
