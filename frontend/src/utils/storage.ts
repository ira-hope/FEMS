// Local storage for auth tokens and theme preference.
const ACCESS_TOKEN_KEY = 'fems_access_token';
const REFRESH_TOKEN_KEY = 'fems_refresh_token';
const THEME_KEY = 'fems_theme';

/** JWT pair persisted across page reloads until logout or refresh failure. */
export const tokenStorage = {
  getAccessToken: () => localStorage.getItem(ACCESS_TOKEN_KEY),
  setAccessToken: (token: string) => localStorage.setItem(ACCESS_TOKEN_KEY, token),
  getRefreshToken: () => localStorage.getItem(REFRESH_TOKEN_KEY),
  setRefreshToken: (token: string) => localStorage.setItem(REFRESH_TOKEN_KEY, token),
  clear: () => {
    localStorage.removeItem(ACCESS_TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
  },
};

/** User theme override; falls back to system prefers-color-scheme. */
export const themeStorage = {
  get: (): 'light' | 'dark' => {
    const stored = localStorage.getItem(THEME_KEY);
    if (stored === 'dark' || stored === 'light') return stored;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  },
  set: (theme: 'light' | 'dark') => localStorage.setItem(THEME_KEY, theme),
};

/** Sync `dark` class on document root for Tailwind dark mode. */
export function applyTheme(theme: 'light' | 'dark') {
  document.documentElement.classList.toggle('dark', theme === 'dark');
}
