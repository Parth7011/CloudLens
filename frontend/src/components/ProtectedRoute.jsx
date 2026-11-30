import React, { useEffect, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { getAuthToken } from '../services/apiClient.js';

/**
 * Protects authenticated dashboard routes.
 * Redirects to /login when no JWT token is present or when an expired session is detected.
 */
export default function ProtectedRoute({ children }) {
  const location = useLocation();
  const [hasToken, setHasToken] = useState(() => Boolean(getAuthToken()));

  useEffect(() => {
    const syncAuth = () => setHasToken(Boolean(getAuthToken()));
    window.addEventListener('cloudlens:auth-expired', syncAuth);
    window.addEventListener('storage', syncAuth);
    return () => {
      window.removeEventListener('cloudlens:auth-expired', syncAuth);
      window.removeEventListener('storage', syncAuth);
    };
  }, []);

  if (!hasToken) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  return children;
}
