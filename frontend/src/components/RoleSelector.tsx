// Radio group for choosing auth role on login/register.
import type { UserRole } from '@/types';
import type { AuthRoleOption } from '@/constants/roles';
import { cn } from '@/utils';

type RoleSelectorProps = {
  label?: string;
  options: AuthRoleOption[];
  value: UserRole;
  onChange: (role: UserRole) => void;
};

/** Radio list for admin / inspector / user on login and register. */
export function RoleSelector({ label = 'I am signing in as', options, value, onChange }: RoleSelectorProps) {
  // Render
  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-medium text-stone-700 dark:text-stone-300">{label}</legend>
      <div className="grid gap-2">
        {options.map((option) => {
          const selected = value === option.value;
          return (
            <label
              key={option.value}
              className={cn(
                'flex cursor-pointer gap-3 rounded-md border px-3 py-2.5 transition',
                selected
                  ? 'border-brand-600 bg-brand-50 ring-1 ring-brand-600 dark:border-brand-500 dark:bg-brand-950/50 dark:ring-brand-500'
                  : 'border-stone-200 bg-white hover:border-stone-300 dark:border-neutral-700 dark:bg-neutral-900 dark:hover:border-neutral-600',
              )}
            >
              <input
                type="radio"
                name="auth-role"
                value={option.value}
                checked={selected}
                onChange={() => onChange(option.value)}
                className="mt-1 h-4 w-4 shrink-0 accent-brand-700"
              />
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-stone-900 dark:text-white">
                  {option.label}
                </span>
                <span className="block text-xs text-muted">{option.description}</span>
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
