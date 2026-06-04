// Post-registration screen to verify email before sign-in.
import { useState } from 'react';
import { Link, useLocation } from 'react-router';
import { AuthAlert } from '@/components/auth/AuthAlert';
import { AuthPageHeader } from '@/components/auth/AuthPageHeader';
import { Button } from '@/components/ui/Button';
import { authService } from '@/services/authService';
import type { UserRole } from '@/types';
import { roleLabel } from '@/utils/roles';

type LocationState = {
  email?: string;
  role?: UserRole;
  verificationPreviewUrl?: string;
};

export function CheckEmailPage() {
  // Hooks
  const location = useLocation();
  const state = (location.state as LocationState | null) ?? {};
  const email = state.email ?? '';
  const role = state.role ?? 'user';

  const [resendLoading, setResendLoading] = useState(false);
  const [resendMessage, setResendMessage] = useState<string | null>(null);

  // Handlers
  const handleResend = async () => {
    if (!email.trim()) {
      setResendMessage('Missing email address. Return to registration and try again.');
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

  // Render
  return (
    <div className="space-y-4">
      <AuthPageHeader
        title="Check your email"
        description={
          <>
            We sent a verification link to{' '}
            <strong className="break-all">{email || 'your address'}</strong>. Open it to verify
            your account, then sign in as <strong>{roleLabel(role)}</strong>.
          </>
        }
      />

      {state.verificationPreviewUrl && (
        <AuthAlert variant="info" className="space-y-2 py-3">
          <p>
            <strong>Development only:</strong> open this link if the email did not arrive in your
            inbox yet.
          </p>
          <a
            href={state.verificationPreviewUrl}
            target="_blank"
            rel="noreferrer"
            className="font-semibold underline break-all"
          >
            Open verification link
          </a>
        </AuthAlert>
      )}

      {resendMessage && <AuthAlert variant="info">{resendMessage}</AuthAlert>}

      <Button
        type="button"
        variant="secondary"
        className="w-full"
        loading={resendLoading}
        onClick={handleResend}
        disabled={!email.trim()}
      >
        Resend verification email
      </Button>

      <Link to={`/login?role=${role}`} state={{ verify: true, email, role }}>
        <Button className="w-full">Go to sign in</Button>
      </Link>
    </div>
  );
}
