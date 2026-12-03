import assert from 'node:assert/strict'
import { test } from 'node:test'
import { address, client, clientDocument } from './client-document.mjs'

test('the document names itself, the app and its one redirect address', () => {
  const doc = client('https://hypersona-org.github.io/todo-demo', 'Todo (Demo)')
  assert.equal(doc.client_id, 'https://hypersona-org.github.io/todo-demo/client.json')
  assert.equal(doc.client_name, 'Todo (Demo)')
  assert.deepEqual(doc.redirect_uris, ['https://hypersona-org.github.io/todo-demo/'])
  assert.equal(doc.token_endpoint_auth_method, 'none')
  assert.match(doc.tos_uri, /^https:\/\//)
  assert.match(doc.policy_uri, /^https:\/\//)
})

test('the address is https without a trailing slash, query or fragment', () => {
  assert.equal(address('https://recall.hypersona.org'), 'https://recall.hypersona.org')
  for (const bad of ['http://recall.hypersona.org', 'https://recall.hypersona.org/', 'https://a.org/x?y', 'https://a.org#x', '', undefined]) {
    assert.throws(() => address(bad))
  }
})

test('the build writes client.json only when PUBLIC_URL is set', () => {
  const emitted = []
  const ctx = { emitFile: (file) => emitted.push(file) }
  clientDocument('Recall', {}).generateBundle.call(ctx)
  assert.equal(emitted.length, 0)
  clientDocument('Recall', { PUBLIC_URL: 'https://recall.hypersona.org' }).generateBundle.call(ctx)
  assert.equal(emitted[0].fileName, 'client.json')
  assert.equal(JSON.parse(emitted[0].source).client_id, 'https://recall.hypersona.org/client.json')
})
