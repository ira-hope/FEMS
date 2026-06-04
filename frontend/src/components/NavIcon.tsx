// Sidebar navigation icons by name.
import type { ReactElement, SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement>;

const base = 'h-5 w-5 shrink-0';

/** Renders a named sidebar icon; falls back to dashboard when name is unknown. */
export function NavIcon({ name, ...props }: IconProps & { name: string }) {
  const icons: Record<string, ReactElement> = {
    dashboard: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" {...props}>
        <rect x="3" y="3" width="8" height="8" rx="1" />
        <rect x="13" y="3" width="8" height="5" rx="1" />
        <rect x="13" y="10" width="8" height="11" rx="1" />
        <rect x="3" y="13" width="8" height="8" rx="1" />
      </svg>
    ),
    users: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" {...props}>
        <circle cx="9" cy="8" r="3" />
        <path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6" />
        <circle cx="17" cy="9" r="2.5" />
        <path d="M14 20c.4-2.5 2-4 5-4" />
      </svg>
    ),
    customers: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" {...props}>
        <path d="M4 6h16M4 12h10M4 18h14" />
        <circle cx="18" cy="12" r="2" />
      </svg>
    ),
    extinguishers: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" {...props}>
        <rect x="8" y="2" width="8" height="3" rx="1" />
        <rect x="7" y="5" width="10" height="14" rx="2" />
        <path d="M12 15v6M10 21h4" />
      </svg>
    ),
    notifications: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" {...props}>
        <path d="M12 3a5 5 0 00-5 5v3l-2 3h14l-2-3V8a5 5 0 00-5-5z" />
        <path d="M10 21h4" />
      </svg>
    ),
    renewals: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" {...props}>
        <path d="M4 12a8 8 0 0113.5-5.7M20 12a8 8 0 01-13.5 5.7" />
        <path d="M16 4h4v4M8 20H4v-4" />
      </svg>
    ),
    compliance: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" {...props}>
        <path d="M12 3L3 7v6c0 5 4 8 9 10 5-2 9-5 9-10V7l-9-4z" />
        <path d="M12 10v5M12 8h.01" />
      </svg>
    ),
    reports: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" {...props}>
        <path d="M7 4h7l5 5v13a1 1 0 01-1 1H7a1 1 0 01-1-1V5a1 1 0 011-1z" />
        <path d="M14 4v5h5M9 13h6M9 17h4" />
      </svg>
    ),
    settings: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" {...props}>
        <circle cx="12" cy="12" r="3" />
        <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
      </svg>
    ),
  };

  // Render
  return <span className={base}>{icons[name] ?? icons.dashboard}</span>;
}
