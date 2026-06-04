// Root app: theme, session restore, router.
import { useEffect } from 'react';
import { RouterProvider } from 'react-router';
import { router } from '@/routes';
import { useAppDispatch } from '@/store/hooks';
import { fetchCurrentUser, sessionExpired } from '@/store/slices/authSlice';
import { applyTheme, themeStorage } from '@/utils/storage';

export default function App() {
  const dispatch = useAppDispatch();

  // Bootstrap theme and auth; listen for global logout
  useEffect(() => {
    applyTheme(themeStorage.get());
    dispatch(fetchCurrentUser());

    const onLogout = () => dispatch(sessionExpired());
    window.addEventListener('auth:logout', onLogout);
    return () => window.removeEventListener('auth:logout', onLogout);
  }, [dispatch]);

  // Render
  return <RouterProvider router={router} />;
}
