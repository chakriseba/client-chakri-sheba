'use client';

import { useCallback, useEffect, useState } from 'react';
import { authService, loginService } from '@/services';
import { fetchWithAuth } from '@/lib/axios';
import type { AuthState, AuthUser, LoginRequest, RegisterRequest } from '@/types';

const INITIAL_AUTH: AuthState = {
  isLoggedIn: false,
  role: null,
  name: '',
};

export function useAuth() {
  const [auth, setAuth] = useState<AuthState>(INITIAL_AUTH);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshSession = useCallback(async () => {
    const pathname = typeof window !== 'undefined' ? window.location.pathname : '';
    if (pathname.startsWith('/admin')) {
      setLoading(false);
      return null;
    }

    try {
      const res = await fetchWithAuth('/api/auth/me', { cache: 'no-store' });

      if (res.ok) {
        const data = await res.json();
        if (data?.isLoggedIn && data?.user) {
          setUser(data.user);
          setAuth({
            isLoggedIn: true,
            role: data.role || (data.user.role === 'admin' ? 'admin' : 'candidate'),
            name: data.user.name || data.user.nameBn || 'চাকরিপ্রার্থী',
            email: data.user.email || '',
            phone: data.user.phone || '',
            userId: data.user.id || '',
          });
          return data.user as AuthUser;
        }
      }
      setUser(null);
      setAuth(INITIAL_AUTH);
      return null;
    } catch {
      setUser(null);
      setAuth(INITIAL_AUTH);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshSession();
    const handleChange = (event: Event) => {
      if (event instanceof CustomEvent && event.detail?.fromLogin) {
        return;
      }
      refreshSession();
    };
    window.addEventListener('cs_auth_changed', handleChange);
    window.addEventListener('cs_auth_unauthorized', handleChange);
    return () => {
      window.removeEventListener('cs_auth_changed', handleChange);
      window.removeEventListener('cs_auth_unauthorized', handleChange);
    };
  }, [refreshSession]);

  const login = useCallback(
    async (payload: LoginRequest) => {
      const result = await loginService.login(payload);
      if (result.success) {
        const userData = await refreshSession();
        window.dispatchEvent(new CustomEvent('cs_auth_changed', { detail: { fromLogin: true, user: userData } }));
      }
      return result;
    },
    [refreshSession]
  );

  const register = useCallback(async (payload: RegisterRequest) => {
    return loginService.register(payload);
  }, []);

  const logout = useCallback(async () => {
    await authService.logout();
    setUser(null);
    setAuth(INITIAL_AUTH);
    window.dispatchEvent(new Event('cs_auth_changed'));
  }, []);

  return {
    auth,
    user,
    loading,
    isLoggedIn: auth.isLoggedIn,
    refreshSession,
    login,
    register,
    logout,
  };
}
