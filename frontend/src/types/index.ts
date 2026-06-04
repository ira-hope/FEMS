// Shared TypeScript types for API and UI.

// Auth & users
export type UserRole = 'admin' | 'inspector' | 'user';

export interface User {
  id: string;
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  role: UserRole;
  emailVerified: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface RegisterResponse {
  user: User;
  message: string;
  verificationPreviewUrl?: string;
}

export interface AuthResponse {
  user: User;
  accessToken: string;
  refreshToken: string;
}

export interface LoginPayload {
  email: string;
  password: string;
  role: UserRole;
}

export interface RegisterPayload {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  confirmPassword: string;
  role: Exclude<UserRole, 'admin'>;
}

// Pagination
export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface PaginatedResult<T> {
  data: T[];
  meta: PaginationMeta;
}

// Fire extinguishers
export type ExtinguisherType = 'WATER' | 'CO2' | 'FOAM' | 'DRY_CHEMICAL';
export type ExtinguisherSize =
  | '2.5_LBS'
  | '5_LBS'
  | '9_LBS'
  | '10_LBS'
  | '20_LBS';

export type ExtinguisherStatus =
  | 'ACTIVE'
  | 'EXPIRING_SOON'
  | 'EXPIRED'
  | 'NEEDS_INSPECTION'
  | 'OUT_OF_SERVICE';

export interface FireExtinguisher {
  id: string;
  serialNumber: string;
  location: string;
  type: ExtinguisherType;
  size: ExtinguisherSize;
  installationDate: string;
  expiryDate: string;
  status: ExtinguisherStatus;
  assignedUserId: string | null;
  createdAt: string;
  updatedAt: string;
}

// Inspections & maintenance
export type InspectionStatus = 'SCHEDULED' | 'COMPLETED' | 'CANCELLED';

export interface Inspection {
  id: string;
  extinguisherId: string;
  scheduledByUserId: string;
  assignedInspectorId: string | null;
  scheduledAt: string;
  status: InspectionStatus;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface MaintenanceLog {
  id: string;
  extinguisherId: string;
  inspectorId: string;
  inspectionId: string | null;
  actionTaken: string;
  actionDate: string;
  conditionsNoted: string;
  createdAt: string;
  updatedAt: string;
}

// Reports & dashboard
export interface DashboardSummary {
  charts: {
    expiredCount: number;
    expiringSoonCount: number;
    totalInStock: number;
    scheduledInspections: number;
    completedInspections: number;
    recentMaintenanceLogs: number;
  };
  stock: {
    day: Record<string, unknown>;
    month: Record<string, unknown>;
    year: Record<string, unknown>;
  };
  inspectionStatus: Record<string, number>;
  breakdown: {
    expiredByMonth: Record<string, number>;
  };
  recentMaintenance: MaintenanceLog[];
  generatedAt: string;
}

export type ReportFormat = 'pdf' | 'xlsx' | 'csv';

// Shared API helpers
export interface ApiError {
  message: string;
  statusCode?: number;
}

export interface ListQuery {
  page?: number;
  limit?: number;
  search?: string;
}

export interface ExtinguisherFilters extends ListQuery {
  status?: ExtinguisherStatus;
  type?: ExtinguisherType;
  assignedUserId?: string;
  unassigned?: boolean;
  expiryFrom?: string;
  expiryTo?: string;
}
