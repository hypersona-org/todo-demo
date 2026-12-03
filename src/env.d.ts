/// <reference types="vite/client" />
interface ImportMetaEnv {
  /** The Hypersona service. Defaults to https://app.hypersona.org. */
  readonly VITE_HYPERSONA?: string
  /**
   * A client ID other than the app's own `client.json`, such as one Hypersona hosts for a local run on
   * http://localhost:5173/. Leave it empty to use the document the app serves.
   */
  readonly VITE_CLIENT_ID?: string
}
