// Set password for admin-invited accounts via token link.
import { type FormEvent, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { authService } from '@/services/authService';

export function CompleteAccountPage() {
  // Hooks
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get('token') ?? '';
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Handlers
  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);

    if (!token) {
      setError('Invalid invitation link. Ask your administrator for a new invitation.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Password and confirm password must match.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }

    setLoading(true);
    try {
      const data = await authService.completeAccount({ token, password, confirmPassword });
      navigate('/login', { state: { verified: true, email: data.email } });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  // Invalid token state
  if (!token) {
    return (
      <div className="space-y-4 text-center">
        <h2 className="font-display text-xl font-bold uppercase text-stone-900 dark:text-white">
          Invalid link
        </h2>
        <p className="text-sm text-muted">This invitation link is missing or invalid.</p>
        <Link to="/login" className="text-sm font-semibold text-brand-700 dark:text-brand-400">
          Go to sign in
        </Link>
      </div>
    );
  }

  // Render form
  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <h2 className="font-display text-xl font-bold uppercase text-stone-900 dark:text-white">
          Activate your account
        </h2>
        <p className="text-sm text-muted">
          Confirm your email and choose a password to finish setting up your FEMS account.
        </p>
      </div>

      {error && (
        <div className="rounded-md border border-brand-300 bg-brand-50 px-3 py-2 text-sm text-brand-900 dark:border-brand-900 dark:bg-brand-950/40 dark:text-brand-200">
          {error}
        </div>
      )}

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
        Activate account
      </Button>

      <p className="text-center text-sm text-muted">
        Already activated?{' '}
        <Link to="/login" className="font-semibold text-brand-700 dark:text-brand-400">
          Sign in
        </Link>
      </p>
    </form>
  );
}
