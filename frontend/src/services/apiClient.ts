// Axios client with auth headers and token refresh.
import axios, {
  AxiosError,
  type AxiosInstance,
  type InternalAxiosRequestConfig,
} from 'axios';
import type { AuthResponse } from '@/types';
import { isAuthRequestUrl, toUserFriendlyApiError } from '@/utils/apiErrors';
import { tokenStorage } from '@/utils/storage';

const baseURL = import.meta.env.VITE_API_URL || '/api';

let refreshPromise: Promise<string | null> | null = null;

// Instance
export const apiClient: AxiosInstance = axios.create({
  baseURL,
  headers: { 'Content-Type': 'application/json' },
});

// Attach access token to outgoing requests
apiClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = tokenStorage.getAccessToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Refresh tokens using stored refresh token
async function refreshAccessToken(): Promise<string | null> {
  const refreshToken = tokenStorage.getRefreshToken();
  if (!refreshToken) return null;

  try {
    const { data } = await axios.post<AuthResponse>(
      `${baseURL}/auth/refresh`,
      { refreshToken },
      { headers: { 'Content-Type': 'application/json' } },
    );
    tokenStorage.setAccessToken(data.accessToken);
    tokenStorage.setRefreshToken(data.refreshToken);
    return data.accessToken;
  } catch {
    tokenStorage.clear();
    return null;
  }
}

// Retry once on 401; logout if refresh fails
apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<{ message?: string | string[] }>) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & {
      _retry?: boolean;
    };

    if (error.response?.status === 401 && originalRequest && !originalRequest._retry) {
      originalRequest._retry = true;

      if (!refreshPromise) {
        refreshPromise = refreshAccessToken().finally(() => {
          refreshPromise = null;
        });
      }

      const newToken = await refreshPromise;
      if (newToken) {
        originalRequest.headers.Authorization = `Bearer ${newToken}`;
        return apiClient(originalRequest);
      }

      window.dispatchEvent(new CustomEvent('auth:logout'));
    }

    const message = extractErrorMessage(error);
    return Promise.reject(new Error(message));
  },
);

function extractErrorMessage(error: AxiosError<{ message?: string | string[] }>) {
  const data = error.response?.data;
  const status = error.response?.status;
  const hasBodyMessage =
    data &&
    typeof data === 'object' &&
    'message' in data &&
    data.message !== undefined &&
    data.message !== '';

  const raw = hasBodyMessage
    ? Array.isArray(data.message)
      ? data.message.join(', ')
      : String(data.message)
    : error.message || 'Network Error';

  return toUserFriendlyApiError(raw, {
    status,
    isAuth: isAuthRequestUrl(error.config?.url),
  });
}

export default apiClient;
