/// <reference types="vite/client" />
interface ImportMetaEnv {
  /** The Hypersona service. Defaults to https://app.hypersona.org. */
  readonly VITE_HYPERSONA?: string
  /** Your app's client ID from the Developer area, such as https://app.hypersona.org/clients/you/todos. */
  readonly VITE_CLIENT_ID: string
}
