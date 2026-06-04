// Sign-in form with role selection and verification resend.
import { type FormEvent, useEffect, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router';
import { AuthAlert } from '@/components/auth/AuthAlert';
import { AuthFormFooter, AuthFormLink } from '@/components/auth/AuthFormFooter';
import { AuthPageHeader } from '@/components/auth/AuthPageHeader';
import { RoleSelector } from '@/components/RoleSelector';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import {
  DEFAULT_LOGIN_ROLE,
  LOGIN_ROLE_OPTIONS,
  applyRoleToSearchParams,
  parseRoleParam,
} from '@/constants/roles';
import { authService } from '@/services/authService';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { clearAuthError, clearRegisterMessage, login } from '@/store/slices/authSlice';
import type { UserRole } from '@/types';
import { roleLabel } from '@/utils/roles';

export function LoginPage() {
  // Hooks
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const { loading, error } = useAppSelector((state) => state.auth);
  const state = location.state as {
    registered?: boolean;
    verify?: boolean;
    verified?: boolean;
    email?: string;
    role?: UserRole;
    verificationPreviewUrl?: string;
  } | null;

  const role =
    parseRoleParam(searchParams.get('role')) ?? state?.role ?? DEFAULT_LOGIN_ROLE;

  // Sync role from registration redirect into URL
  useEffect(() => {
    if (searchParams.get('role') || !state?.role) return;
    setSearchParams(applyRoleToSearchParams(searchParams, state.role), { replace: true });
    // Sync role from registration redirect once; URL is source of truth afterward.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- intentional mount-only sync
  }, []);

  // Handlers
  const handleRoleChange = (nextRole: UserRole) => {
    setSearchParams((prev) => applyRoleToSearchParams(prev, nextRole), { replace: true });
  };
  const [email, setEmail] = useState(state?.email ?? '');
  const [password, setPassword] = useState('');
  const [resendLoading, setResendLoading] = useState(false);
  const [resendMessage, setResendMessage] = useState<string | null>(null);

  // Clear register message on unmount
  useEffect(() => {
    return () => {
      dispatch(clearRegisterMessage());
    };
  }, [dispatch]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    dispatch(clearAuthError());
    setResendMessage(null);
    const result = await dispatch(login({ email, password, role }));
    if (login.fulfilled.match(result)) navigate('/dashboard');
  };

  const handleResend = async () => {
    if (!email.trim()) {
      setResendMessage('Enter your email address first.');
      return;
    }
    setResendLoading(true);
    setResendMessage(null);
    try {
      const data = await authService.resendVerification(email.trim());
      setResendMessage(data.message);
    } catch (err) {
      setResendMessage((err as Error).message);
    } finally {
      setResendLoading(false);
    }
  };

  const showResend =
    state?.verify ||
    state?.registered ||
    (error && error.toLowerCase().includes('verify'));

  const registerLink =
    role === 'admin' ? '/register' : `/register?role=${role}`;

  // Render
  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <AuthPageHeader
        title="Sign in"
        description={
          <>
            Choose your role, then enter the email and password for that account.
          </>
        }
      />

      <RoleSelector
        label="Sign in as"
        options={LOGIN_ROLE_OPTIONS}
        value={role}
        onChange={handleRoleChange}
      />

      {state?.verified && (
        <AuthAlert variant="success">
          Email verified. Sign in as <strong>{roleLabel(state.role ?? role)}</strong>.
        </AuthAlert>
      )}

      {state?.registered && state?.verify && (
        <AuthAlert variant="success" className="space-y-2 py-3">
          <p>
            Registration complete. Verify your email, then sign in as{' '}
            <strong>{roleLabel(state.role ?? role)}</strong>.
          </p>
          {state.verificationPreviewUrl ? (
            <p>
              <strong>Dev:</strong>{' '}
              <a
                href={state.verificationPreviewUrl}
                target="_blank"
                rel="noreferrer"
                className="font-semibold underline break-all"
              >
                View verification email
              </a>
            </p>
          ) : (
            <p>Check your inbox for the verification link, or use Resend below.</p>
          )}
        </AuthAlert>
      )}

      {error && <AuthAlert variant="error">{error}</AuthAlert>}

      {resendMessage && <AuthAlert variant="info">{resendMessage}</AuthAlert>}

      <Input
        label="Email"
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        required
        autoComplete="email"
      />
      <Input
        label="Password"
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        required
        autoComplete="current-password"
      />

      <Button type="submit" className="w-full" loading={loading}>
        Sign in as {roleLabel(role)}
      </Button>

      {showResend && (
        <Button
          type="button"
          variant="secondary"
          className="w-full"
          loading={resendLoading}
          onClick={handleResend}
        >
          Resend verification email
        </Button>
      )}

      <AuthFormFooter>
        <AuthFormLink to="/forgot-password">Forgot password?</AuthFormLink>
      </AuthFormFooter>

      <AuthFormFooter>
        Need an account? <AuthFormLink to={registerLink}>Register</AuthFormLink>
        {role !== 'admin' && (
          <span className="mt-1 block text-xs">
            Administrator accounts are created by your organization, not via registration.
          </span>
        )}
      </AuthFormFooter>
    </form>
  );
}
