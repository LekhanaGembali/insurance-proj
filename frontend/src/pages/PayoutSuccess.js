import React, { useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { CheckCircle, Download, Home } from 'lucide-react';
import confetti from 'canvas-confetti';

function PayoutSuccess() {
  const navigate = useNavigate();
  const location = useLocation();
  const claim = location.state?.claim;

  useEffect(() => {
    if (!claim) {
      navigate('/dashboard');
      return;
    }

    // Trigger confetti animation
    confetti({
      particleCount: 100,
      spread: 70,
      origin: { y: 0.6 }
    });
  }, [claim]);

  if (!claim) return null;

  const transactionId = claim.id?.substring(0, 16).toUpperCase() || 'TXN' + Date.now();
  const payoutDate = new Date(claim.payout_date || claim.created_at);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Hero Section */}
      <div className="bg-gradient-to-br from-green-600 to-green-800 text-white py-12">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-4xl font-bold mb-3">InSureGig</h1>
          <p className="text-xl text-green-100">Income Protection Payout</p>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Success Card */}
        <div className="bg-white rounded-2xl shadow-2xl p-12 text-center mb-8" data-testid="payout-success-card">
          {/* Success Icon */}
          <div className="mb-6 flex justify-center">
            <div className="w-24 h-24 bg-green-100 rounded-full flex items-center justify-center">
              <CheckCircle className="w-16 h-16 text-green-600" />
            </div>
          </div>

          {/* Title */}
          <h2 className="text-4xl font-bold text-slate-900 mb-6">
            Payout Successful!
          </h2>

          {/* Amount */}
          <div className="mb-8">
            <div className="text-sm text-slate-500 mb-2">Amount Credited</div>
            <div className="text-6xl font-bold text-green-600 font-mono mb-4">
              ₹{claim.amount}
            </div>
            <p className="text-lg text-slate-600">
              Your claim has been processed and the amount has been credited to your account
            </p>
          </div>

          {/* Transaction Details */}
          <div className="bg-slate-50 rounded-xl p-6 mb-8 text-left">
            <h3 className="font-semibold text-slate-900 mb-4">Transaction Details</h3>
            <div className="space-y-3">
              <div className="flex justify-between items-center py-2 border-b border-slate-200">
                <span className="text-slate-600">Transaction ID</span>
                <span className="font-mono font-semibold text-slate-900">{transactionId}</span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-slate-200">
                <span className="text-slate-600">Date</span>
                <span className="font-semibold text-slate-900">{payoutDate.toLocaleDateString()}</span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-slate-200">
                <span className="text-slate-600">Time</span>
                <span className="font-semibold text-slate-900">{payoutDate.toLocaleTimeString()}</span>
              </div>
              <div className="flex justify-between items-center py-2">
                <span className="text-slate-600">Status</span>
                <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-semibold bg-green-100 text-green-800">
                  <CheckCircle className="w-4 h-4 mr-1" />
                  COMPLETED
                </span>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-4">
            <button
              onClick={() => navigate('/dashboard')}
              className="flex-1 bg-blue-600 text-white font-semibold py-4 rounded-xl hover:bg-blue-700 transition-colors flex items-center justify-center gap-2"
              data-testid="back-to-dashboard-btn"
            >
              <Home className="w-5 h-5" />
              Back to Dashboard
            </button>
            <button
              onClick={() => navigate('/claim-history')}
              className="flex-1 bg-slate-100 text-slate-900 font-semibold py-4 rounded-xl hover:bg-slate-200 transition-colors flex items-center justify-center gap-2"
              data-testid="view-history-btn"
            >
              View All Claims
            </button>
          </div>
        </div>

        {/* Info Banner */}
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-6 text-center">
          <p className="text-slate-700 leading-relaxed">
            <strong className="text-blue-800">Thank you for using InSureGig!</strong><br />
            We're committed to protecting your income during disruptions. Stay safe!
          </p>
        </div>
      </div>
    </div>
  );
}

export default PayoutSuccess;
