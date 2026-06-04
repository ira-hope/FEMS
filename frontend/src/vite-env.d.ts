// Vite client types and environment variable declarations.
/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Backend API base URL; defaults to `/api` in apiClient when unset. */
  readonly VITE_API_URL: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
