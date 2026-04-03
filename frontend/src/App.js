import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from '@/components/ui/sonner';
import './App.css';

// Pages
import LandingPage from './pages/LandingPage';
import WorkerDashboard from './pages/WorkerDashboard';
import WorkerProfile from './pages/WorkerProfile';
import PolicyPurchase from './pages/PolicyPurchase';
import RiskAdjustment from './pages/RiskAdjustment';
import WeatherAlert from './pages/WeatherAlert';
import PayoutSuccess from './pages/PayoutSuccess';
import ClaimHistory from './pages/ClaimHistory';
import AdminDashboard from './pages/AdminDashboard';
import DisruptionManagement from './pages/DisruptionManagement';
import ClaimsManagement from './pages/ClaimsManagement';

// Context
import { AuthProvider, useAuth } from './context/AuthContext';

function PrivateRoute({ children, requireAdmin = false }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-lg text-slate-600">Loading...</div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/" />;
  }

  if (requireAdmin && user.role !== 'admin') {
    return <Navigate to="/dashboard" />;
  }

  return children;
}

function AppRoutes() {
  const { user } = useAuth();

  return (
    <Routes>
      <Route path="/" element={user ? <Navigate to={user.role === 'admin' ? '/admin' : '/dashboard'} /> : <LandingPage />} />
      
      {/* Worker Routes */}
      <Route
        path="/dashboard"
        element={
          <PrivateRoute>
            <WorkerDashboard />
          </PrivateRoute>
        }
      />
      <Route
        path="/profile"
        element={
          <PrivateRoute>
            <WorkerProfile />
          </PrivateRoute>
        }
      />
      <Route
        path="/policies"
        element={
          <PrivateRoute>
            <PolicyPurchase />
          </PrivateRoute>
        }
      />
      <Route
        path="/risk-adjustment"
        element={
          <PrivateRoute>
            <RiskAdjustment />
          </PrivateRoute>
        }
      />
      <Route
        path="/weather-alert"
        element={
          <PrivateRoute>
            <WeatherAlert />
          </PrivateRoute>
        }
      />
      <Route
        path="/payout-success"
        element={
          <PrivateRoute>
            <PayoutSuccess />
          </PrivateRoute>
        }
      />
      <Route
        path="/claim-history"
        element={
          <PrivateRoute>
            <ClaimHistory />
          </PrivateRoute>
        }
      />
      
      {/* Admin Routes */}
      <Route
        path="/admin"
        element={
          <PrivateRoute requireAdmin={true}>
            <AdminDashboard />
          </PrivateRoute>
        }
      />
      <Route
        path="/admin/disruptions"
        element={
          <PrivateRoute requireAdmin={true}>
            <DisruptionManagement />
          </PrivateRoute>
        }
      />
      <Route
        path="/admin/claims"
        element={
          <PrivateRoute requireAdmin={true}>
            <ClaimsManagement />
          </PrivateRoute>
        }
      />
    </Routes>
  );
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="App">
          <AppRoutes />
          <Toaster position="top-right" />
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
