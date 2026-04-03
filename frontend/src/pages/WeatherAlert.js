import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';
import { CloudRain, AlertTriangle, CheckCircle2, Clock, ArrowRight } from 'lucide-react';
import { toast } from 'sonner';

const API_BASE = `${process.env.REACT_APP_BACKEND_URL}/api`;

function WeatherAlert() {
  const navigate = useNavigate();
  const { getAuthHeader, user } = useAuth();
  const [disruptions, setDisruptions] = useState([]);
  const [myClaims, setMyClaims] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [disruptionsRes, claimsRes] = await Promise.all([
        axios.get(`${API_BASE}/disruptions`, { headers: getAuthHeader() }),
        axios.get(`${API_BASE}/claims/me`, { headers: getAuthHeader() })
      ]);
      
      // Filter disruptions for user's city
      const cityDisruptions = disruptionsRes.data.filter(
        d => d.city.toLowerCase() === user.city.toLowerCase() && d.status === 'active'
      );
      setDisruptions(cityDisruptions);
      setMyClaims(claimsRes.data);
    } catch (error) {
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const getDisruptionIcon = (type) => {
    switch(type) {
      case 'rain': return <CloudRain className="w-24 h-24 text-blue-600" />;
      case 'heat': return <AlertTriangle className="w-24 h-24 text-orange-600" />;
      case 'pollution': return <AlertTriangle className="w-24 h-24 text-red-600" />;
      default: return <AlertTriangle className="w-24 h-24 text-yellow-600" />;
    }
  };

  const getDisruptionTitle = (type) => {
    const titles = {
      rain: 'Heavy Rainfall Detected',
      heat: 'Extreme Heat Alert',
      pollution: 'Severe Pollution Alert',
      curfew: 'Curfew Alert',
      zone_closure: 'Zone Closure Alert'
    };
    return titles[type] || 'Weather Alert';
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-lg text-slate-600">Loading...</div>
      </div>
    );
  }

  const activeDisruption = disruptions[0];
  const latestClaim = myClaims[0];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Hero Section */}
      <div className="bg-gradient-to-br from-blue-600 to-blue-800 text-white py-12">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-4xl font-bold mb-3">InSureGig</h1>
          <p className="text-xl text-blue-100">Weather & Disruption Monitoring</p>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {activeDisruption ? (
          <>
            {/* Weather Alert Card */}
            <div className="bg-white rounded-2xl shadow-2xl p-12 mb-8 text-center" data-testid="weather-alert-card">
              <div className="mb-6 flex justify-center">
                {getDisruptionIcon(activeDisruption.type)}
              </div>
              
              <h2 className="text-3xl font-bold text-slate-900 mb-3">
                {getDisruptionTitle(activeDisruption.type)}
              </h2>
              
              <p className="text-lg text-slate-600 mb-8">
                {activeDisruption.severity.charAt(0).toUpperCase() + activeDisruption.severity.slice(1)} severity disruption detected in {activeDisruption.city}
              </p>

              {latestClaim && (
                <div className="inline-flex items-center gap-2 px-6 py-3 bg-green-100 text-green-800 rounded-full font-semibold">
                  <CheckCircle2 className="w-5 h-5" />
                  Estimated Income Loss: ₹{latestClaim.amount}
                </div>
              )}
            </div>

            {/* Auto-Claim Status */}
            {latestClaim && (
              <div className="bg-gradient-to-br from-green-50 to-green-100 border-2 border-green-200 rounded-2xl p-8 mb-8" data-testid="auto-claim-status">
                <div className="flex items-start gap-4 mb-6">
                  <div className="bg-green-500 text-white p-3 rounded-full">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                  <div className="flex-1">
                    <h3 className="text-2xl font-bold text-slate-900 mb-2">Auto-Claim Activated</h3>
                    <p className="text-slate-700 leading-relaxed">
                      We detected adverse weather conditions in your area and are processing your claim automatically. No action needed from your side.
                    </p>
                  </div>
                </div>

                {/* Progress Steps */}
                <div className="space-y-4">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 bg-green-500 text-white rounded-full flex items-center justify-center font-bold">✓</div>
                    <div className="flex-1">
                      <div className="font-semibold text-slate-900">Disruption Detected</div>
                      <div className="text-sm text-slate-600">Weather alert triggered</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 bg-green-500 text-white rounded-full flex items-center justify-center font-bold">✓</div>
                    <div className="flex-1">
                      <div className="font-semibold text-slate-900">Policy Verified</div>
                      <div className="text-sm text-slate-600">Active coverage confirmed</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 bg-green-500 text-white rounded-full flex items-center justify-center font-bold">✓</div>
                    <div className="flex-1">
                      <div className="font-semibold text-slate-900">Claim Approved</div>
                      <div className="text-sm text-slate-600">Ready for payout</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 bg-green-500 text-white rounded-full flex items-center justify-center font-bold">100%</div>
                    <div className="flex-1">
                      <div className="font-semibold text-slate-900">Processing Complete</div>
                      <div className="text-sm text-slate-600">Payout initiated</div>
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => navigate('/payout-success', { state: { claim: latestClaim } })}
                  className="w-full mt-8 bg-green-600 text-white font-bold py-4 rounded-xl hover:bg-green-700 transition-all flex items-center justify-center gap-2"
                  data-testid="view-payout-btn"
                >
                  View Payout Details
                  <ArrowRight className="w-5 h-5" />
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
            <div className="mb-6">
              <CheckCircle2 className="w-24 h-24 text-green-500 mx-auto" />
            </div>
            <h2 className="text-3xl font-bold text-slate-900 mb-3">All Clear!</h2>
            <p className="text-lg text-slate-600 mb-8">
              No active disruptions in {user?.city}. We're continuously monitoring conditions to protect your income.
            </p>
            <button
              onClick={() => navigate('/dashboard')}
              className="bg-blue-600 text-white font-semibold py-3 px-8 rounded-xl hover:bg-blue-700 transition-colors"
            >
              Back to Dashboard
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default WeatherAlert;
