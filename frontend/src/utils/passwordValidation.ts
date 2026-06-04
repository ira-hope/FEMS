// Client-side password and confirm-password checks.
// Used on register, reset-password, complete-account, and change-password forms.

/** Returns an error message or null when password pair is valid for forms. */
export function validateNewPassword(
  password: string,
  confirmPassword: string,
): string | null {
  if (password !== confirmPassword) {
    return 'Password and confirm password must match.';
  }
  if (password.length < 8) {
    return 'Password must be at least 8 characters.';
  }
  return null;
}
