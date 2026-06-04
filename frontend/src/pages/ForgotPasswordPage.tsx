// Request a password reset email.
import { type FormEvent, useState } from 'react';
import { Link } from 'react-router';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { authService } from '@/services/authService';

export function ForgotPasswordPage() {
  // State
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Handlers
  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);
    setPreviewUrl(null);
    try {
      const res = await authService.forgotPassword(email);
      setMessage(res.message);
      if (res.resetPreviewUrl) setPreviewUrl(res.resetPreviewUrl);
    } catch (err) {
      setMessage((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  // Render
  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <h2 className="font-display text-xl font-bold uppercase">Forgot password</h2>
      {message && <p className="text-sm text-muted">{message}</p>}
      {previewUrl && (
        <a href={previewUrl} className="text-sm font-semibold text-brand-600" target="_blank" rel="noreferrer">
          Open reset link (dev preview)
        </a>
      )}
      <Input label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
      <Button type="submit" className="w-full" loading={loading}>
        Send reset link
      </Button>
      <p className="text-center text-sm">
        <Link to="/login">Back to sign in</Link>
      </p>
    </form>
  );
}
