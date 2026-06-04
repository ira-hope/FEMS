// Requires authenticated, email-verified user.
import { Navigate, Outlet } from 'react-router';
import { useAuth } from '@/hooks/useAuth';

export function ProtectedRoute() {
  const { isAuthenticated, loading, initializing, user } = useAuth();

  // Loading
  if (loading || initializing) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-stone-100 dark:bg-neutral-950">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-brand-600 border-r-transparent" />
      </div>
    );
  }

  // Redirect unauthenticated users
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  // Redirect unverified users
  if (user && !user.emailVerified) {
    return (
      <Navigate
        to="/check-email"
        replace
        state={{ email: user.email, role: user.role, verify: true }}
      />
    );
  }

  // Render child routes
  return <Outlet />;
}
