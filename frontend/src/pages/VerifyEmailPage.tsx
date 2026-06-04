// Confirms email from verification link query token.
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Button } from '@/components/ui/Button';
import { authService } from '@/services/authService';

export function VerifyEmailPage() {
  // Hooks
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') ?? '';
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('');
  const [verifiedEmail, setVerifiedEmail] = useState<string | undefined>();

  // Verify token on mount
  useEffect(() => {
    if (!token) {
      setStatus('error');
      setMessage('Missing verification token. Use the link from your email.');
      return;
    }

    authService
      .verifyEmail(token)
      .then((data) => {
        setStatus('success');
        setMessage(data.message);
        setVerifiedEmail(data.email);
      })
      .catch((err) => {
        setStatus('error');
        setMessage((err as Error).message);
      });
  }, [token]);

  // Render
  return (
    <div className="space-y-4 text-center">
      <h2 className="font-display text-xl font-bold uppercase text-stone-900 dark:text-white">
        Email verification
      </h2>

      {status === 'loading' && <p className="text-sm text-muted">Verifying your email…</p>}

      {status !== 'loading' && (
        <p
          className={
            status === 'success'
              ? 'text-sm text-green-800 dark:text-green-300'
              : 'text-sm text-brand-800 dark:text-brand-300'
          }
        >
          {message}
        </p>
      )}

      <Link
        to="/login"
        state={{ verified: status === 'success', email: verifiedEmail }}
      >
        <Button className="w-full">Go to sign in</Button>
      </Link>
    </div>
  );
}
