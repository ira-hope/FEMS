// Form input, textarea, and select with labels.
import { type InputHTMLAttributes, forwardRef } from 'react';
import { cn } from '@/utils';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

/** Text field with optional label, auto-generated id, and inline error text. */
export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, className, id, ...props }, ref) => {
    // Derive id from label when caller does not pass one (for a11y)
    const inputId = id ?? label?.toLowerCase().replace(/\s+/g, '-');

    // Render
    return (
      <div className="space-y-1.5">
        {label && (
          <label htmlFor={inputId} className="block text-sm font-semibold uppercase tracking-wide text-stone-700 dark:text-stone-300">
            {label}
          </label>
        )}
        <input
          ref={ref}
          id={inputId}
          className={cn(
            'w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 shadow-sm transition placeholder:text-stone-400 focus-brand dark:border-neutral-700 dark:bg-neutral-950 dark:text-white',
            error && 'border-brand-600 focus:border-brand-600 focus:ring-brand-600/25',
            className,
          )}
          {...props}
        />
        {error && <p className="text-sm text-brand-700 dark:text-brand-400">{error}</p>}
      </div>
    );
  },
);

Input.displayName = 'Input';

interface TextAreaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
}

/** Multi-line text field with the same label/error pattern as Input. */
export function TextArea({ label, error, className, id, ...props }: TextAreaProps) {
  const inputId = id ?? label?.toLowerCase().replace(/\s+/g, '-');

  // Render
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={inputId} className="block text-sm font-semibold uppercase tracking-wide text-stone-700 dark:text-stone-300">
          {label}
        </label>
      )}
      <textarea
        id={inputId}
        className={cn(
          'w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 shadow-sm transition placeholder:text-stone-400 focus-brand dark:border-neutral-700 dark:bg-neutral-950 dark:text-white',
          error && 'border-brand-600',
          className,
        )}
        {...props}
      />
      {error && <p className="text-sm text-brand-700 dark:text-brand-400">{error}</p>}
    </div>
  );
}

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  options: { value: string; label: string }[];
}

/** Native select with labeled options list. */
export function Select({ label, error, options, className, id, ...props }: SelectProps) {
  const inputId = id ?? label?.toLowerCase().replace(/\s+/g, '-');

  // Render
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={inputId} className="block text-sm font-semibold uppercase tracking-wide text-stone-700 dark:text-stone-300">
          {label}
        </label>
      )}
      <select
        id={inputId}
        className={cn(
          'w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 shadow-sm focus-brand dark:border-neutral-700 dark:bg-neutral-950 dark:text-white',
          className,
        )}
        {...props}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {error && <p className="text-sm text-brand-700 dark:text-brand-400">{error}</p>}
    </div>
  );
}
