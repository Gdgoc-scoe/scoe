/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** API origin when the frontend and API are on different domains. Leave empty to use the same origin (/api). */
  readonly VITE_API_URL?: string
}
