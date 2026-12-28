'use client';

import { useCallback, useEffect, useState } from 'react';
import { fetchAdmin } from '@/lib/axios';
import { loginService } from '@/services';
import type { AdminLoginRequest } from '@/types';

export function useAdminSession(autoCheck = true) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [checking, setChecking] = useState(autoCheck);
  const [error, setError] = useState<string | null>(null);

  const checkSession = useCallback(async () => {
    setChecking(true);
    try {
      const res = await fetchAdmin('/api/admin/auth/me', { method: 'GET', cache: 'no-store' });
      if (res.ok) {
        const data = await res.json().catch(() => null);
        const role = String(data?.role || data?.user?.role || '').toLowerCase();
        const isAdmin = Boolean(data?.isLoggedIn && (role === 'admin' || role === 'operator'));
        setIsAuthenticated(isAdmin);
        return isAdmin;
      }
      setIsAuthenticated(false);
      return false;
    } catch {
      setIsAuthenticated(false);
      return false;
    } finally {
      setChecking(false);
    }
  }, []);

  const login = useCallback(async (payload: AdminLoginRequest) => {
    setError(null);
    try {
      const res = await loginService.adminLogin(payload);
      if (res.success) {
        setIsAuthenticated(true);
      }
      return res;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'অ্যাডমিন লগইন ব্যর্থ হয়েছে';
      setError(msg);
      throw err;
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await fetchAdmin('/api/admin/auth/logout', { method: 'POST' });
    } catch {
      // Clear client state even if logout request fails
    }
    setIsAuthenticated(false);
  }, []);

  useEffect(() => {
    if (autoCheck) {
      checkSession().catch(() => {});
    }
  }, [autoCheck, checkSession]);

  return { isAuthenticated, setIsAuthenticated, checking, error, checkSession, login, logout };
}
