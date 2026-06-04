// Self-service registration for user and inspector roles.
import { type FormEvent, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { AuthAlert } from '@/components/auth/AuthAlert';
import { AuthFormFooter, AuthFormLink } from '@/components/auth/AuthFormFooter';
import { AuthPageHeader } from '@/components/auth/AuthPageHeader';
import { RoleSelector } from '@/components/RoleSelector';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import {
  DEFAULT_REGISTER_ROLE,
  REGISTER_ROLE_OPTIONS,
  applyRoleToSearchParams,
  parseRoleParam,
} from '@/constants/roles';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { clearAuthError, register } from '@/store/slices/authSlice';
import type { RegisterPayload, UserRole } from '@/types';
import { roleLabel } from '@/utils/roles';
import { validateNewPassword } from '@/utils/passwordValidation';

export function RegisterPage() {
  // Hooks
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { loading, error } = useAppSelector((state) => state.auth);

  const urlRole = parseRoleParam(searchParams.get('role')) ?? DEFAULT_REGISTER_ROLE;
  const role: RegisterPayload['role'] = urlRole === 'admin' ? 'user' : urlRole;

  const handleRoleChange = (nextRole: UserRole) => {
    if (nextRole === 'admin') return;
    setSearchParams((prev) => applyRoleToSearchParams(prev, nextRole, DEFAULT_REGISTER_ROLE), {
      replace: true,
    });
  };
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  // Handlers
  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    dispatch(clearAuthError());
    setFormError(null);

    const passwordError = validateNewPassword(password, confirmPassword);
    if (passwordError) {
      setFormError(passwordError);
      return;
    }

    const result = await dispatch(
      register({ firstName, lastName, email, password, confirmPassword, role }),
    );
    if (register.fulfilled.match(result)) {
      navigate('/check-email', {
        state: {
          email,
          role,
          verificationPreviewUrl: result.payload.verificationPreviewUrl,
        },
      });
    }
  };

  const displayError = formError ?? error;

  // Render
  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <AuthPageHeader
        title="Create account"
        description={
          <>
            Choose whether you are a facility <strong>user</strong> or an{' '}
            <strong>inspector</strong>. We send a verification email before you can sign in.
          </>
        }
      />

      <RoleSelector
        label="Register as"
        options={REGISTER_ROLE_OPTIONS}
        value={role}
        onChange={handleRoleChange}
      />

      {displayError && <AuthAlert variant="error">{displayError}</AuthAlert>}

      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label="First name"
          value={firstName}
          onChange={(e) => setFirstName(e.target.value)}
          required
          autoComplete="given-name"
        />
        <Input
          label="Last name"
          value={lastName}
          onChange={(e) => setLastName(e.target.value)}
          required
          autoComplete="family-name"
        />
      </div>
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
        minLength={8}
        autoComplete="new-password"
      />
      <Input
        label="Confirm password"
        type="password"
        value={confirmPassword}
        onChange={(e) => setConfirmPassword(e.target.value)}
        required
        minLength={8}
        autoComplete="new-password"
      />

      <Button type="submit" className="w-full" loading={loading}>
        Create {roleLabel(role)} account
      </Button>

      <AuthFormFooter>
        Already have an account?{' '}
        <AuthFormLink to={`/login?role=${role}`}>Sign in</AuthFormLink>
        <span className="mt-1 block text-xs">
          Administrator accounts are created by your organization, not via registration.
        </span>
      </AuthFormFooter>
    </form>
  );
}
