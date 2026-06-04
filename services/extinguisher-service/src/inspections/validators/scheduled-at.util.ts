// Scheduled inspection datetime validation.
import { BadRequestException } from '@nestjs/common';

/** Maximum how far ahead a visit may be booked. */
const MAX_SCHEDULE_AHEAD_MS = 2 * 365 * 24 * 60 * 60 * 1000;

export function parseScheduledAt(value: string): Date | null {
  if (!value?.trim()) {
    return null;
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return null;
  }
  return date;
}

export function validateScheduledAt(value: string, reference = new Date()): string | null {
  const scheduled = parseScheduledAt(value);
  if (!scheduled) {
    return 'Enter a valid date and time.';
  }

  if (scheduled.getTime() <= reference.getTime()) {
    return 'Scheduled date and time must be after the current date and time.';
  }

  if (scheduled.getTime() > reference.getTime() + MAX_SCHEDULE_AHEAD_MS) {
    return 'Scheduled date cannot be more than 2 years in the future.';
  }

  return null;
}

export function assertValidScheduledAt(value: string, reference = new Date()): Date {
  const message = validateScheduledAt(value, reference);
  if (message) {
    throw new BadRequestException(message);
  }
  return parseScheduledAt(value)!;
}
