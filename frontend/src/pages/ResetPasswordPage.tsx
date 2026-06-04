// Set new password from reset link token.
import { type FormEvent, useState } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { authService } from '@/services/authService';

export function ResetPasswordPage() {
  // Hooks
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const token = params.get('token') ?? '';
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Handlers
  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await authService.resetPassword({ token, password, confirmPassword });
      navigate('/login', { state: { message: 'Password reset. You can sign in.' } });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  if (!token) {
    return <p className="text-sm text-muted">Invalid reset link.</p>;
  }

  // Render
  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <h2 className="font-display text-xl font-bold uppercase">Reset password</h2>
      {error && <p className="text-sm text-brand-700">{error}</p>}
      <Input label="New password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
      <Input
        label="Confirm password"
        type="password"
        value={confirmPassword}
        onChange={(e) => setConfirmPassword(e.target.value)}
        required
      />
      <Button type="submit" className="w-full" loading={loading}>
        Reset password
      </Button>
      <p className="text-center text-sm">
        <Link to="/login">Sign in</Link>
      </p>
    </form>
  );
}
