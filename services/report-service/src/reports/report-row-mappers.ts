// Map live DB entities into stable, human-readable export columns.

function formatDate(value: unknown): string {
  if (value === null || value === undefined) return '—';
  if (value instanceof Date) {
    return value.toISOString().slice(0, 10);
  }
  const str = String(value);
  if (/^\d{4}-\d{2}-\d{2}/.test(str)) {
    return str.slice(0, 10);
  }
  return str;
}

function formatEnum(value: unknown): string {
  if (value === null || value === undefined) return '—';
  return String(value)
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function daysUntilExpiry(expiryDate: string): number | null {
  const expiry = new Date(expiryDate);
  if (Number.isNaN(expiry.getTime())) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  expiry.setHours(0, 0, 0, 0);
  return Math.round((expiry.getTime() - today.getTime()) / (24 * 60 * 60 * 1000));
}

export const EXTINGUISHER_REPORT_COLUMNS = [
  'serialNumber',
  'location',
  'type',
  'size',
  'installationDate',
  'expiryDate',
  'status',
] as const;

export const EXTINGUISHER_EXPIRING_COLUMNS = [
  ...EXTINGUISHER_REPORT_COLUMNS,
  'daysUntilExpiry',
] as const;

export const MAINTENANCE_REPORT_COLUMNS = [
  'serialNumber',
  'location',
  'actionDate',
  'actionTaken',
  'conditionsNoted',
] as const;

export function mapExtinguisherReportRows(
  rows: Record<string, unknown>[],
  options?: { includeDaysUntilExpiry?: boolean },
): Record<string, unknown>[] {
  const includeDays = options?.includeDaysUntilExpiry ?? false;

  return rows.map((row) => {
    const expiryDate = formatDate(row.expiryDate);
    const mapped: Record<string, unknown> = {
      serialNumber: row.serialNumber ?? '—',
      location: row.location ?? '—',
      type: formatEnum(row.type),
      size: formatEnum(row.size),
      installationDate: formatDate(row.installationDate),
      expiryDate,
      status: formatEnum(row.status),
    };

    if (includeDays) {
      const days = daysUntilExpiry(String(row.expiryDate ?? ''));
      mapped.daysUntilExpiry = days === null ? '—' : days;
    }

    return mapped;
  });
}

export function mapMaintenanceReportRows(
  rows: Record<string, unknown>[],
): Record<string, unknown>[] {
  return rows.map((row) => ({
    serialNumber: row.serialNumber ?? '—',
    location: row.location ?? '—',
    actionDate: formatDate(row.actionDate),
    actionTaken: row.actionTaken ?? '—',
    conditionsNoted: row.conditionsNoted ?? '—',
  }));
}

export function pickColumns(
  rows: Record<string, unknown>[],
  columnOrder: readonly string[],
): Record<string, unknown>[] {
  return rows.map((row) => {
    const out: Record<string, unknown> = {};
    for (const col of columnOrder) {
      out[col] = row[col] ?? '—';
    }
    return out;
  });
}
