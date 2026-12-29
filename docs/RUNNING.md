# Running HaldRune

How to install, run, test and deploy. Every command runs from the repository root unless it says
otherwise. Written by SETUP-09; the facts below were measured on 2026-09-28.

---

## What you need

- Node 22 (`.nvmrc`).
- pnpm 10.33.0 (`packageManager` in `package.json`).

## Install

```
pnpm install --frozen-lockfile
```

## Run the app

| Command | What it does | Address |
|---|---|---|
| `pnpm --filter @grimoire/web dev` | Development server, reloads on every save. No service worker. | `http://localhost:5173/` |
| `pnpm build` | Builds every project; the app goes to `apps/web/dist`. | — |
| `pnpm --filter @grimoire/web preview` | Serves the built app, service worker included. | `http://localhost:4173/` |

The app lives at the root, `/`, everywhere, because it is served at the root of `haldrune.com`
(ADR 026). The path is written once, as `APP_BASE_PATH` in `apps/web/src/config/app.ts`.

## Test

The quality gate (`CLAUDE.md`):

```
pnpm lint && pnpm typecheck && pnpm test
```

A change to `apps/web` also runs:

```
pnpm e2e
```

- `pnpm test` runs Vitest twice, one project after the other (`vitest.config.ts`):
  1. `unit`: every `*.test.ts` in each project's `test/` folder, with coverage of
     `packages/engine/src` and `packages/system-5e/src`. It prints a four-line summary
     (statements, branches, functions, lines) and fails when either package has less than 90 % of
     its lines covered, each counted on its own.
  2. `speed`: `packages/system-5e/test/speed/compute.speed.ts`, alone and without coverage. It
     times `compute()` 500 times on a level-20 character and fails when the fastest run × 4 is
     over 10 ms (SPEC §6.6). It prints one line: `compute(), level 20: fastest … ms × 4 = … ms
     (budget 10 ms); of 500, median … ms, slowest … ms`. Where Vitest picks its `minimal`
     reporter, the line is shown only on a failure; `--reporter=default` shows it always.
- The import's tests read the source `pnpm fetch-source` fetches. The `unit` pass first puts it in
  place (`vitest.fetch-source.ts`) and fetches nothing when it is there. With no network a test of
  the source fails and says to run `pnpm fetch-source`; run it once online. The fetch also takes the
  SRD 5.2.1 PDF (6 MB, by its hash, with `curl`) and derives SRD 5.2.1's rules file from it
  (CONT-73).
- Each test may take up to 60 s before Vitest stops it (`vitest.config.ts`). The limit only
  catches a test that hangs; a busy machine slows tests without failing them.
- One pass alone: `pnpm vitest run --project unit` or `pnpm vitest run --project speed`. One file:
  `pnpm vitest run <path>`, with no coverage and no threshold.
- `pnpm e2e` builds the app, serves it with `vite preview` at `/`, and runs Playwright
  on one project, `pixel-7`, at 360×800.
- Screenshots land in `apps/web/test-results/`. That folder is git-ignored; screenshots are shown
  in the chat, never committed.
- `apps/web/public/schema/5e/pack.schema.json`, the published pack JSON Schema, is written by its
  test. After a schema change `pnpm test` fails there; this rewrites the file, which is committed
  with the change:

  ```
  pnpm vitest run apps/web/test/pack-schema.test.ts --update
  ```

### Playwright's browser

- **In the cloud container** Chromium is preinstalled and downloads are blocked. Point Playwright
  at it:

  ```
  PLAYWRIGHT_CHROMIUM_PATH=/opt/pw-browsers/chromium pnpm e2e
  ```

  `/opt/pw-browsers/chromium` is a link to the browser build the container has now, so the path
  does not change when the build's version does.

  Without the variable Playwright looks for its own browser build, which is not installed there.
- **Anywhere else** Playwright uses its own browser. Its standard install command is
  `pnpm --filter @grimoire/web exec playwright install chromium`. It has not been run in the cloud
  container, which has no need for it.

### Two things the cloud container shows that are not the app

- Chromium itself tries to reach `www.google.com` and `android.clients.google.com` in the
  background, and the container's proxy refuses. The app makes no such request: the e2e test
  `SETUP-07 after the first visit the app opens offline` fails on any request to another origin.
- The container cannot reach the public site (`haldrune.com`, or `alinault.github.io` while the
  domain is being set up) unless that host is added to the environment's allowed domains. The public site is checked from GitHub's runner instead (below).

## Fetch the import source

The SRDs' structured data is read from 5e-bits/5e-srd-api, `packages/5e-database/src/{2014,2024}/en`,
at one pinned commit (`SOURCE_COMMIT` in `packages/content/src/source/pin.ts`). One command fetches it:

