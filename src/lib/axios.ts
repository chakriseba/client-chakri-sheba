import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';

/**
 * Enterprise Axios Client for Chakri Sheba (modeled after Aviro Pulse).
 * Operates with withCredentials: true so httpOnly cookies (accessToken, refreshToken)
 * are automatically transmitted and managed by the browser.
 *
 * Features transparent silent token refresh on 401:
 * When the 5-minute accessToken expires, concurrently queued requests wait while
 * /api/auth/refresh-token issues fresh httpOnly cookies, then retry seamlessly.
 */

const baseURL = process.env.NEXT_PUBLIC_API_BASE_URL || '';

export const axiosInstance = axios.create({
  baseURL,
  withCredentials: true,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const authClient = axiosInstance;
export const apiClient = axiosInstance;

const isAdminContext = (requestUrl: string): boolean => {
  if (requestUrl.includes('/api/admin')) return true;
  if (typeof window !== 'undefined' && window.location.pathname.startsWith('/admin')) return true;
  return false;
};

const isAuthBypassRoute = (requestUrl: string): boolean =>
  requestUrl.includes('/api/auth/login') ||
  requestUrl.includes('/api/auth/refresh-token') ||
  requestUrl.includes('/api/auth/logout') ||
  requestUrl.includes('/api/auth/register') ||
  requestUrl.includes('/api/admin/auth/login') ||
  requestUrl.includes('/api/admin/auth/refresh-token') ||
  requestUrl.includes('/api/admin/auth/logout');

const getRefreshEndpoint = (requestUrl: string): string =>
  isAdminContext(requestUrl) ? '/api/admin/auth/refresh-token' : '/api/auth/refresh-token';

type RefreshScope = 'admin' | 'user';
const refreshState: Record<
  RefreshScope,
  {
    isRefreshing: boolean;
    failedQueue: Array<{
      resolve: (value?: unknown) => void;
      reject: (reason?: unknown) => void;
    }>;
  }
> = {
  admin: { isRefreshing: false, failedQueue: [] },
  user: { isRefreshing: false, failedQueue: [] },
};

const processQueue = (scope: RefreshScope, error: Error | null = null) => {
  refreshState[scope].failedQueue.forEach((prom) => {
    if (error) prom.reject(error);
    else prom.resolve();
  });
  refreshState[scope].failedQueue = [];
};

const notifyUserUnauthorized = (scope: RefreshScope) => {
  if (scope === 'user' && typeof window !== 'undefined') {
    window.dispatchEvent(new Event('cs_auth_unauthorized'));
  }
};

async function refreshWithMutex(
  scope: RefreshScope,
  requestUrl: string,
  via: 'axios' | 'fetch'
): Promise<boolean> {
  const state = refreshState[scope];

  if (state.isRefreshing) {
    try {
      await new Promise((resolve, reject) => {
        state.failedQueue.push({ resolve, reject });
      });
      return true;
    } catch {
      return false;
    }
  }

  state.isRefreshing = true;
  const endpoint = getRefreshEndpoint(requestUrl);

  try {
    let ok = false;
    if (via === 'axios') {
      const refreshRes = await axios.post(endpoint, {}, { withCredentials: true });
      ok = refreshRes.status === 200 && Boolean(refreshRes.data?.success);
    } else {
      const refreshRes = await fetch(endpoint, {
        method: 'POST',
        credentials: 'include',
        cache: 'no-store',
      });
      const data = await refreshRes.json().catch(() => null);
      ok = refreshRes.status === 200 && Boolean(data?.success);
    }

    if (ok) {
      processQueue(scope, null);
      return true;
    }

    const err = new Error('Session refresh failed');
    processQueue(scope, err);
    notifyUserUnauthorized(scope);
    return false;
  } catch (refreshErr) {
    processQueue(scope, refreshErr instanceof Error ? refreshErr : new Error('Session refresh failed'));
    notifyUserUnauthorized(scope);
    return false;
  } finally {
    state.isRefreshing = false;
  }
}

axiosInstance.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => config,
  (error) => Promise.reject(error)
);

axiosInstance.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };

    const requestUrl = originalRequest?.url || '';
    const isAuthRoute = isAuthBypassRoute(requestUrl);

    if (error.response?.status === 401 && !originalRequest?._retry && !isAuthRoute) {
      const scope: RefreshScope = isAdminContext(requestUrl) ? 'admin' : 'user';
      originalRequest._retry = true;

      const refreshed = await refreshWithMutex(scope, requestUrl, 'axios');
      if (refreshed) {
        return axiosInstance(originalRequest);
      }
      return Promise.reject(error);
    }

    return Promise.reject(error);
  }
);

