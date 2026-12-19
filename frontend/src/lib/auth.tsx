import React, { createContext, useContext } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from './api';
import { User, UserRole } from '../types';

interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  setSessionUser: (u: User | null) => void;
  refreshUser: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const qc = useQueryClient();
  const q = useQuery<User | null>({
    queryKey: ['session'],
    queryFn: async () => {
      try {
        return await api<User>('/auth/me');
      } catch {
        return null;
      }
    },
    staleTime: 60_000,
    retry: false,
  });

  const setSessionUser = (u: User | null) => {
    qc.clear();
    qc.setQueryData(['session'], u);
  };

  const refreshUser = async () => {
    await qc.invalidateQueries({ queryKey: ['session'] });
  };

  const logout = async () => {
    try {
      await api('/auth/logout', 'POST');
    } finally {
      setSessionUser(null);
      qc.clear();
    }
  };

  return (
    <AuthContext.Provider value={{ user: q.data ?? null, isLoading: q.isPending, setSessionUser, refreshUser, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}

export function ProtectedRoute({ role, children }: { role?: UserRole; children: React.ReactNode }) {
  const { user, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center p-8">
        <div className="w-full max-w-md space-y-3">
          <div className="h-6 bg-surface rounded-lg animate-pulse w-2/3" />
          <div className="h-24 bg-surface rounded-2xl animate-pulse" />
        </div>
      </div>
    );
  }

  if (!user) {
    const returnUrl = encodeURIComponent(location.pathname + location.search);
    return <Navigate replace to={`/login?return=${returnUrl}`} />;
  }

  if (role && user.role !== role) {
    return <Navigate replace to={`/${user.role}/overview`} />;
  }

  return <>{children}</>;
}
