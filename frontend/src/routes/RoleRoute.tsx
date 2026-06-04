// Restricts child routes to allowed user roles.
import { Navigate, Outlet } from 'react-router';
import { useAuth } from '@/hooks/useAuth';
import type { UserRole } from '@/types';

interface RoleRouteProps {
  roles: UserRole[];
}

/** Outlet guard: redirects to dashboard when the signed-in role is not allowed. */
export function RoleRoute({ roles }: RoleRouteProps) {
  // Hooks
  const { user } = useAuth();

  // Role check
  if (!user || !roles.includes(user.role)) {
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
}