/**
 * Cookie-authenticated fetch wrapper for multipart/FormData uploads and streaming endpoints
 * with mutex-serialized transparent 401 token refresh fallback.
 */
export async function fetchWithAuth(url: string, options: RequestInit = {}): Promise<Response> {
  const exec = () =>
    fetch(url, {
      ...options,
      credentials: 'include',
    });

  let res = await exec();
  const isAuthRoute = isAuthBypassRoute(url);

  if (res.status === 401 && !isAuthRoute) {
    const scope: RefreshScope = isAdminContext(url) ? 'admin' : 'user';
    const refreshed = await refreshWithMutex(scope, url, 'fetch');
    if (refreshed) {
      res = await exec();
    }
  }
  return res;
}

/**
 * Lightweight pre-flight check that silently refreshes candidate accessToken
 * before sending large multipart bodies.
 */
export async function ensureCandidateSession(): Promise<boolean> {
  try {
    const res = await fetchWithAuth('/api/auth/me', { method: 'GET', cache: 'no-store' });
    if (!res.ok) return false;
    const data = await res.json().catch(() => null);
    return Boolean(data?.isLoggedIn);
  } catch {
    return false;
  }
}

export const getAdminHeaders = (): Record<string, string> => ({
  'Content-Type': 'application/json',
});

export const ADMIN_REQ_HEADERS: Record<string, string> = {
  'Content-Type': 'application/json',
};

/**
 * Cookie-authenticated fetch wrapper for admin endpoints.
 */
export async function fetchAdmin(url: string, options: RequestInit = {}): Promise<Response> {
  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;
  return fetchWithAuth(url, {
    ...options,
    headers: isFormData
      ? options.headers
      : {
          ...getAdminHeaders(),
          ...(options.headers || {}),
        },
  });
}

/**
 * Lightweight pre-flight check that silently refreshes cs_admin_access_token
 * before sending large multipart bodies (prevents Apache mod_proxy 502 on early 401).
 */
export async function ensureAdminSession(): Promise<boolean> {
  try {
    const res = await fetchAdmin('/api/admin/auth/me', { method: 'GET' });
    return res.ok;
  } catch {
    return false;
  }
}

/**
 * Uploads an admin media FormData payload with pre-flight session refresh,
 * no manual Content-Type override (preserving the multipart boundary), and a 2-minute timeout.
 */
export async function uploadAdminMedia(
  formData: FormData,
  timeoutMs = 120000
): Promise<{ uploadedUrl: string; data: any }> {
  const ok = await ensureAdminSession();
  if (!ok) {
    throw new Error('আপনার অ্যাডমিন সেশনের মেয়াদ শেষ হয়ে গেছে। অনুগ্রহ করে পুনরায় লগইন করুন।');
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetchAdmin('/api/admin/media', {
      method: 'POST',
      body: formData,
      signal: controller.signal,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(
        data?.message ||
          data?.error ||
          (res.status === 502
            ? 'সার্ভারের সাথে সংযোগ বিচ্ছিন্ন হয়েছে (502)। পেজটি রিলোড করে আবার চেষ্টা করুন।'
            : `ফাইল আপলোড ব্যর্থ হয়েছে (${res.status})।`)
      );
    }
    const uploadedUrl = data?.item?.fileUrl || data?.data?.fileUrl || data?.fileUrl;
    if (!uploadedUrl) {
      throw new Error('আপলোডকৃত ফাইলের লিংক পাওয়া যায়নি।');
    }
    return { uploadedUrl, data };
  } catch (err: any) {
    if (err?.name === 'AbortError') {
      throw new Error('আপলোড সময়সীমা শেষ হয়ে গেছে। ফাইলটি ছোট করে বা ইন্টারনেট চেক করে আবার চেষ্টা করুন।');
    }
    throw err;
  } finally {
    clearTimeout(timeoutId);
  }
}

export default axiosInstance;
