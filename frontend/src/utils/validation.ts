// Email and phone validation helpers.
const GMAIL_EMAIL_PATTERN = /^[a-zA-Z0-9._%+-]+@gmail\.com$/i;

export const GMAIL_EMAIL_MESSAGE =
  'Email must be a Gmail address ending with @gmail.com (e.g. you@gmail.com).';

export const RWANDA_PHONE_MESSAGE =
  'Enter a valid Rwanda phone number (e.g. +250 788537290 or 0788537290 — 9 digits after +250, or 10 digits starting with 07).';

/** Strip non-digits so +250 / 07 formats normalize to comparable digit strings. */
function digitsOnly(phone: string): string {
  return phone.replace(/\D/g, '');
}

/** True for +250 7xxxxxxxx (9 national digits) or local 07xxxxxxxx. */
export function isValidRwandaPhone(phone: string): boolean {
  const digits = digitsOnly(phone);
  if (!digits) return false;

  if (digits.startsWith('250')) {
    const national = digits.slice(3);
    return national.length === 9 && /^7\d{8}$/.test(national);
  }

  if (digits.length === 10 && /^07\d{8}$/.test(digits)) {
    return true;
  }

  return false;
}

/** Registration requires a @gmail.com address per product rules. */
export function isGmailAddress(email: string): boolean {
  return GMAIL_EMAIL_PATTERN.test(email.trim());
}
