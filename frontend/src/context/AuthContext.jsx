import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../api/client.js';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => {
    try {
      return localStorage.getItem('levoid_token') || '';
    } catch {
      return '';
    }
  });
  const [loading, setLoading] = useState(Boolean(token));

  const persistAuth = (newToken, newUser) => {
    setToken(newToken);
    setUser(newUser);
    try {
      if (newToken) localStorage.setItem('levoid_token', newToken);
      else localStorage.removeItem('levoid_token');
    } catch {
      // ignore storage errors
    }
  };

  const refreshMe = useCallback(async () => {
    const activeToken = localStorage.getItem('levoid_token');
    if (!activeToken) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const data = await api.get('/auth/me');
      setUser(data.user);
    } catch {
      persistAuth('', null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshMe();
  }, [refreshMe]);

  const login = async (email, password) => {
    const data = await api.post('/auth/login', { email, password });
    persistAuth(data.token, data.user);
    return data.user;
  };

  const register = async ({ name, email, phone, password }) => {
    const data = await api.post('/auth/register', { name, email, phone, password });
    persistAuth(data.token, data.user);
    return data.user;
  };

  const demoLogin = async () => {
    // Only available in local development builds — stripped from production bundles
    if (!import.meta.env.DEV) {
      throw new Error('Demo login is disabled in production.');
    }
    return login('aarav@studio.in', 'void2026');
  };

  const addAddress = async (addressPayload) => {
    const data = await api.post('/auth/addresses', addressPayload);
    setUser(data.user);
    return data.addresses;
  };

  const logout = () => {
    persistAuth('', null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(user),
        login,
        register,
        demoLogin,
        logout,
        addAddress,
        refreshMe,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
