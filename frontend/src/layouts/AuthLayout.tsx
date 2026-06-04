// Layout wrapper for login and registration pages.
import { Outlet } from 'react-router';
import { ExtinguisherIcon } from '@/components/BrandMark';

/** Centered card layout for unauthenticated routes. */
export function AuthLayout() {
  // Render
  return (
    <div className="relative min-h-screen bg-neutral-950">
      <div
        className="pointer-events-none absolute inset-0 bg-auth-grid bg-auth-grid opacity-100"
        aria-hidden
      />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-2 bg-safety-stripes" aria-hidden />

      <div className="relative flex min-h-screen items-center justify-center px-4 py-12">
        <div className="w-full max-w-md">
          <div className="mb-8 flex flex-col items-center text-center">
            <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-lg border border-neutral-700 bg-neutral-900 shadow-panel-dark">
              <ExtinguisherIcon className="h-11 w-11" />
            </div>
            <h1 className="font-display text-2xl font-bold uppercase tracking-wide text-white">
              Fire Extinguisher Management
            </h1>
            <p className="mt-2 max-w-sm text-sm text-stone-400">
              Inventory, inspections, and maintenance for your safety equipment
            </p>
          </div>
          <div className="surface-card rounded-lg p-6 dark:border-neutral-700">
            <Outlet />
          </div>
          <p className="mt-6 text-center text-xs uppercase tracking-widest text-stone-600">
            Fire Equipment Management System
          </p>
        </div>
      </div>
    </div>
  );
}
