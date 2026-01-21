/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_TUYA_APP_KEY: string
  readonly VITE_TUYA_APP_SECRET: string
  readonly VITE_TUYA_BASE_URL: string
  // Add other env variables here as needed
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}