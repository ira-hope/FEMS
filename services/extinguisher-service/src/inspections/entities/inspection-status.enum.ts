// Inspection outcome status enum.
export enum InspectionStatus {
  /** Awaiting inspector visit. */
  SCHEDULED = 'SCHEDULED',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED', // terminal — no further updates except audit
}
