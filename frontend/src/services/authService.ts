// HTTP calls for authentication and profile.
import apiClient from './apiClient';
import type {
  AuthResponse,
  LoginPayload,
  RegisterPayload,
  RegisterResponse,
  User,
} from '@/types';

export const authService = {
  /** Sign in with email, password, and selected role. */
  login: (payload: LoginPayload) =>
    apiClient.post<AuthResponse>('/auth/login', payload).then((r) => r.data),

  /** Register a new user; may return a dev-only verification preview URL. */
  register: (payload: RegisterPayload) =>
    apiClient.post<RegisterResponse>('/auth/register', payload).then((r) => r.data),

  /** Confirm email using the token from the verification link. */
  verifyEmail: (token: string) =>
    apiClient
      .get<{ message: string; email?: string }>('/auth/verify-email', { params: { token } })
      .then((r) => r.data),

  /** Request another verification email for an unverified account. */
  resendVerification: (email: string) =>
    apiClient
      .post<{ message: string }>('/auth/resend-verification', { email })
      .then((r) => r.data),

  /** Start password reset flow; may return a dev-only reset preview URL. */
  forgotPassword: (email: string) =>
    apiClient
      .post<{ message: string; resetPreviewUrl?: string }>('/auth/forgot-password', { email })
      .then((r) => r.data),

  /** Set a new password using the token from the reset link. */
  resetPassword: (payload: { token: string; password: string; confirmPassword: string }) =>
    apiClient.post<{ message: string }>('/auth/reset-password', payload).then((r) => r.data),

  /** Finish admin-invited account setup with password and invite token. */
  completeAccount: (payload: { token: string; password: string; confirmPassword: string }) =>
    apiClient
      .post<{ message: string; email: string }>('/auth/complete-account', payload)
      .then((r) => r.data),

  /** Invalidate refresh token on the server (best-effort logout). */
  logout: (refreshToken: string) =>
    apiClient.post('/auth/logout', { refreshToken }).then((r) => r.data),

  /** Load the current user from the access token. */
  getMe: () => apiClient.get<User>('/users/me').then((r) => r.data),

  /** Update profile fields for the signed-in user. */
  updateProfile: (payload: { firstName?: string; lastName?: string; email?: string }) =>
    apiClient.patch<User>('/users/me', payload).then((r) => r.data),

  /** Change password while authenticated (requires current password). */
  changePassword: (payload: {
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
  }) => apiClient.patch<User>('/users/me/password', payload).then((r) => r.data),
};
