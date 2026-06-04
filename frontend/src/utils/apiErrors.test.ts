import { describe, expect, it } from 'vitest';
import { toUserFriendlyApiError } from './apiErrors';

describe('toUserFriendlyApiError', () => {
  it('sanitizes internal SMTP registration errors', () => {
    const raw =
      'Account could not be created because the verification email could not be sent. Email was not delivered to a real inbox. Set EMAIL_MODE=smtp and configure SMTP_HOST in auth-service/.env.';

    expect(toUserFriendlyApiError(raw, { isAuth: true })).toBe(
      'We could not send a verification email. Please try again in a few minutes.',
    );
  });

  it('keeps short user-facing validation messages', () => {
    expect(toUserFriendlyApiError('Email already registered', { isAuth: true })).toBe(
      'Email already registered',
    );
  });

  it('maps axios 500 proxy failures', () => {
    expect(
      toUserFriendlyApiError('Request failed with status code 500', { isAuth: true }),
    ).toContain('npm run dev:services');
  });
});
