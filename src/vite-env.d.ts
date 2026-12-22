/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** URL de base de l'API backend (défaut : http://localhost:8080/api). */
  readonly VITE_API_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
