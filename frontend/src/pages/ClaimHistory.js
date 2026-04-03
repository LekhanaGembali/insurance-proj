import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';
import { ArrowLeft, CheckCircle, XCircle, Clock } from 'lucide-react';
import { toast } from 'sonner';

const API_BASE = `${process.env.REACT_APP_BACKEND_URL}/api`;

function ClaimHistory() {
  const navigate = useNavigate();
  const { getAuthHeader } = useAuth();
  const [claims, setClaims] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchClaims();
  }, []);

  const fetchClaims = async () => {
    try {
      const response = await axios.get(`${API_BASE}/claims/me`, {
        headers: getAuthHeader()
      });
      setClaims(response.data);
    } catch (error) {
      toast.error('Failed to load claims');
    } finally {
      setLoading(false);
    }
  };

  const getStatusIcon = (status) => {
    switch(status) {
      case 'approved':
        return <CheckCircle className="w-5 h-5 text-green-600" />;
      case 'rejected':
        return <XCircle className="w-5 h-5 text-red-600" />;
      default:
        return <Clock className="w-5 h-5 text-yellow-600" />;
    }
  };

  const getStatusColor = (status) => {
    switch(status) {
      case 'approved':
        return 'bg-green-100 text-green-800';
      case 'rejected':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-yellow-100 text-yellow-800';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-lg text-slate-600">Loading claims...</div>
      </div>
    );
  }

  const totalPayout = claims
    .filter(c => c.status === 'approved')
    .reduce((sum, c) => sum + c.amount, 0);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Hero Section */}
      <div className="bg-gradient-to-br from-blue-600 to-blue-800 text-white py-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <button
            onClick={() => navigate('/dashboard')}
            className="flex items-center gap-2 text-white mb-6 hover:text-blue-100 transition-colors"
            data-testid="back-btn"
          >
            <ArrowLeft className="w-5 h-5" />
            <span className="font-medium">Back to Dashboard</span>
          </button>
          <h1 className="text-4xl font-bold mb-3">Claim History</h1>
          <p className="text-xl text-blue-100">Track all your income protection claims</p>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white rounded-xl shadow-lg p-6" data-testid="total-claims-card">
            <div className="text-sm text-slate-500 mb-1">Total Claims</div>
            <div className="text-3xl font-bold text-slate-900 font-mono">{claims.length}</div>
          </div>
          <div className="bg-white rounded-xl shadow-lg p-6" data-testid="approved-claims-card">
            <div className="text-sm text-slate-500 mb-1">Approved Claims</div>
            <div className="text-3xl font-bold text-green-600 font-mono">
              {claims.filter(c => c.status === 'approved').length}
            </div>
          </div>
          <div className="bg-white rounded-xl shadow-lg p-6" data-testid="total-payout-card">
            <div className="text-sm text-slate-500 mb-1">Total Payout</div>
            <div className="text-3xl font-bold text-slate-900 font-mono">₹{totalPayout}</div>
          </div>
        </div>

        {/* Claims List */}
        <div className="bg-white rounded-xl shadow-lg overflow-hidden" data-testid="claims-list">
          <div className="px-6 py-4 border-b border-slate-200 bg-slate-50">
            <h2 className="text-xl font-semibold text-slate-900">All Claims</h2>
          </div>
          
          {claims.length > 0 ? (
            <div className="divide-y divide-slate-100">
              {claims.map((claim) => (
                <div 
                  key={claim.id} 
                  className="p-6 hover:bg-slate-50 transition-colors"
                  data-testid={`claim-${claim.id}`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        {getStatusIcon(claim.status)}
                        <span className="text-lg font-semibold text-slate-900">
                          Claim #{claim.id.substring(0, 8).toUpperCase()}
                        </span>
                        <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold ${getStatusColor(claim.status)}`}>
                          {claim.status.toUpperCase()}
                        </span>
                      </div>
                      <div className="text-sm text-slate-600 space-y-1">
                        <div>Filed: {new Date(claim.created_at).toLocaleString()}</div>
                        {claim.payout_date && (
                          <div>Paid: {new Date(claim.payout_date).toLocaleString()}</div>
                        )}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-2xl font-bold text-slate-900 font-mono mb-1">
                        ₹{claim.amount}
                      </div>
                      {claim.status === 'approved' && (
                        <button
                          onClick={() => navigate('/payout-success', { state: { claim } })}
                          className="text-sm text-blue-600 hover:text-blue-700 font-medium"
                        >
                          View Receipt
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-12 text-center text-slate-500">
              <div className="text-lg mb-2">No claims yet</div>
              <p className="text-sm">Your approved claims will appear here</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default ClaimHistory;
