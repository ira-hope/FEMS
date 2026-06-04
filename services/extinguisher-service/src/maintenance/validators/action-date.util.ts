// Maintenance log action date validation.
import { BadRequestException } from '@nestjs/common';
import {
  parseIsoDateOnly,
  startOfToday,
} from '../../extinguishers/validators/extinguisher-date.util';

export function validateMaintenanceActionDate(
  value: string,
  reference = new Date(),
): string | null {
  const action = parseIsoDateOnly(value);
  if (!action) {
    return 'Enter a valid action date (YYYY-MM-DD).';
  }

  const today = startOfToday(reference);
  if (action < today) {
    return 'Action date cannot be in the past.';
  }

  return null;
}

export function assertValidMaintenanceActionDate(
  value: string,
  reference = new Date(),
): string {
  const message = validateMaintenanceActionDate(value, reference);
  if (message) {
    throw new BadRequestException(message);
  }
  return value;
}
