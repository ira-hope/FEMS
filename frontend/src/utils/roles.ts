// Display labels for user roles.
// Keeps auth headings and role selector copy aligned with API enum values.

import type { UserRole } from '@/types';

/** Human-readable role name for UI copy and headings. */
export function roleLabel(role: UserRole | undefined): string {
  if (role === 'admin') return 'Admin';
  if (role === 'inspector') return 'Inspector';
  if (role === 'user') return 'User';
  return role ?? '';
}
