'use client';

import * as React from 'react';
import { usePathname, useRouter } from 'next/navigation';
import type { AdminProfile } from '@akdm/shared-types';
import { apiFetch } from '@/lib/api-client';

interface AuthContextValue {
  admin: AdminProfile | null;
  loading: boolean;
  setAdmin: React.Dispatch<React.SetStateAction<AdminProfile | null>>;
  refreshAdmin: () => Promise<AdminProfile | null>;
  logout: () => Promise<void>;
}

const AuthContext = React.createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [admin, setAdmin] = React.useState<AdminProfile | null>(null);
  const [loading, setLoading] = React.useState(true);
  const pathname = usePathname();
  const router = useRouter();

  const refreshAdmin = React.useCallback(async (): Promise<AdminProfile | null> => {
    try {
      const res = await apiFetch<AdminProfile>('/admin/auth/me');
      const profile = res.data ?? null;
      setAdmin(profile);
      return profile;
    } catch {
      setAdmin(null);
      return null;
    }
  }, []);

  React.useEffect(() => {
    let active = true;
    (async () => {
      await refreshAdmin();
      if (active) {
        setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [refreshAdmin]);

  React.useEffect(() => {
    if (loading) return;

    const isLoginPage = pathname === '/login';
    const isChangePasswordPage = pathname === '/change-password';

    if (!admin) {
      if (!isLoginPage) {
        router.replace('/login');
      }
      return;
    }

    if (admin.mustChangePassword) {
      if (!isChangePasswordPage) {
        router.replace('/change-password');
      }
      return;
    }

    if (isLoginPage) {
      router.replace('/');
      return;
    }

    if (pathname.startsWith('/users') && admin.role !== 'SUPER_ADMIN') {
      router.replace('/');
    }
  }, [admin, loading, pathname, router]);

  const logout = React.useCallback(async () => {
    try {
      await apiFetch('/admin/auth/logout', { method: 'POST' });
    } catch {
      // Ignore errors during logout cleanup
    } finally {
      setAdmin(null);
      router.replace('/login');
    }
  }, [router]);

  return (
    <AuthContext.Provider
      value={{ admin, loading, setAdmin, refreshAdmin, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = React.useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
