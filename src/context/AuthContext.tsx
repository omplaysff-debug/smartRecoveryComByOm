import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, setApiToken } from '../services/api';
import type { User } from '../types';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  unreadNotifications: number;
  refreshUnreadCount: () => Promise<void>;
  refreshUser: () => Promise<void>;
  login: (email: string, password: string) => Promise<User>;
  demoStudentLogin: () => Promise<User>;
  adminLogin: (email: string, password: string) => Promise<User>;
  claimAdmin: (payload: {
    fullName: string;
    email: string;
    password: string;
    confirmPassword: string;
  }) => Promise<User>;
  register: (payload: Record<string, string>) => Promise<User>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [unreadNotifications, setUnreadNotifications] = useState(0);

  const refreshUnreadCount = useCallback(async () => {
    try {
      const data = await api.getNotifications();
      setUnreadNotifications(data.unreadCount);
    } catch {
      setUnreadNotifications(0);
    }
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const { user: me } = await api.getMe();
      setUser(me);
      await refreshUnreadCount();
    } catch {
      setUser(null);
      setUnreadNotifications(0);
    } finally {
      setLoading(false);
    }
  }, [refreshUnreadCount]);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  const login = useCallback(
    async (email: string, password: string) => {
      const { token, user: loggedIn } = await api.login({ email, password });
      setApiToken(token);
      setUser(loggedIn);
      await refreshUnreadCount();
      return loggedIn;
    },
    [refreshUnreadCount]
  );

  const demoStudentLogin = useCallback(async () => {
    const { token, user: loggedIn } = await api.demoStudentLogin();
    setApiToken(token);
    setUser(loggedIn);
    await refreshUnreadCount();
    return loggedIn;
  }, [refreshUnreadCount]);

  const adminLogin = useCallback(
    async (email: string, password: string) => {
      const { token, user: loggedIn } = await api.adminLogin({ email, password });
      setApiToken(token);
      setUser(loggedIn);
      await refreshUnreadCount();
      return loggedIn;
    },
    [refreshUnreadCount]
  );

  const claimAdmin = useCallback(
    async (payload: {
      fullName: string;
      email: string;
      password: string;
      confirmPassword: string;
    }) => {
      const { token, user: createdAdmin } = await api.claimAdmin(payload);
      setApiToken(token);
      setUser(createdAdmin);
      await refreshUnreadCount();
      return createdAdmin;
    },
    [refreshUnreadCount]
  );

  const register = useCallback(
    async (payload: Record<string, string>) => {
      const { token, user: registered } = await api.register(payload);
      setApiToken(token);
      setUser(registered);
      await refreshUnreadCount();
      return registered;
    },
    [refreshUnreadCount]
  );

  const logout = useCallback(async () => {
    try {
      await api.logout();
    } finally {
      setApiToken(null);
      setUser(null);
      setUnreadNotifications(0);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        unreadNotifications,
        refreshUnreadCount,
        refreshUser,
        login,
        demoStudentLogin,
        adminLogin,
        claimAdmin,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
