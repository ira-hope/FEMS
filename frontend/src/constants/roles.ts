// Auth role options and URL query helpers.
import type { UserRole } from '@/types';

export type AuthRoleOption = {
  value: UserRole;
  label: string;
  description: string;
};

/** Roles users may pick when signing in (must match account role). */
export const LOGIN_ROLE_OPTIONS: AuthRoleOption[] = [
  {
    value: 'admin',
    label: 'Administrator',
    description: 'Manage users, extinguishers, and system data',
  },
  {
    value: 'inspector',
    label: 'Inspector',
    description: 'Conduct inspections and log maintenance',
  },
  {
    value: 'user',
    label: 'User',
    description: 'View equipment and schedule inspections',
  },
];

/** Roles available on public registration (admin is not allowed). */
export const REGISTER_ROLE_OPTIONS: AuthRoleOption[] = LOGIN_ROLE_OPTIONS.filter(
  (o) => o.value !== 'admin',
);

export function parseRoleParam(value: string | null): UserRole | null {
  if (value === 'admin' || value === 'inspector' || value === 'user') {
    return value;
  }
  return null;
}

export const DEFAULT_LOGIN_ROLE: UserRole = 'user';
export const DEFAULT_REGISTER_ROLE: UserRole = 'user';

/** Keep `?role=` in sync with the selected auth role (omit param for the default role). */
export function applyRoleToSearchParams(
  params: URLSearchParams,
  role: UserRole,
  defaultRole: UserRole = DEFAULT_LOGIN_ROLE,
): URLSearchParams {
  const next = new URLSearchParams(params);
  if (role === defaultRole) {
    next.delete('role');
  } else {
    next.set('role', role);
  }
  return next;
}
