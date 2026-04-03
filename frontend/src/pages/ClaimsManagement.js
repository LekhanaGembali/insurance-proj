import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { ArrowLeft, AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';

const API_BASE = `${process.env.REACT_APP_BACKEND_URL}/api`;

function ClaimsManagement() {
  const { getAuthHeader } = useAuth();
  const navigate = useNavigate();
  const [claims, setClaims] = useState([]);
  const [fraudAlerts, setFraudAlerts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [claimsRes, fraudRes] = await Promise.all([
        axios.get(`${API_BASE}/claims`, { headers: getAuthHeader() }),
        axios.get(`${API_BASE}/fraud-alerts`, { headers: getAuthHeader() })
      ]);
      setClaims(claimsRes.data);
      setFraudAlerts(fraudRes.data);
    } catch (error) {
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-lg text-slate-600">Loading claims...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center h-16">
            <button
              onClick={() => navigate('/admin')}
              className="flex items-center gap-2 text-slate-700 hover:text-slate-900"
              data-testid="back-to-admin-btn"
            >
              <ArrowLeft className="w-5 h-5" />
              <span className="font-medium">Back to Dashboard</span>
            </button>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-slate-900 mb-2">Claims & Fraud Management</h2>
          <p className="text-slate-600">Monitor all claims and fraud alerts</p>
        </div>

        {/* Fraud Alerts */}
        {fraudAlerts.length > 0 && (
          <div className="bg-white border border-amber-200 rounded-lg p-6 mb-8" data-testid="fraud-alerts-section">
            <div className="flex items-center gap-2 mb-4">
              <AlertTriangle className="w-5 h-5 text-amber-600" />
              <h3 className="text-xl font-semibold text-slate-900">Fraud Alerts</h3>
            </div>
            <div className="space-y-3">
              {fraudAlerts.map((alert) => (
                <div key={alert.id} className="flex justify-between items-center py-3 border-b border-amber-100 last:border-0">
                  <div>
                    <div className="font-medium text-slate-900">User: {alert.user_id.substring(0, 8)}...</div>
                    <div className="text-sm text-slate-600">{alert.reason}</div>
                    <div className="text-xs text-slate-500 mt-1">{new Date(alert.created_at).toLocaleString()}</div>
                  </div>
                  <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-amber-100 text-amber-800">
                    FRAUD
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* All Claims */}
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden" data-testid="claims-list">
          <div className="px-6 py-4 border-b border-slate-200 bg-slate-50">
            <h3 className="text-lg font-semibold text-slate-900">All Claims</h3>
          </div>
          {claims.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-slate-600">
                <thead className="text-xs uppercase tracking-wider text-slate-500 border-b border-slate-200 bg-slate-50">
                  <tr>
                    <th className="px-6 py-4">User ID</th>
                    <th className="px-6 py-4">Amount</th>
                    <th className="px-6 py-4">Status</th>
                    <th className="px-6 py-4">Created</th>
                    <th className="px-6 py-4">Payout Date</th>
                  </tr>
                </thead>
                <tbody>
                  {claims.map((claim) => (
                    <tr key={claim.id} className="border-b border-slate-100 hover:bg-slate-50">
                      <td className="px-6 py-4 font-mono text-xs">{claim.user_id.substring(0, 12)}...</td>
                      <td className="px-6 py-4 font-semibold font-mono text-slate-900">₹{claim.amount}</td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                          claim.status === 'approved' ? 'bg-green-100 text-green-800' :
                          claim.status === 'rejected' ? 'bg-red-100 text-red-800' :
                          'bg-yellow-100 text-yellow-800'
                        }`}>
                          {claim.status.toUpperCase()}
                        </span>
                      </td>
                      <td className="px-6 py-4">{new Date(claim.created_at).toLocaleString()}</td>
                      <td className="px-6 py-4">
                        {claim.payout_date ? new Date(claim.payout_date).toLocaleString() : '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-12 text-slate-500">
              No claims yet
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default ClaimsManagement;
