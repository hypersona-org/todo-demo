// A to-do app with no backend of its own. The to-dos live in the person's Hypersona, typed by the
// shared todo shape, so Folio Tasks and any connected agent see the same list. Works offline.
import { OAuthError, OAuthSession, createClient } from '@hypersona-org/sdk'
import { openSync, type Row } from '@hypersona-org/sdk/sync'
import { todoShape, type Todo } from './todo' // generated from the todo shape on ShapeHub, see README
import '@hypersona-org/sdk/connect'

const BASE = import.meta.env.VITE_HYPERSONA ?? 'https://app.hypersona.org'
const CLIENT_ID = import.meta.env.VITE_CLIENT_ID
// Older versions of the same shape, so to-dos other apps wrote with them show too. Saved data may name them in the
// older slash form; the SDK reads both spellings.
const EARLIER = ['1.3.0', '1.2.0', '1.1.0', '1.0.0'].map((v) => `https://hypersona.org/shapehub/todo/${v}#Todo`)

// Sign-in sends the person back to the app's root. The app's client ID is the address of the client ID document it
// serves next to it (scripts/client-document.mjs), unless VITE_CLIENT_ID names another, such as a local registration.
const REDIRECT_URI = new URL(import.meta.env.BASE_URL, location.origin).href // "/" locally, "/todo-demo/" on GitHub Pages
const session = new OAuthSession({
  issuer: BASE,
  clientId: CLIENT_ID || new URL('client.json', REDIRECT_URI).href,
  redirectUri: REDIRECT_URI,
  store: localStorage,
  access: {
    datatypes: [todoShape.iri, ...EARLIER],
    actions: ['read', 'create', 'modify', 'delete'],
    purpose: 'Keep your to-dos in your own Hypersona',
  },
})

const $ = <T extends HTMLElement>(selector: string) => document.querySelector<T>(selector)!
const connect = $<HTMLElement & { session: OAuthSession }>('hypersona-connect')
const app = $('#app')
const list = $<HTMLUListElement>('#todos')
const form = $<HTMLFormElement>('#add')
const state = $('#state')
const say = (text: string) => { $('#note').textContent = text; $('#note').hidden = false }
$<HTMLAnchorElement>('#manage').href = `${BASE}/admin/apps`

const params = new URLSearchParams(location.search)
if (params.has('state')) {
  await session.complete(location.href).catch((error: unknown) => say(error instanceof OAuthError && error.code === 'access_denied'
    ? 'Access wasn’t granted. Connect again when you’re ready.' // a "no" on the consent screen leaves us signed out
    : 'Connecting didn’t work. Try again.'))
  history.replaceState(null, '', location.pathname)
}

connect.addEventListener('hypersona-connect-error', () => say(navigator.onLine
  ? 'To-dos can’t reach Hypersona right now. Try again in a moment.'
  : 'You’re offline. Connect again when you’re back online.'))

const connection = session.connection()
// The persona's id is in its storage address: {base}/p/{persona}/storage
const persona = connection && /\/p\/([^/]+)\/storage$/.exec(new URL(connection.storage).pathname)?.[1]

if (!persona) {
  connect.session = session
} else {
  $('#welcome').hidden = true
  app.hidden = false
  $('#where').hidden = false
  $('#who').textContent = connection?.name ?? 'your persona'
  start(decodeURIComponent(persona))
}

function start(persona: string) {
  const client = createClient({ base: BASE, persona, auth: session })
  // "To-dos" is the folder Folio Tasks keeps its lists in, so both apps show the same to-dos.
  const todos = openSync(client, todoShape, {
    container: 'To-dos',
    folders: true, // and the lists inside it
    alsoReads: EARLIER,
    onAuthRequired: () => {
      connect.session = session
      say('To-dos lost its connection. Connect again to carry on.')
      $('#welcome').hidden = false
      app.hidden = $('#where').hidden = true
    },
  })

  let loaded = false
  const render = () => {
    const rows = [...todos.rows.toArray].sort((a, b) => a.data.dateCreated.localeCompare(b.data.dateCreated))
    if (!list.querySelector('input.name')) list.replaceChildren(...rows.map(item)) // not while a name is being changed
    $('#empty').hidden = !loaded || rows.length > 0
    const waiting = todos.pending()
    const changes = `${waiting} change${waiting === 1 ? '' : 's'} waiting`
    state.textContent = navigator.onLine ? (waiting > 0 ? changes : 'All saved') : waiting > 0 ? `Offline · ${changes}` : 'Offline'
    state.dataset.tone = waiting > 0 || !navigator.onLine ? 'wait' : 'ok'
  }

  const item = (row: Row<Todo>) => {
    const li = document.createElement('li')
    const done = row.data.actionStatus === 'CompletedActionStatus' || row.data.statusGroup === 'CompletedActionStatus'
    const box = Object.assign(document.createElement('input'), { type: 'checkbox', checked: done })
    box.setAttribute('aria-label', `Done: ${row.data.name}`)
    box.onchange = () => todos.update(row.key, box.checked
      ? { actionStatus: 'CompletedActionStatus', statusGroup: 'CompletedActionStatus', status: undefined, endTime: new Date().toISOString() }
      : { actionStatus: 'PotentialActionStatus', statusGroup: 'PotentialActionStatus', status: undefined, endTime: undefined })
    const name = Object.assign(document.createElement('button'), { textContent: row.data.name, type: 'button', className: 'name' })
    name.title = 'Rename'
    name.onclick = () => rename(row, name)
    const remove = Object.assign(document.createElement('button'), { textContent: 'Delete', type: 'button' })
    remove.setAttribute('aria-label', `Delete ${row.data.name}`)
    remove.className = 'delete'
    remove.onclick = () => todos.remove(row.key)
    li.classList.toggle('done', done)
    li.dataset.status = todos.status(row.key)
    li.append(box, name, remove)
    return li
  }

  // A click on a name turns it into a field. Enter or leaving it saves, Escape leaves it as it was.
  const rename = (row: Row<Todo>, name: HTMLElement) => {
    const field = Object.assign(document.createElement('input'), { value: row.data.name, className: 'name', autocomplete: 'off' })
    field.setAttribute('aria-label', `Rename ${row.data.name}`)
    let open = true
    const close = (save: boolean) => {
      if (!open) return
      open = false
      const text = field.value.trim()
      field.remove()
      if (save && text !== '' && text !== row.data.name) todos.update(row.key, { name: text })
      render()
    }
    field.onblur = () => close(true)
    field.onkeydown = (event) => {
      if (event.key === 'Enter' && !event.isComposing) close(true)
      if (event.key === 'Escape') close(false)
    }
    name.replaceWith(field)
    field.focus()
  }

  form.onsubmit = (event) => {
    event.preventDefault()
    const input = form.elements.namedItem('name') as HTMLInputElement
    const name = input.value.trim()
    if (name === '') return
    todos.insert({ name, actionStatus: 'PotentialActionStatus', dateCreated: new Date().toISOString() })
    input.value = ''
  }

  $('#disconnect').onclick = async () => {
    const waiting = todos.pending()
    if (waiting && !confirm(`${waiting} change${waiting === 1 ? ' is' : 's are'} not saved in your Hypersona yet and will be lost. Disconnect anyway?`)) return
    await todos.disconnect()
    session.disconnect()
    location.reload()
  }
  todos.rows.subscribeChanges(render)
  todos.onStatus(render)
  addEventListener('online', () => { todos.retryNow(); render() })
  addEventListener('offline', render)
  void todos.ready.then(() => { loaded = true; render() })
}