```
pnpm fetch-source
```

- It needs `git` and a network. It writes `packages/content/.source/5e-database/`, which git
  ignores: the files are not committed (their legal text is an MIT license for the code and a line
  putting the material under the OGL 1.0a, not the CC-BY-4.0 the packs carry, so the repository
  carries the packs the importers write instead; the owner's answer on that line is
  [ADR 024](adr/024-the-built-packs-carry-the-srd-licenses-as-the-publisher-prints-them.md)).
- The folder holds `2014/` and `2024/` (the English files only), the data package's `LICENSE.md`,
  and `SOURCE.json`: the repository, the commit, and each file's size and SHA-256.
- Run again, it checks every file against `SOURCE.json` and fetches nothing when all are as they
  were fetched. A folder with a changed, missing or extra file is replaced by a new fetch. A folder
  with other files and no `SOURCE.json` is refused and left alone.
- Measured on 2026-11-11 in the cloud container: 50 files (24 for 2014, 25 for 2024, `LICENSE.md`),
  7,205,835 bytes; first fetch 3.0 s, second run 0.8 s.

## The built packs

The app's built-in packs are the two files `packages/content/built/srd-2014.json` and
`srd-2024.json` (CONT-61): the import of the fetched source plus the hand-written mechanics,
under the headers and license texts of `packages/content/src/packs/`. They are committed, so
`pnpm build` needs no network.

- When a mechanics file, an importer or the schema version changes, the test
  `packages/content/test/built-packs.test.ts` fails until the files are written again:
  `pnpm build-packs` (`vitest.build-packs.ts`, run through Vitest because Node cannot load the
  packages' extensionless imports). It fetches the source when it is missing, writes
  both files and prints each file's entity count by type. The test only checks; it writes nothing.
- The mini-packs of SHEET-08 (`srd2014`, `srd2024`, `FIXTURE_PACKS`) stay as the headers and as
  the small fixtures of the tests that count entries.

## Deploy

- Every push to `main` runs `.github/workflows/ci.yml`:
  1. job `check`: install, lint, typecheck, test, build, then `404.html` (a copy of `index.html`)
     and the upload of `apps/web/dist`;
  2. job `deploy`, only when `check` passed: publishes to GitHub Pages, then fetches the page,
     `manifest.webmanifest`, `sw.js` and `/dice` from the address the deploy step reports (not a
  written-in one), and fails if the manifest's `start_url` is not `/`;
  3. job `open-site`, after `deploy`: a headless Chromium opens the page and `/dice` at the same
  address, and fails if no heading is drawn, a file does not load or a script throws.
- The public link: `https://haldrune.com/`. The fifth-edition pack's JSON Schema is at
  `schema/5e/pack.schema.json` under it. The domain is set only in the repository's Pages
  settings (step 2 below). The build also carries `apps/web/public/CNAME` (the text
  `haldrune.com`), which GitHub Pages ignores when a GitHub Actions workflow publishes the site
  (GitHub's page "Troubleshooting custom domains and GitHub Pages").
- Until the DNS and the Pages setting below are done, Pages still reports
  `https://alinault.github.io/MythWeld/`, and the app does not load there (its files are built for
  the root). The `open-site` job fails until the domain is set. The `deploy` job passes.
- The result is on GitHub under Actions → CI; the `deploy` job's last step prints the answers it
  got, for example `page 200, manifest 200, sw.js 200, dice 404`. The `404` for `dice` is
  expected: GitHub Pages sends `404.html`, which is the app.
- One-time setting, already made by the owner: repository Settings → Pages → Source: GitHub Actions.
- The owner's setup of the domain, outside the repository (ADR 026), in order:
  1. DNS of `haldrune.com`, at the registrar or in Cloudflare: four `A` records for the name
     `haldrune.com` (`@`) pointing at `185.199.108.153`, `185.199.109.153`, `185.199.110.153` and
     `185.199.111.153`, and one `CNAME` record for `www` pointing at `alinault.github.io`. In
     Cloudflare each record's proxy is set to "DNS only" (grey cloud) until the HTTPS certificate is
     issued.
  2. Repository Settings → Pages → Custom domain: `haldrune.com`, Save. Wait for the DNS check.
  3. When the check passes: tick "Enforce HTTPS".
  The addresses in step 1 are GitHub's own and are read from its Pages documentation, not from this
  repository; check them there before entering them.

### Moving to another host

Set `APP_BASE_PATH` to the new path (`'/'` at the root of a domain, as it is now), and replace the `404.html`
step and the `deploy` job with the new host's own. ADR 001 says why GitHub Pages was chosen.
