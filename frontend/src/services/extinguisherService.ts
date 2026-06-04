// HTTP calls for fire extinguisher CRUD and assignment.
import apiClient from './apiClient';
import type {
  ExtinguisherFilters,
  ExtinguisherSize,
  ExtinguisherType,
  FireExtinguisher,
  PaginatedResult,
} from '@/types';

export interface CreateExtinguisherPayload {
  serialNumber: string;
  location: string;
  type: ExtinguisherType;
  size: ExtinguisherSize;
  installationDate: string;
  expiryDate: string;
}

export type UpdateExtinguisherPayload = Partial<
  CreateExtinguisherPayload & {
    status: FireExtinguisher['status'];
    assignedUserId: string | null;
  }
>;

export const extinguisherService = {
  /** Admin/inspector view: all extinguishers with filters. */
  listAll: (params: ExtinguisherFilters) =>
    apiClient
      .get<PaginatedResult<FireExtinguisher>>('/extinguishers', { params })
      .then((r) => r.data),

  /** End-user view: extinguishers assigned to the current user. */
  listMine: (params: ExtinguisherFilters) =>
    apiClient
      .get<PaginatedResult<FireExtinguisher>>('/extinguishers/mine', { params })
      .then((r) => r.data),

  /** Fetch a single extinguisher by id. */
  getById: (id: string) =>
    apiClient.get<FireExtinguisher>(`/extinguishers/${id}`).then((r) => r.data),

  /** Register a new extinguisher in inventory. */
  create: (payload: CreateExtinguisherPayload) =>
    apiClient.post<FireExtinguisher>('/extinguishers', payload).then((r) => r.data),

  /** Partial update of fields or assignment status. */
  update: (id: string, payload: UpdateExtinguisherPayload) =>
    apiClient.patch<FireExtinguisher>(`/extinguishers/${id}`, payload).then((r) => r.data),

  /** Remove an extinguisher record. */
  remove: (id: string) => apiClient.delete(`/extinguishers/${id}`).then((r) => r.data),

  /** Assign extinguisher custody to a user. */
  assignUser: (id: string, userId: string) =>
    apiClient
      .patch<FireExtinguisher>(`/extinguishers/${id}/assign`, { userId })
      .then((r) => r.data),

  /** Clear assignment so the unit is unassigned. */
  unassign: (id: string) =>
    apiClient.patch<FireExtinguisher>(`/extinguishers/${id}/unassign`).then((r) => r.data),
};
