'use client';

import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { auth, User } from '@/lib/api';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  error: string | null;
  refreshUser: () => Promise<void>;
  iamLogin: (accountIdentifier: string, username: string, password: string) => Promise<User>;
  logout: () => Promise<void>;
  hasPermission: (permission: string) => boolean;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  error: null,
  refreshUser: async () => {},
  iamLogin: async () => { throw new Error('Not implemented'); },
  logout: async () => {},
  hasPermission: () => false,
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refreshUser = async () => {
    try {
      setLoading(true);
      const userData = await auth.me();
      setUser(userData);
      setError(null);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  const iamLogin = async (accountIdentifier: string, username: string, password: string): Promise<User> => {
    const loggedInUser = await auth.iamLogin(accountIdentifier, username, password);
    setUser(loggedInUser);
    return loggedInUser;
  };

  const hasPermission = (permission: string): boolean => {
    if (!user) return false;
    if (user.isRoot) return true;
    return Boolean(user.permissions && user.permissions.includes(permission.toUpperCase()));
  };

  const logout = async () => {
    try {
      await auth.logout();
    } catch {
      // Fallback: continue clearing state
    } finally {
      setUser(null);
      window.location.href = '/';
    }
  };

  useEffect(() => {
    refreshUser();
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, error, refreshUser, iamLogin, logout, hasPermission }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
