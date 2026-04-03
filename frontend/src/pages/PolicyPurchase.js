import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { ArrowLeft, Shield, CheckCircle } from 'lucide-react';
import { toast } from 'sonner';

const API_BASE = `${process.env.REACT_APP_BACKEND_URL}/api`;

function PolicyPurchase() {
  const { user, getAuthHeader } = useAuth();
  const navigate = useNavigate();
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchPlans();
  }, []);

  const fetchPlans = async () => {
    try {
      const response = await axios.get(`${API_BASE}/policies/plans`, {
        headers: getAuthHeader()
      });
      setPlans(response.data);
    } catch (error) {
      toast.error('Failed to load plans');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectPlan = (plan) => {
    navigate('/risk-adjustment', { state: { plan } });
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-lg text-slate-600">Loading plans...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Hero Section */}
      <div className="bg-gradient-to-br from-blue-600 to-blue-800 text-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <button
            onClick={() => navigate('/dashboard')}
            className="flex items-center gap-2 text-white mb-6 hover:text-blue-100 transition-colors"
            data-testid="back-to-dashboard-btn"
          >
            <ArrowLeft className="w-5 h-5" />
            <span className="font-medium">Back to Dashboard</span>
          </button>
          <div className="flex items-center gap-3 mb-4">
            <Shield className="w-10 h-10" />
            <h1 className="text-4xl font-bold">InSureGig</h1>
          </div>
          <h2 className="text-3xl sm:text-4xl font-bold mb-3">Choose Your Protection Plan</h2>
          <p className="text-xl text-blue-100">Select a weekly insurance plan to protect your income</p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* City Info Banner */}
        <div className="mb-12 text-center">
          <div className="inline-flex items-center gap-3 px-6 py-3 bg-white rounded-xl shadow-md border border-blue-200">
            <span className="text-sm text-slate-600">Your city:</span>
            <span className="font-semibold text-blue-700 text-lg">{user?.city}</span>
            <span className="text-sm text-slate-500">| Risk factor: {plans[0]?.risk_multiplier?.toFixed(1)}x</span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-12" data-testid="policy-plans-grid">
          {plans.map((plan, index) => (
            <div
              key={index}
              className={`bg-white border-2 rounded-2xl p-8 hover:-translate-y-2 hover:shadow-2xl transition-all duration-300 ${
                plan.name === 'Standard' ? 'border-blue-500 shadow-xl' : 'border-slate-200 shadow-lg'
              }`}
              data-testid={`policy-plan-${plan.name.toLowerCase()}`}
            >
              {plan.name === 'Standard' && (
                <div className="inline-flex items-center px-3 py-1 bg-blue-600 text-white text-xs font-bold rounded-full mb-4">
                  MOST POPULAR
                </div>
              )}
              
              <div className="flex items-center gap-3 mb-6">
                <Shield className={`w-10 h-10 ${
                  plan.name === 'Basic' ? 'text-slate-500' :
                  plan.name === 'Standard' ? 'text-blue-600' :
                  'text-green-600'
                }`} />
                <h3 className="text-3xl font-bold text-slate-900">{plan.name}</h3>
              </div>

              <div className="mb-6">
                <div className="text-sm text-slate-500 mb-2">Base Weekly Premium</div>
                <div className="flex items-baseline gap-2">
                  <span className="text-5xl font-bold text-slate-900 font-mono">₹{plan.base_premium}</span>
                  <span className="text-slate-500 text-lg">/week</span>
                </div>
                <div className="mt-3 text-sm text-slate-600">
                  Coverage: <span className="font-bold text-slate-900 font-mono text-lg">₹{plan.coverage}</span>
                </div>
              </div>

              <div className="space-y-3 mb-8">
                <div className="flex items-center gap-2 text-slate-600">
                  <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0" />
                  <span className="text-sm">7-day coverage period</span>
                </div>
                <div className="flex items-center gap-2 text-slate-600">
                  <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0" />
                  <span className="text-sm">Automatic claim processing</span>
                </div>
                <div className="flex items-center gap-2 text-slate-600">
                  <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0" />
                  <span className="text-sm">Instant payout approval</span>
                </div>
                <div className="flex items-center gap-2 text-slate-600">
                  <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0" />
                  <span className="text-sm">All disruption types</span>
                </div>
              </div>

              <button
                onClick={() => handleSelectPlan(plan)}
                className={`w-full rounded-xl px-4 py-4 font-bold text-lg transition-all focus:ring-2 focus:outline-none ${
                  plan.name === 'Standard'
                    ? 'bg-blue-600 text-white hover:bg-blue-700 focus:ring-blue-300 shadow-lg'
                    : 'bg-slate-100 text-slate-900 hover:bg-slate-200 focus:ring-slate-300'
                }`}
                data-testid={`purchase-${plan.name.toLowerCase()}-btn`}
              >
                Select {plan.name}
              </button>
            </div>
          ))}
        </div>

        {/* How It Works */}
        <div className="bg-white rounded-2xl shadow-lg p-8">
          <h3 className="text-2xl font-bold text-slate-900 mb-8 text-center">How It Works</h3>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div className="text-center">
              <div className="w-16 h-16 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-4 font-bold text-2xl">1</div>
              <h4 className="font-bold text-slate-900 mb-2 text-lg">Choose Plan</h4>
              <p className="text-sm text-slate-600">Select coverage that fits your needs</p>
            </div>
            <div className="text-center">
              <div className="w-16 h-16 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-4 font-bold text-2xl">2</div>
              <h4 className="font-bold text-slate-900 mb-2 text-lg">We Monitor</h4>
              <p className="text-sm text-slate-600">Track disruptions in your city 24/7</p>
            </div>
            <div className="text-center">
              <div className="w-16 h-16 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-4 font-bold text-2xl">3</div>
              <h4 className="font-bold text-slate-900 mb-2 text-lg">Auto Trigger</h4>
              <p className="text-sm text-slate-600">Claims created automatically when disruption occurs</p>
            </div>
            <div className="text-center">
              <div className="w-16 h-16 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-4 font-bold text-2xl">4</div>
              <h4 className="font-bold text-slate-900 mb-2 text-lg">Get Paid</h4>
              <p className="text-sm text-slate-600">Instant payout to your account</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default PolicyPurchase;
