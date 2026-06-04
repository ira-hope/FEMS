// Authenticated shell with sidebar navigation.
import { useState } from 'react';
import { NavLink, Outlet } from 'react-router';
import { BrandMark } from '@/components/BrandMark';
import { NavIcon } from '@/components/NavIcon';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { useAuth } from '@/hooks/useAuth';
import { useDarkMode } from '@/hooks/useDarkMode';
import { useAppDispatch } from '@/store/hooks';
import { logout } from '@/store/slices/authSlice';
import { roleLabel } from '@/utils/roles';
import { cn } from '@/utils';
import type { UserRole } from '@/types';

type NavLinkDef = { to: string; label: string; icon: string };

const adminLinks: NavLinkDef[] = [
  { to: '/dashboard', label: 'Dashboard', icon: 'dashboard' },
  { to: '/users', label: 'Users', icon: 'users' },
  { to: '/extinguishers', label: 'Extinguishers', icon: 'extinguishers' },
  { to: '/inspections', label: 'Inspections', icon: 'renewals' },
  { to: '/reports', label: 'Reports', icon: 'reports' },
  { to: '/profile', label: 'Profile', icon: 'users' },
];

const inspectorLinks: NavLinkDef[] = [
  { to: '/dashboard', label: 'Dashboard', icon: 'dashboard' },
  { to: '/extinguishers', label: 'Extinguishers', icon: 'extinguishers' },
  { to: '/inspections', label: 'Inspections', icon: 'renewals' },
  { to: '/maintenance', label: 'Maintenance', icon: 'compliance' },
  { to: '/reports', label: 'Reports', icon: 'reports' },
  { to: '/profile', label: 'Profile', icon: 'users' },
];

const userLinks: NavLinkDef[] = [
  { to: '/dashboard', label: 'Dashboard', icon: 'dashboard' },
  { to: '/extinguishers', label: 'My Extinguishers', icon: 'extinguishers' },
  { to: '/inspections', label: 'Schedule Inspection', icon: 'renewals' },
  { to: '/profile', label: 'Profile', icon: 'users' },
];

// Nav links per role
function linksForRole(role: UserRole | undefined): NavLinkDef[] {
  if (role === 'admin') return adminLinks;
  if (role === 'inspector') return inspectorLinks;
  return userLinks;
}

export function Sidebar() {
  // Hooks
  const { user } = useAuth();
  const { toggleTheme, isDark } = useDarkMode();
  const dispatch = useAppDispatch();
  const [logoutOpen, setLogoutOpen] = useState(false);
  const links = linksForRole(user?.role);

  // Handlers
  const confirmLogout = () => {
    dispatch(logout());
    setLogoutOpen(false);
  };

  // Render
  return (
    <aside className="flex h-full w-64 flex-col bg-neutral-950 text-stone-200">
      <div className="h-1 w-full bg-safety-stripes" aria-hidden />
      <div className="border-b border-neutral-800 px-4 py-5">
        <BrandMark size="md" variant="light" compact />
      </div>

      <nav className="flex-1 space-y-0.5 p-3">
        {links.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            className={({ isActive }) =>
              cn(
                'relative flex items-center gap-3 rounded-r-md py-2.5 pr-8 text-sm font-medium transition',
                isActive ? 'nav-link-active' : 'nav-link-idle',
              )
            }
          >
            <NavIcon name={link.icon} />
            {link.label}
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-neutral-800 p-4">
        <div className="mb-3 rounded-md border border-neutral-800 bg-neutral-900/80 p-3">
          <p className="truncate text-sm font-semibold text-white">{user?.fullName}</p>
          <p className="truncate text-xs text-stone-500">{user?.email}</p>
          <p className="mt-2 inline-block rounded bg-brand-900/80 px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest text-brand-200">
            {roleLabel(user?.role)}
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="secondary"
            size="sm"
            className="flex-1 border-neutral-700 bg-neutral-900 text-stone-200 hover:bg-neutral-800"
            onClick={toggleTheme}
          >
            {isDark ? 'Light' : 'Dark'}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="flex-1 text-stone-300 hover:bg-neutral-800 hover:text-white"
            onClick={() => setLogoutOpen(true)}
          >
            Logout
          </Button>
        </div>
      </div>

      <Modal
        open={logoutOpen}
        onClose={() => setLogoutOpen(false)}
        title="Log out"
        size="sm"
        footer={
          <div className="flex justify-end gap-2 border-t border-subtle px-5 py-4">
            <Button variant="secondary" onClick={() => setLogoutOpen(false)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={confirmLogout}>
              Logout
            </Button>
          </div>
        }
      >
        <p className="text-sm text-muted">Are you sure you want to logout?</p>
      </Modal>
    </aside>
  );
}

export function AppLayout() {
  // Render main content area
  return (
    <div className="flex min-h-screen bg-stone-100 dark:bg-neutral-950">
      <div className="hidden md:block">
        <Sidebar />
      </div>
      <main className="flex-1 overflow-auto">
        <header className="border-b border-stone-200 bg-white px-4 py-3 md:hidden dark:border-neutral-800 dark:bg-neutral-900">
          <div className="h-1 w-full max-w-[120px] rounded-full bg-safety-stripes" aria-hidden />
          <div className="mt-2">
            <BrandMark size="sm" showText />
          </div>
        </header>
        <Outlet />
      </main>
    </div>
  );
}
