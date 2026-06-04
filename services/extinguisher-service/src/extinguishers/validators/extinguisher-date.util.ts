// Shared date validation helpers for extinguishers.
import { BadRequestException } from '@nestjs/common';

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

// Strict YYYY-MM-DD parse; rejects invalid calendar dates.
export function parseIsoDateOnly(value: string): Date | null {
  const match = ISO_DATE.exec(value?.trim() ?? '');
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }
  return date;
}

export function startOfToday(reference = new Date()): Date {
  return new Date(reference.getFullYear(), reference.getMonth(), reference.getDate());
}

export function validateExtinguisherDateRules(
  installationDate: string,
  expiryDate: string,
  reference = new Date(),
): string | null {
  const installed = parseIsoDateOnly(installationDate);
  const expiry = parseIsoDateOnly(expiryDate);
  const today = startOfToday(reference);

  if (!installed || !expiry) {
    return 'Enter valid installation and expiry dates (YYYY-MM-DD).';
  }

  if (installed > today) {
    return 'Installation date cannot be in the future.';
  }

  if (expiry <= installed) {
    return 'Expiry date must be after installation date.';
  }

  return null;
}

// Throws BadRequestException when rules fail (service-layer use).
export function assertValidExtinguisherDates(
  installationDate: string,
  expiryDate: string,
  reference = new Date(),
): void {
  const message = validateExtinguisherDateRules(installationDate, expiryDate, reference);
  if (message) {
    throw new BadRequestException(message);
  }
}
