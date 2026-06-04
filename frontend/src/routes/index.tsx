// Application route definitions and role guards.
import { Navigate, createBrowserRouter } from 'react-router';
import { AppLayout } from '@/layouts/AppLayout';
import { AuthLayout } from '@/layouts/AuthLayout';
import { ProtectedRoute } from '@/routes/ProtectedRoute';
import { RoleRoute } from '@/routes/RoleRoute';
import { LoginPage } from '@/pages/LoginPage';
import { RegisterPage } from '@/pages/RegisterPage';
import { DashboardPage } from '@/pages/DashboardPage';
import { ExtinguishersPage } from '@/pages/ExtinguishersPage';
import { ReportsPage } from '@/pages/ReportsPage';
import { UsersPage } from '@/pages/UsersPage';
import { VerifyEmailPage } from '@/pages/VerifyEmailPage';
import { CheckEmailPage } from '@/pages/CheckEmailPage';
import { CompleteAccountPage } from '@/pages/CompleteAccountPage';
import { ProfilePage } from '@/pages/ProfilePage';
import { ForgotPasswordPage } from '@/pages/ForgotPasswordPage';
import { ResetPasswordPage } from '@/pages/ResetPasswordPage';
import { InspectionsPage } from '@/pages/InspectionsPage';
import { MaintenancePage } from '@/pages/MaintenancePage';

/** Browser router: public auth routes, protected app shell, and role-gated sections. */
export const router = createBrowserRouter([
  // Public auth (no session required)
  {
    element: <AuthLayout />,
    children: [
      { path: '/login', element: <LoginPage /> },
      { path: '/register', element: <RegisterPage /> },
      { path: '/verify-email', element: <VerifyEmailPage /> },
      { path: '/check-email', element: <CheckEmailPage /> },
      { path: '/complete-account', element: <CompleteAccountPage /> },
      { path: '/forgot-password', element: <ForgotPasswordPage /> },
      { path: '/reset-password', element: <ResetPasswordPage /> },
    ],
  },
  // Authenticated app
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <AppLayout />,
        children: [
          { index: true, element: <Navigate to="/dashboard" replace /> },
          { path: 'dashboard', element: <DashboardPage /> },
          { path: 'extinguishers', element: <ExtinguishersPage /> },
          { path: 'inspections', element: <InspectionsPage /> },
          { path: 'profile', element: <ProfilePage /> },
          {
            element: <RoleRoute roles={['inspector', 'admin']} />,
            children: [{ path: 'maintenance', element: <MaintenancePage /> }],
          },
          {
            element: <RoleRoute roles={['admin']} />,
            children: [{ path: 'users', element: <UsersPage /> }],
          },
          {
            element: <RoleRoute roles={['admin', 'inspector']} />,
            children: [{ path: 'reports', element: <ReportsPage /> }],
          },
        ],
      },
    ],
  },
  // Unknown paths → dashboard (ProtectedRoute redirects guests to login)
  { path: '*', element: <Navigate to="/dashboard" replace /> },
]);
