// FEMS logo mark and extinguisher icon SVG.
import { cn } from '@/utils';

type BrandMarkProps = {
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
  compact?: boolean;
  variant?: 'light' | 'dark';
  className?: string;
};

/** Tailwind classes for icon and typography at each brand size. */
const sizes = {
  sm: { icon: 'h-8 w-8', title: 'text-sm', sub: 'text-[10px]' },
  md: { icon: 'h-10 w-10', title: 'text-sm', sub: 'text-xs' },
  lg: { icon: 'h-14 w-14', title: 'text-xl', sub: 'text-sm' },
};

/** Decorative extinguisher glyph used in the brand mark and auth layout. */
export function ExtinguisherIcon({ className }: { className?: string }) {
  // Render
  return (
    <svg viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden>
      <rect x="12" y="4" width="16" height="5" rx="1.5" fill="#ca8a04" />
      <rect x="10" y="9" width="20" height="24" rx="3" fill="#b91c1c" />
      <rect x="13" y="12" width="14" height="14" rx="2" fill="#7f1d1d" />
      <path d="M20 26v8M17 34h6" stroke="#ca8a04" strokeWidth="2" strokeLinecap="round" />
      <circle cx="20" cy="19" r="2.5" fill="#fef2f2" />
    </svg>
  );
}

/** FEMS wordmark with optional subtitle; supports sidebar and auth sizing. */
export function BrandMark({
  size = 'md',
  showText = true,
  compact = false,
  variant = 'dark',
  className,
}: BrandMarkProps) {
  const s = sizes[size];
  const titleClass = variant === 'light' ? 'text-white' : 'text-stone-900 dark:text-white';
  const subClass = variant === 'light' ? 'text-stone-400' : 'text-stone-500';

  // Render
  return (
    <div className={cn('flex items-center gap-3', className)}>
      <div
        className={cn(
          'flex shrink-0 items-center justify-center rounded-md border border-brand-800/40 bg-neutral-900',
          s.icon,
        )}
      >
        <ExtinguisherIcon className="h-[70%] w-[70%]" />
      </div>
      {showText && (
        <div className="min-w-0">
          <p className={cn('font-display font-bold uppercase leading-none', s.title, titleClass)}>
            FEMS
          </p>
          <p className={cn('mt-0.5 font-medium uppercase tracking-wider', s.sub, subClass)}>
            {compact ? 'Safety Portal' : 'Fire Extinguisher Management'}
          </p>
        </div>
      )}
    </div>
  );
}
