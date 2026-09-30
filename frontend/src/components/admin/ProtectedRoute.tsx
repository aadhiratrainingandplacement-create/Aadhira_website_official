import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import logoImg from '../../assets/logo.png';

export const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-surface-subtle flex flex-col items-center justify-center p-4">
        <div className="relative mb-4">
          <img
            src={logoImg}
            alt="Aadhira Logo"
            className="h-14 w-14 rounded-full object-contain bg-white p-0.5 shadow-subtle border border-border-neutral animate-pulse"
          />
        </div>
        <p className="text-on-surface font-display font-bold text-base tracking-tight">
          Authenticating Admin Session...
        </p>
        <p className="text-muted-text text-xs mt-1">
          Aadhira Foundations Management
        </p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/admin/login" state={{ from: location }} replace />;
  }

  return <>{children}</>;
};
