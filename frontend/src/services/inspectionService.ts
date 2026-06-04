// HTTP calls for inspection scheduling and status.
import apiClient from './apiClient';
import type { Inspection, PaginatedResult } from '@/types';

export interface CreateInspectionPayload {
  extinguisherId: string;
  scheduledAt: string;
  assignedInspectorId: string;
  notes?: string;
}

export const inspectionService = {
  /** List scheduled and completed inspections. */
  list: (params?: { page?: number; limit?: number }) =>
    apiClient
      .get<PaginatedResult<Inspection>>('/inspections', { params })
      .then((r) => r.data),

  /** Schedule a new inspection for an extinguisher. */
  create: (payload: CreateInspectionPayload) =>
    apiClient.post<Inspection>('/inspections', payload).then((r) => r.data),

  /** Mark an inspection as completed. */
  complete: (id: string) =>
    apiClient.patch<Inspection>(`/inspections/${id}/complete`).then((r) => r.data),

  /** Cancel a scheduled inspection. */
  cancel: (id: string) =>
    apiClient.patch<Inspection>(`/inspections/${id}/cancel`).then((r) => r.data),
};
