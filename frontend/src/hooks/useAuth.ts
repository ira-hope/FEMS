// Auth state selector with role convenience flags.
import { useAppSelector } from '@/store/hooks';

/** Reads auth slice and exposes role booleans for conditional UI. */
export function useAuth() {
  // Redux auth slice
  const { user, isAuthenticated, loading, initializing, error } = useAppSelector(
    (state) => state.auth,
  );

  const isAdmin = user?.role === 'admin';
  const isInspector = user?.role === 'inspector';
  const isUser = user?.role === 'user';

  return {
    user,
    isAuthenticated,
    loading,
    initializing,
    error,
    isAdmin,
    isInspector,
    isUser,
  };
}
