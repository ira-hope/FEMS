// Extinguisher lifecycle status values.
export enum ExtinguisherStatus {
  ACTIVE = 'ACTIVE',
  /** Within 90 days of expiry; cron may promote to EXPIRED. */
  EXPIRING_SOON = 'EXPIRING_SOON',
  EXPIRED = 'EXPIRED',
  NEEDS_INSPECTION = 'NEEDS_INSPECTION',
  /** Manual flag — skipped by nightly status cron. */
  OUT_OF_SERVICE = 'OUT_OF_SERVICE',
}
