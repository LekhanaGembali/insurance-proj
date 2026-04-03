import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';
import { Shield, TrendingUp, AlertCircle, CheckCircle, ArrowRight } from 'lucide-react';
import { toast } from 'sonner';

const API_BASE = `${process.env.REACT_APP_BACKEND_URL}/api`;

function RiskAdjustment() {
  const navigate = useNavigate();
  const location = useLocation();
  const { getAuthHeader, user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [riskData, setRiskData] = useState(null);
  const [purchasing, setPurchasing] = useState(false);

  const selectedPlan = location.state?.plan;

  useEffect(() => {
    if (!selectedPlan) {
      navigate('/policies');
      return;
    }
    calculateRisk();
  }, []);

  const calculateRisk = async () => {
    try {
      const response = await axios.post(
        `${API_BASE}/risk/calculate`,
        { base_premium: selectedPlan.base_premium },
        { headers: getAuthHeader() }
      );
      setRiskData(response.data);
    } catch (error) {
      toast.error('Failed to calculate risk');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmPurchase = async () => {
    setPurchasing(true);
    try {
      await axios.post(
        `${API_BASE}/policies`,
        {
          plan_name: selectedPlan.name,
          premium: riskData.final_premium,
          coverage: selectedPlan.coverage
        },
        { headers: getAuthHeader() }
      );
      toast.success('Policy purchased successfully!');
      navigate('/dashboard');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to purchase policy');
    } finally {
      setPurchasing(false);
    }
  };

  if (loading || !riskData) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-lg text-slate-600">Calculating your risk...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Hero Section */}
      <div className="bg-gradient-to-br from-blue-600 to-blue-800 text-white py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 mb-4">
            <Shield className="w-10 h-10" />
            <h1 className="text-4xl font-bold">InSureGig</h1>
          </div>
          <h2 className="text-3xl font-bold mb-3">Your Personalized Premium</h2>
          <p className="text-xl text-blue-100">Based on your location and risk profile</p>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Selected Plan Card */}
        <div className="bg-white rounded-2xl shadow-lg p-8 mb-8" data-testid="selected-plan-card">
          <div className="flex justify-between items-start mb-6">
            <div>
              <h3 className="text-2xl font-bold text-slate-900 mb-2">{selectedPlan.name} Plan</h3>
              <p className="text-slate-600">Base Coverage: ₹{selectedPlan.coverage}</p>
            </div>
            <div className="text-right">
              <div className="text-sm text-slate-500 mb-1">Base Premium</div>
              <div className="text-3xl font-bold text-slate-900 font-mono">₹{selectedPlan.base_premium}</div>
              <div className="text-sm text-slate-500">/week</div>
            </div>
          </div>
        </div>

        {/* Risk Adjustments Card */}
        <div className="bg-white rounded-2xl shadow-lg p-8 mb-8" data-testid="risk-adjustments-card">
          <h3 className="text-xl font-bold text-slate-900 mb-6 flex items-center gap-2">
            <AlertCircle className="w-6 h-6 text-blue-600" />
            Risk Adjustments
          </h3>
          
          <div className="space-y-4 mb-8">
            {riskData.adjustments.map((adj, index) => (
              <div 
                key={index}
                className="flex justify-between items-center py-4 px-5 rounded-lg bg-slate-50 border border-slate-200"
                data-testid={`adjustment-${index}`}
              >
                <div>
                  <div className="font-semibold text-slate-900">{adj.type}</div>
                  <div className="text-sm text-slate-600">{adj.reason}</div>
                </div>
                <div className={`text-xl font-bold font-mono ${
                  adj.amount > 0 ? 'text-orange-600' : 'text-green-600'
                }`}>
                  {adj.amount > 0 ? '+' : ''}₹{adj.amount}
                </div>
              </div>
            ))}
          </div>

          {riskData.adjustments.length === 0 && (
            <div className="text-center py-8 text-slate-500">
              No additional risk adjustments for your area
            </div>
          )}
        </div>

        {/* Final Premium Card */}
        <div className="bg-gradient-to-br from-blue-600 to-blue-800 text-white rounded-2xl shadow-2xl p-8 mb-8" data-testid="final-premium-card">
          <div className="text-center">
            <div className="text-sm uppercase tracking-wider text-blue-200 mb-2">Your Weekly Premium</div>
            <div className="text-6xl font-bold mb-4 font-mono">₹{riskData.final_premium}</div>
            <div className="text-lg text-blue-100 mb-8">
              Protecting ₹{selectedPlan.coverage} of your weekly income
            </div>
            
            <div className="flex justify-center gap-6 mb-8">
              <div className="text-center">
                <div className="text-2xl font-bold">{user?.city}</div>
                <div className="text-sm text-blue-200">Your City</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold">{riskData.risk_multiplier.toFixed(1)}x</div>
                <div className="text-sm text-blue-200">Risk Factor</div>
              </div>
            </div>

            <button
              onClick={handleConfirmPurchase}
              disabled={purchasing}
              className="w-full max-w-md mx-auto bg-white text-blue-600 font-bold py-4 px-8 rounded-xl hover:bg-blue-50 transition-all shadow-lg flex items-center justify-center gap-2 disabled:opacity-50"
              data-testid="confirm-purchase-btn"
            >
              {purchasing ? 'Processing...' : 'Confirm & Purchase'}
              <ArrowRight className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Benefits List */}
        <div className="bg-white rounded-2xl shadow-lg p-8">
          <h3 className="text-lg font-bold text-slate-900 mb-4">What's Included</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex items-center gap-3">
              <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0" />
              <span className="text-slate-700">7-day coverage period</span>
            </div>
            <div className="flex items-center gap-3">
              <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0" />
              <span className="text-slate-700">Automatic claim processing</span>
            </div>
            <div className="flex items-center gap-3">
              <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0" />
              <span className="text-slate-700">Instant payout approval</span>
            </div>
            <div className="flex items-center gap-3">
              <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0" />
              <span className="text-slate-700">All disruption types covered</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default RiskAdjustment;
