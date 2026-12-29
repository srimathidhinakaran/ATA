import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('ata_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem('ata_token'));
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('ata_token')));

  const persistSession = (newToken, newUser) => {
    setToken(newToken);
    setUser(newUser);
    localStorage.setItem('ata_token', newToken);
    localStorage.setItem('ata_user', JSON.stringify(newUser));
  };

  const clearSession = useCallback(() => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('ata_token');
    localStorage.removeItem('ata_user');
  }, []);

  const refreshUser = useCallback(async () => {
    const currentToken = localStorage.getItem('ata_token');
    if (!currentToken) {
      setLoading(false);
      return null;
    }
    try {
      const res = await api.get('/auth/me');
      setUser(res.data.user);
      localStorage.setItem('ata_user', JSON.stringify(res.data.user));
      return res.data.user;
    } catch {
      clearSession();
      return null;
    } finally {
      setLoading(false);
    }
  }, [clearSession]);

  useEffect(() => {
    if (token) {
      refreshUser();
    } else {
      setLoading(false);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const login = async (identifier, password, rememberMe = false) => {
    const res = await api.post('/auth/login', { identifier, password, rememberMe });
    persistSession(res.data.token, res.data.user);
    return res.data;
  };

  const register = async (payload) => {
    const res = await api.post('/auth/register', payload);
    persistSession(res.data.token, res.data.user);
    return res.data;
  };

  const logout = async () => {
    try {
      if (token) {
        await api.post('/auth/logout');
      }
    } catch {
      // Ignore logout network errors and clear local session
    } finally {
      clearSession();
    }
  };

  const value = {
    user,
    token,
    loading,
    isAuthenticated: Boolean(user && token),
    isAdmin: user?.userType === 'A',
    isCustomer: user?.userType === 'C',
    login,
    register,
    logout,
    refreshUser,
    setUser: (u) => {
      setUser(u);
      localStorage.setItem('ata_user', JSON.stringify(u));
    },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
};
