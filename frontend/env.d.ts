/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** `'true'` shows the demo-account shortcuts on the login page. */
  readonly VITE_SHOW_DEMO_ACCOUNTS?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
