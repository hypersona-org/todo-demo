// The app's own client ID document, written into the build as /client.json.
//
// The app's client ID is the address of this document, so the app serves it from its own site instead of having
// Hypersona host one for it. Hypersona reads it when the app connects: the name and logo people see on the consent
// screen, the links to the terms and the privacy notice, and the one redirect address it may send people back to.
//
// The build writes it only when PUBLIC_URL names the address the app is served at, with its path and without a
// trailing slash, such as https://recall.hypersona.org or https://hypersona-org.github.io/todo-demo. A local build
// leaves it out: Hypersona only reads documents from a public https address.

const ADDRESS = /^https:\/\/[A-Za-z0-9.-]+(:[0-9]+)?(\/[A-Za-z0-9._~-]+)*$/

/** The terms and privacy notice of the service the app is part of: Thundr runs the app and Hypersona alike. */
export const TERMS = 'https://hypersona.org/legal/terms'
export const PRIVACY = 'https://hypersona.org/legal/privacy'

/** The address the app is served at: https, a host, an optional path, no trailing slash, query or fragment. */
export function address(value) {
  if (typeof value !== 'string' || !ADDRESS.test(value)) {
    throw new Error('PUBLIC_URL must be an address like https://host or https://host/path, without a trailing slash')
  }
  return value
}

/** The document for the app named `name`, served at `url`. Its redirect address is the app's own root. */
export function client(url, name) {
  return {
    client_id: `${url}/client.json`,
    client_name: name,
    client_uri: `${url}/`,
    logo_uri: `${url}/icon-512.png`,
    tos_uri: TERMS,
    policy_uri: PRIVACY,
    redirect_uris: [`${url}/`],
    grant_types: ['authorization_code', 'refresh_token'],
    response_types: ['code'],
    token_endpoint_auth_method: 'none',
    scope: 'openid',
  }
}

/** A Vite plugin that adds client.json to a build when PUBLIC_URL is set. */
export function clientDocument(name, env = process.env) {
  return {
    name: 'client-document',
    apply: 'build',
    generateBundle() {
      if (!env.PUBLIC_URL) return
      const source = `${JSON.stringify(client(address(env.PUBLIC_URL), name), null, 2)}\n`
      this.emitFile({ type: 'asset', fileName: 'client.json', source })
    },
  }
}
