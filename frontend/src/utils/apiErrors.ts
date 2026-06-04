// Maps API and network errors to user-safe messages.
/**
 * Maps API / network errors to messages safe to show end users (no paths, env vars, or stack traces).
 */
export function toUserFriendlyApiError(
  message: string,
  options?: { status?: number; isAuth?: boolean },
): string {
  const status = options?.status;
  const isAuth = options?.isAuth ?? false;
  const normalized = message.trim();

  if (
    !normalized ||
    normalized === 'Network Error' ||
    /request failed with status code (500|502|503|504)/i.test(normalized) ||
    /ECONNREFUSED|AggregateError/i.test(normalized)
  ) {
    return isAuth
      ? 'Cannot reach the sign-in service. Start the backend with npm run dev:services from the project root, then try again.'
      : 'Cannot reach the server. Start the backend with npm run dev:services from the project root, then try again.';
  }

  if (isInternalApiMessage(normalized)) {
    return mapInternalMessage(normalized, isAuth);
  }

  if (
    status === 502 ||
    status === 503 ||
    status === 504 ||
    /service unavailable/i.test(normalized) ||
    /temporarily unavailable/i.test(normalized) ||
    /authentication service/i.test(normalized) ||
    /ECONNREFUSED|ENOTFOUND|ETIMEDOUT/i.test(normalized)
  ) {
    return isAuth
      ? 'Sign-in is temporarily unavailable. Wait a moment, then try again.'
      : 'This action is temporarily unavailable. Please try again shortly.';
  }

  if (/^Service unavailable:\s*\S+/i.test(normalized)) {
    return isAuth
      ? 'Sign-in is temporarily unavailable. Wait a moment, then try again.'
      : 'This action is temporarily unavailable. Please try again shortly.';
  }

  if (/extinguisherid must be a uuid/i.test(normalized)) {
    return 'Please select an extinguisher from the list.';
  }

  if (/temporarily unavailable/i.test(normalized)) {
    return isAuth
      ? 'Sign-in is temporarily unavailable. Wait a moment, then try again.'
      : 'This action is temporarily unavailable. Please try again shortly.';
  }

  if (normalized.length > 200) {
    return 'Something went wrong. Please try again.';
  }

  return normalized;
}

export function isAuthRequestUrl(url?: string): boolean {
  if (!url) return false;
  return /\/auth\//.test(url) || /\/users\/me/.test(url);
}

function isInternalApiMessage(message: string): boolean {
  return (
    /\.env\b/i.test(message) ||
    /\bSMTP_/i.test(message) ||
    /auth-service/i.test(message) ||
    /\bEMAIL_MODE\b/i.test(message) ||
    /real inbox/i.test(message) ||
    /delivered to a real/i.test(message) ||
    /EMAIL_DELIVERY_UNAVAILABLE/i.test(message) ||
    /Account could not be created because/i.test(message) ||
    /Check SMTP settings/i.test(message)
  );
}

function mapInternalMessage(message: string, isAuth: boolean): string {
  if (
    /verif/i.test(message) ||
    /register/i.test(message) ||
    /account could not be created/i.test(message) ||
    /invitation email/i.test(message)
  ) {
    return 'We could not send a verification email. Please try again in a few minutes.';
  }

  if (/password reset/i.test(message) || /reset email/i.test(message)) {
    return 'We could not send a password reset email. Please try again in a few minutes.';
  }

  if (isAuth) {
    return 'Something went wrong while signing in. Please try again.';
  }

  return 'Something went wrong. Please try again.';
}
