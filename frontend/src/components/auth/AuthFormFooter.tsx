// Footer text and links below auth forms.
import { Link } from 'react-router';
import { cn } from '@/utils';

type AuthFormFooterProps = {
  children: React.ReactNode;
  className?: string;
};

/** Centered muted paragraph for secondary auth copy (e.g. "Already have an account?"). */
export function AuthFormFooter({ children, className }: AuthFormFooterProps) {
  // Render
  return (
    <p className={cn('text-center text-sm text-muted', className)}>{children}</p>
  );
}

/** Inline link styled for auth footers, using React Router navigation. */
export function AuthFormLink({
  to,
  children,
}: {
  to: string;
  children: React.ReactNode;
}) {
  // Render
  return (
    <Link
      to={to}
      className="font-semibold text-brand-700 hover:text-brand-600 dark:text-brand-400"
    >
      {children}
    </Link>
  );
}
