// Styled alert box for auth form messages.
import { cn } from '@/utils';

type AuthAlertVariant = 'error' | 'success' | 'info';

type AuthAlertProps = {
  variant?: AuthAlertVariant;
  children: React.ReactNode;
  className?: string;
};

const variantStyles: Record<AuthAlertVariant, string> = {
  error:
    'border-brand-300 bg-brand-50 text-brand-900 dark:border-brand-900 dark:bg-brand-950/40 dark:text-brand-200',
  success:
    'border-green-300 bg-green-50 text-green-900 dark:border-green-900 dark:bg-green-950/40 dark:text-green-200',
  info: 'border-stone-300 bg-stone-50 text-stone-800 dark:border-neutral-700 dark:bg-neutral-900 dark:text-stone-200',
};

/** Inline feedback on auth forms (error, success, or info). */
export function AuthAlert({ variant = 'error', children, className }: AuthAlertProps) {
  // Render
  return (
    <div
      className={cn(
        'rounded-md border px-3 py-2 text-sm',
        variantStyles[variant],
        className,
      )}
      role={variant === 'error' ? 'alert' : 'status'}
    >
      {children}
    </div>
  );
}
