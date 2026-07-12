import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import ErrorBoundary from '../components/ErrorBoundary';

// Public pages
import LandingPage from '../pages/LandingPage';
import Login from '../pages/Login';
import Register from '../pages/Register';
import ForgotPassword from '../pages/ForgotPassword';
import OTPVerify from '../pages/OTPVerify';
import ResetPassword from '../pages/ResetPassword';

// Protected layout & pages
import ProtectedRoute from './ProtectedRoute';
import DashboardLayout from '../layouts/DashboardLayout';
import Dashboard from '../pages/Dashboard';
import Assessment from '../pages/Assessment';
import History from '../pages/History';
import Reports from '../pages/Reports';
import Profile from '../pages/Profile';
import Settings from '../pages/Settings';
import AptitudeAssessment from '../pages/AptitudeAssessment';
import TechnicalInterview from '../pages/TechnicalInterview';
import BehavioralInterview from '../pages/BehavioralInterview';
import RecruiterDashboard from '../pages/RecruiterDashboard';
import CareerCoach from '../pages/CareerCoach';

const AppRoutes = () => {
  const { isAuthenticated } = useAuth();

  return (
    <Routes>
      {/* Public Routes */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={!isAuthenticated ? <Login /> : <Navigate to="/dashboard" replace />} />
      <Route path="/register" element={!isAuthenticated ? <Register /> : <Navigate to="/dashboard" replace />} />
      <Route path="/forgot-password" element={!isAuthenticated ? <ForgotPassword /> : <Navigate to="/dashboard" replace />} />
      <Route path="/otp-verify" element={!isAuthenticated ? <OTPVerify /> : <Navigate to="/dashboard" replace />} />
      <Route path="/reset-password" element={!isAuthenticated ? <ResetPassword /> : <Navigate to="/dashboard" replace />} />

      {/* Protected Candidate Dashboard Routes */}
      <Route
        element={
          <ProtectedRoute>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/dashboard" element={<ErrorBoundary><Dashboard /></ErrorBoundary>} />
        <Route path="/assessment" element={<Assessment />} />
        <Route path="/history" element={<ErrorBoundary><History /></ErrorBoundary>} />
        <Route path="/reports" element={<Reports />} />
        <Route path="/profile" element={<ErrorBoundary><Profile /></ErrorBoundary>} />
        <Route path="/settings" element={<ErrorBoundary><Settings /></ErrorBoundary>} />
        <Route path="/recruiter" element={<ErrorBoundary><RecruiterDashboard /></ErrorBoundary>} />
        <Route path="/coach" element={<ErrorBoundary><CareerCoach /></ErrorBoundary>} />
      </Route>

      {/* Fullscreen Aptitude Assessment Route */}
      <Route
        path="/aptitude-assessment"
        element={
          <ProtectedRoute>
            <ErrorBoundary>
              <AptitudeAssessment />
            </ErrorBoundary>
          </ProtectedRoute>
        }
      />

      {/* Fullscreen Technical Interview Route */}
      <Route
        path="/technical-interview"
        element={
          <ProtectedRoute>
            <ErrorBoundary>
              <TechnicalInterview />
            </ErrorBoundary>
          </ProtectedRoute>
        }
      />

      {/* Fullscreen Behavioral Interview Route */}
      <Route
        path="/behavioral-interview"
        element={
          <ProtectedRoute>
            <ErrorBoundary>
              <BehavioralInterview />
            </ErrorBoundary>
          </ProtectedRoute>
        }
      />

      {/* Wildcard Fallback */}
      <Route
        path="*"
        element={<Navigate to={isAuthenticated ? '/dashboard' : '/'} replace />}
      />
    </Routes>
  );
};

export default AppRoutes;
