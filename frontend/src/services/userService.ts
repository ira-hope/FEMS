// HTTP calls for user listing (admin).
// Inspector assignment dropdowns use this list to pick assignees.

import apiClient from './apiClient';
import type { ListQuery, PaginatedResult, User } from '@/types';

export const userService = {
  /** Paginated user directory (admin only). */
  list: (params: ListQuery) =>
    apiClient.get<PaginatedResult<User>>('/users', { params }).then((r) => r.data),

  /** Verified inspectors for scheduling inspections (user, admin). */
  listInspectors: () =>
    apiClient.get<User[]>('/users/inspectors').then((r) => r.data),
};
