// HTTP calls for maintenance log entries.
import apiClient from './apiClient';
import type { MaintenanceLog, PaginatedResult } from '@/types';

export interface CreateMaintenancePayload {
  extinguisherId: string;
  actionTaken: string;
  actionDate: string;
  conditionsNoted: string;
  inspectionId?: string;
}

export const maintenanceService = {
  /** List maintenance logs with optional pagination. */
  list: (params?: { page?: number; limit?: number }) =>
    apiClient
      .get<PaginatedResult<MaintenanceLog>>('/maintenance', { params })
      .then((r) => r.data),

  /** Record work performed on an extinguisher (optionally tied to an inspection). */
  create: (payload: CreateMaintenancePayload) =>
    apiClient.post<MaintenanceLog>('/maintenance', payload).then((r) => r.data),
};
