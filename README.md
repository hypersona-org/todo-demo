# To-dos with no backend

A to-do app in about 150 lines of TypeScript, with no server of its own. The to-dos live in the person's own [Hypersona](https://hypersona.org), typed by the shared `todo` shape. That means:

![The to-do list, connected to a persona, with the panel that says where the list lives](docs/screenshot.png)

- **No backend, no database.** The browser talks to the person's Hypersona directly.
- **Works offline.** Add, rename and tick to-dos with no connection; they are saved when you’re back online.
- **Same data, other apps.** The to-dos show up in Folio Tasks, and in Claude or any other agent you connect to Hypersona. Turn this app off on Hypersona and it loses access at once.

```ts
const todos = openSync(client, todoShape, { container: 'To-dos', folders: true })
todos.insert({ name: 'Water the plants', actionStatus: 'PotentialActionStatus', dateCreated: new Date().toISOString() })
```

## Run it (about ten minutes)

You need Node 22.12 or later and an account on [app.hypersona.org](https://app.hypersona.org).

1. **Get the code.**

   ```shell
   git clone https://github.com/hypersona-org/todo-demo && cd todo-demo && npm install
   ```

2. **Register the app.** Open the Developer area at `https://app.hypersona.org/admin/developer` and choose **Register an app**. Pick **Hypersona hosts the client ID document**, name it `To-dos`, give it the link name `todos` and the redirect URI `http://localhost:5173/`. Copy the client ID it shows, such as `https://app.hypersona.org/clients/you/todos`.

3. **Point the app at it.** Make a file named `.env` in the `todo-demo` folder that holds this one line, with your client ID:

   ```text
   VITE_CLIENT_ID=https://app.hypersona.org/clients/you/todos
   ```

   Write it without quotes, and make it in a text editor rather than with `echo` on Windows: the Command Prompt keeps the quotes in the file, Vite then finds no `VITE_CLIENT_ID`, the app sends its own `client.json`, and connecting fails with `invalid_client`.

4. **Start it.** `npm run dev`, open `http://localhost:5173/` and press **Connect with Hypersona**. Hypersona asks which persona the to-dos go to and whether this app may keep them. Say yes.

`npm run lint` runs ESLint (typescript-eslint) and `npm run typecheck` pulls the shape binding and runs `tsc`; the Pages workflow runs both on every pull request.

`.github/workflows/sonar.yml` runs SonarQube Cloud on every pull request and every push to `main` (project `hypersona-org_todo-demo`, settings in `sonar-project.properties`), with the coverage of `npm run coverage` (the client ID document check). It needs no token in the repository: it signs in with the workflow's own GitHub identity (secretless analysis). Coverage counts the scripts only: the app itself (`src/main.ts`, the screen and its SDK wiring) has no unit tests.

`npm run e2e` runs the phone checks in a browser (Playwright, Chromium on a Pixel 7 screen) against the page a person sees before connecting, so it needs no Hypersona. Run `npx playwright install chromium` once first.

5. **Try it.**
   - Add a few to-dos. Click a name to change it.
   - Turn your network off (or tick **Offline** in your browser's developer tools), add one more, and turn it back on. It is stored a moment later.
   - Open Folio Tasks at `https://tasks.hypersona.org` with the same persona: the same to-dos are there. Tick one there and watch it change here.
   - Ask Claude, connected to Hypersona: "What is on my to-do list?"

## Live on GitHub Pages

The app runs at https://hypersona-org.github.io/todo-demo/ against the production Hypersona. `.github/workflows/pages.yml` tests and builds every pull request and publishes each release; see [Releases](#releases).

**Its own client ID.** The app's client ID is `https://hypersona-org.github.io/todo-demo/client.json`, a client ID document the build writes next to the app ([`scripts/client-document.mjs`](scripts/client-document.mjs)): the name, the logo, the terms and privacy notice, and the one redirect address `https://hypersona-org.github.io/todo-demo/`. Hypersona reads it when someone connects, so the app needs no client ID that Hypersona hosts. A local run is the exception: Hypersona only reads documents from a public `https` address, so `VITE_CLIENT_ID` names a registration for `http://localhost:5173/` instead.

## How it works

- `OAuthSession` and the `<hypersona-connect>` button handle sign-in and consent (OAuth with PKCE). The app asks for the `todo` kind only, and the person decides.
- **Install it.** It is a PWA: add it to your home screen or install it from the browser's address bar, and the app opens offline too. `vite-plugin-pwa` writes the manifest and a service worker that caches only the app's own files and its fonts; your data syncs through `openSync`, never through that cache.
- `openSync` keeps a copy of the to-dos on the device, shows each change at once and stores it in the background. Writes wait in an outbox while offline and are retried; changes made elsewhere arrive over the storage's event stream.
- The `To-dos` container is the one Folio Tasks uses, so both apps show one list. The app asks for `todo@1#Todo`, every 1.x version of the shape, and the SDK reads to-dos that apps wrote with any of them.

## The shape

The app does not define its own kind of data. It uses the shared `todo` shape, version 1.5.0, from ShapeHub, the one Folio Tasks and agents use too, so the to-dos are the same everywhere. Nothing is published from this repository.

`hypersona.json` names the shared `todo` package as a dependency, any version from 1.5.0 up to 2, and the `Todo` kind to generate. `hypersona.lock.json` pins the exact version, and `npx hypersona update` moves it. `npx hypersona shapes pull` runs before `npm run dev` and `npm run build` and writes the typed binding `src/todo.ts` from the JSON Schema and JSON-LD context ShapeHub serves, so the app is always built against the shape as ShapeHub serves it. The binding is not kept in git, and nothing is published: the shape is shared, not ours.

The types describe the JSON only. Hypersona checks every write against the shape and refuses one that does not fit.

## Make your own

This app is meant to be copied. Your copy keeps the people's data in their own Hypersona, so you still run no backend.

1. **Copy it.** Fork the repository, or clone it and start a new history (`rm -rf .git && git init`). Follow [Run it](#run-it-about-ten-minutes) to run your copy on your machine; it needs its own app registration for `http://localhost:5173/`.
2. **Pick your kind of data.** It uses the shared `todo` shape, so the same to-dos show in Folio Tasks. `npx hypersona search <words>` lists the shapes on [ShapeHub](https://shapehub.org), and `npx hypersona add <package>` adds one to `hypersona.json` and writes its TypeScript binding. When no shape fits, publish your own package under your developer name: see [Publish a shape](https://developer.hypersona.org/shapes/publish/).
3. **Name it.** Change the name in `clientDocument(...)` in `vite.config.ts`: it is the name people see when they connect.
4. **Put it online.** Set `PUBLIC_URL` in `.github/workflows/pages.yml` to your app's address. The build serves `client.json` there, and that address is your app's client ID. Register it under **I host my own document** in the Developer area, then ask for a review: until the review, only you can connect to it. See [Register your app](https://developer.hypersona.org/apps/register/).
Prefer to let a coding agent do it? Give Claude Code, Cursor or Codex the [Hypersona agent skill](https://developer.hypersona.org/agents/skill/) and this repository.

## Releases

The app at the address above shows the latest release, not every change on `main`. [release-please](https://github.com/googleapis/release-please) keeps one release pull request open on `main`. It collects the Conventional Commits since the last release: `fix:` raises the patch version, `feat:` the minor version, and `chore:`, `ci:` and `docs:` (Dependabot's `chore(deps):` too) release nothing. The pull request updates `CHANGELOG.md` and the version in `package.json`.

1. Merge your changes to `main`. Pull requests are tested and built; the live app does not change.
2. Merge the release pull request. That tags `vX.Y.Z` and makes the GitHub release, and `.github/workflows/release.yml` then runs Pages on the tag, which tests, builds and publishes the app.

If a release fails, re-run the failed jobs of its Release run. Do not push `v*` tags by hand, or release-please and the tags drift apart.

## Licence

Apache-2.0. Synthetic data only in examples.
