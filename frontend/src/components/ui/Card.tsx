// Card container and stat summary tile.
import { type HTMLAttributes, type ReactNode } from 'react';
import { cn } from '@/utils';

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  title?: string;
  description?: string;
  action?: ReactNode;
}

/** Panel with optional titled header and action slot. */
export function Card({ title, description, action, className, children, ...props }: CardProps) {
  // Render
  return (
    <div className={cn('surface-card', className)} {...props}>
      {(title || description || action) && (
        <div className="flex items-start justify-between gap-4 border-b border-subtle px-5 py-4">
          <div>
            {title && (
              <h3 className="font-display text-lg font-semibold uppercase text-stone-900 dark:text-white">
                {title}
              </h3>
            )}
            {description && <p className="mt-1 text-sm text-muted">{description}</p>}
          </div>
          {action}
        </div>
      )}
      <div className="p-5">{children}</div>
    </div>
  );
}

const statAccents = {
  brand: {
    border: 'border-l-brand-600',
    value: 'text-brand-700 dark:text-brand-400',
  },
  warning: {
    border: 'border-l-safety-amber',
    value: 'text-amber-800 dark:text-amber-400',
  },
  danger: {
    border: 'border-l-brand-900',
    value: 'text-brand-900 dark:text-brand-300',
  },
  neutral: {
    border: 'border-l-stone-400',
    value: 'text-stone-800 dark:text-stone-300',
  },
};

/** Dashboard metric tile with left accent border. */
export function StatCard({
  label,
  value,
  accent = 'brand',
}: {
  label: string;
  value: string | number;
  accent?: keyof typeof statAccents;
}) {
  const style = statAccents[accent];

  return (
    <div className={cn('surface-card border-l-4 p-5', style.border)}>
      <p className="text-xs font-semibold uppercase tracking-wider text-muted">{label}</p>
      <p className={cn('mt-2 font-display text-4xl font-bold', style.value)}>{value}</p>
    </div>
  );
}
