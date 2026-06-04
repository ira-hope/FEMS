// Rwanda mobile phone validation and normalization.

/**
 * Rwanda mobile numbers: +250 7XX XXX XXX (9 digits after country code, e.g. +250 788537290)
 * or 07XX XXX XXX (10 digits with leading zero, e.g. 0788537290).
 */
// Strip non-digit characters.
export function digitsOnly(phone: string): string {
  return phone.replace(/\D/g, '');
}

// True for +2507XXXXXXXX or 07XXXXXXXX formats.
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

/** Canonical storage format: +2507XXXXXXXX */
// Normalize to +2507XXXXXXXX when valid.
export function normalizeRwandaPhone(phone: string): string {
  const digits = digitsOnly(phone);
  let national = digits;
  if (national.startsWith('250')) {
    national = national.slice(3);
  } else if (national.startsWith('0')) {
    national = national.slice(1);
  }
  if (national.length === 9 && /^7\d{8}$/.test(national)) {
    return `+250${national}`;
  }
  return phone.trim();
}

export const RWANDA_PHONE_MESSAGE =
  'Enter a valid Rwanda phone number (e.g. +250 788537290 or 0788537290 — 9 digits after +250, or 10 digits starting with 07).';
