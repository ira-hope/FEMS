// Gmail-only email validation for registration.

const GMAIL_EMAIL_PATTERN = /^[a-zA-Z0-9._%+-]+@gmail\.com$/i;

// Match local part + @gmail.com (case-insensitive).
export function isGmailAddress(email: string): boolean {
  return GMAIL_EMAIL_PATTERN.test(email.trim());
}

export const GMAIL_EMAIL_MESSAGE =
  'Email must be a Gmail address ending with @gmail.com (e.g. you@gmail.com).';
