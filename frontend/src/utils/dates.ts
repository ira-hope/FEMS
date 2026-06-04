// Date parsing and form/API date validation.
//
// Formats (match HTML5 inputs and API contracts):
// - type="date" → YYYY-MM-DD (ISO 8601 calendar date, local calendar day)
// - type="datetime-local" → YYYY-MM-DDTHH:mm (local date/time, no timezone suffix)
// - API scheduledAt → ISO 8601 UTC instant (e.g. 2026-06-15T14:30:00.000Z)

/** Value format for `<input type="date">`. */
export const ISO_DATE_INPUT_FORMAT = 'YYYY-MM-DD';

/** Value format for `<input type="datetime-local">`. */
export const DATETIME_LOCAL_INPUT_FORMAT = 'YYYY-MM-DDTHH:mm';

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

function parseIsoDateOnly(value: string): Date | null {
  const match = ISO_DATE.exec(value.trim());
  if (!match) {
    return null;
  }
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

function startOfToday(reference = new Date()): Date {
  return new Date(reference.getFullYear(), reference.getMonth(), reference.getDate());
}

/** Today's date as YYYY-MM-DD for HTML date input max/min. */
export function todayIsoDate(): string {
  const today = startOfToday();
  return formatIsoDate(today);
}

function formatIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Minimum expiry date (day after purchase), for HTML date input `min`. */
export function dayAfterIsoDate(isoDate: string): string | undefined {
  const purchase = parseIsoDateOnly(isoDate);
  if (!purchase) {
    return undefined;
  }
  const next = new Date(purchase);
  next.setDate(next.getDate() + 1);
  return formatIsoDate(next);
}

export function validateExtinguisherDates(
  installationDate: string,
  expiryDate: string,
  reference = new Date(),
): string | null {
  if (!installationDate || !expiryDate) {
    return 'Installation date and expiry date are required.';
  }

  const installed = parseIsoDateOnly(installationDate);
  const expiry = parseIsoDateOnly(expiryDate);
  const today = startOfToday(reference);

  if (!installed || !expiry) {
    return `Enter valid dates (${ISO_DATE_INPUT_FORMAT}).`;
  }

  if (installed > today) {
    return 'Installation date cannot be in the future.';
  }

  if (expiry <= installed) {
    return 'Expiry date must be after installation date.';
  }

  return null;
}

const MAX_SCHEDULE_AHEAD_MS = 2 * 365 * 24 * 60 * 60 * 1000;

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

/** Value for `<input type="datetime-local" min>` — must be in the future. */
export function minDatetimeLocal(reference = new Date()): string {
  const y = reference.getFullYear();
  const m = pad2(reference.getMonth() + 1);
  const d = pad2(reference.getDate());
  const h = pad2(reference.getHours());
  const min = pad2(reference.getMinutes());
  return `${y}-${m}-${d}T${h}:${min}`;
}

/** Upper bound for scheduling (2 years ahead). */
export function maxDatetimeLocal(reference = new Date()): string {
  const max = new Date(reference.getTime() + MAX_SCHEDULE_AHEAD_MS);
  return minDatetimeLocal(max);
}

export function datetimeLocalToIso(value: string): string | null {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return null;
  }
  return date.toISOString();
}

export function validateScheduledAt(value: string, reference = new Date()): string | null {
  if (!value?.trim()) {
    return 'Date and time are required.';
  }
  const scheduled = new Date(value);
  if (Number.isNaN(scheduled.getTime())) {
    return `Enter a valid date and time (${DATETIME_LOCAL_INPUT_FORMAT}).`;
  }
  if (scheduled.getTime() <= reference.getTime()) {
    return 'Scheduled date and time must be after the current date and time.';
  }
  if (scheduled.getTime() > reference.getTime() + MAX_SCHEDULE_AHEAD_MS) {
    return 'Scheduled date cannot be more than 2 years in the future.';
  }
  return null;
}

export function validateMaintenanceActionDate(
  actionDate: string,
  reference = new Date(),
): string | null {
  if (!actionDate) {
    return 'Action date is required.';
  }
  const action = parseIsoDateOnly(actionDate);
  const today = startOfToday(reference);
  if (!action) {
    return `Enter a valid action date (${ISO_DATE_INPUT_FORMAT}).`;
  }
  if (action < today) {
    return 'Action date cannot be in the past.';
  }
  return null;
}
