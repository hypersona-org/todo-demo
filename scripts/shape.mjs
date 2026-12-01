// Pulls the shared todo shape from ShapeHub (the package, its JSON Schema and its JSON-LD context) and generates the
// typed binding in src/todo.ts from them. Runs before `npm run dev` and `npm run build`, so the app is always built
// against the shape exactly as ShapeHub serves it. Nothing here is published: the shape is shared, not ours.
import { execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'

const SHAPEHUB = process.env.SHAPEHUB ?? 'https://app.hypersona.org/shapes'
const PACKAGE = { slug: 'todo', version: '1.4.0', shape: 'Todo' }
const address = `${SHAPEHUB}/${PACKAGE.slug}/${PACKAGE.version}`

const files = {
  [`${PACKAGE.slug}.ttl`]: [address, 'text/turtle'],
  [`${PACKAGE.shape}.schema.json`]: [`${address}/${PACKAGE.shape}.schema.json`, 'application/schema+json'],
  [`${PACKAGE.shape}.context.jsonld`]: [`${address}/${PACKAGE.shape}.context.jsonld`, 'application/ld+json'],
}
mkdirSync('shape', { recursive: true })
for (const [file, [url, accept]] of Object.entries(files)) {
  const response = await fetch(url, { headers: { Accept: accept } })
  if (!response.ok) throw new Error(`${url} answered ${response.status}`)
  writeFileSync(`shape/${file}`, await response.text())
}

execFileSync('npx', ['hypersona-typegen',
  '--schema', `shape/${PACKAGE.shape}.schema.json`, '--context', `shape/${PACKAGE.shape}.context.jsonld`,
  '--slug', PACKAGE.slug, '--version', PACKAGE.version, '--iri', `https://hypersona.org/shapehub/${PACKAGE.slug}/${PACKAGE.version}#${PACKAGE.shape}`,
  '--import', '@hypersona-org/sdk', '--out', 'src/todo.ts'], { stdio: 'inherit' })
console.log(`Generated src/todo.ts from ${address}`)
