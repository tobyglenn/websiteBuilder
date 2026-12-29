# Open GM Web

A read-only Gym Monster companion for [tobyonfitnesstech.com/open-gm/](https://tobyonfitnesstech.com/open-gm/). It is independent of Speediance. The account interface is based on [Open GM 1.4.3](https://github.com/tobyglenn/open-gm/tree/37e7141edb4c3ecdf9097d25462ea3328a84e678) and can change without notice. Credits ship with the app at `/open-gm/licenses.txt`.

## What visitors can do

- Sign in to a Global or EU Speediance account using an email and password. Match the displayed weight unit to the one chosen in Speediance. This page does not change that setting.
- Review weekly training, filter and export up to 90 days of sessions at a time, inspect per-set details including timed, unilateral and Vita sets, and compare eight weeks or recent peak resistance. An earlier ending date opens earlier history.
- See bookings and completed sessions together and download an all-day iCalendar snapshot for the selected month.
- Browse saved Gym Monster templates and exercise groups. Copy a template or completed workout into the local planner without changing the original.
- Search the loaded courses and programs by name, category, difficulty or favorites. Read permitted exercise breakdowns, inspect multi-week schedules, open each course from its day and download a local calendar file. Each detail request checks the current permission.
- Build, reorder and edit exercises and sets, including rest, sides, level and timed work. Download an editable Open GM Web JSON file, import one, print a plan or export an all-day event. This file format is specific to this web planner.
- Explore a fictional sample account or start a blank plan without signing in. These modes do not connect to Speediance.

No machine control, pairing, microphones, LAN requests, account writes, background sync, tracking scripts, analytics, password vault or hosted database are present. Voice control and other machine features belong in the installed apps. This browser edition does not run the desktop Flask manager or its SQLite stores.

## Integration

Keep the package separate from Astro pages. Copy the contents of `public/open-gm/` under the site's `frontend/public/open-gm/` for a static fallback. The Worker serves its own matching copy with isolation headers. Use plain links to `/open-gm/` with `data-astro-reload` and exclude them from prefetching so Astro navigation never imports the account screen into an analytics-enabled document. The app links back to `/projects/open-gm/`. If this is mounted under `frontend/public`, copy **only** the six generated files. Keep all source, tests, npm manifests and Worker configuration outside the website's public folder.

The login form requires a readiness response from the Worker at the exact HTTPS apex. On file previews, staging hosts or an absent gateway, the app displays guest and sample options only. Before every API POST, the app requires an uncached same-origin HEAD on `/open-gm/api/ready` returning HTTP 204, `X-Open-GM-Web: 1` and the Worker’s isolation headers. Each account read therefore uses two Worker requests. The marker protects against an absent route, and Cloudflare must still fail closed if the route disappears between requests. Route `tobyonfitnesstech.com/open-gm/*` to the dedicated Worker, including static assets and the POST API. Leave this route **fail closed** so exhausted quota cannot send sign-in bodies to a static origin. Never overlap it with the site's redirect Worker. Disable HTML rewriting, script injection, tag management, request-body logging and caching on this path. No unrelated hostname or route is needed.

## Build and QA

Use the website’s Node 26 runtime. The standalone package supports Node 22.19 or newer.

```sh
npm ci
npm run build
npm run check
npm test
npm run worker:check
```

`worker:check` first bundles the production entry via Wrangler dry run, then uses local workerd and Miniflare with no Internet transport to exercise real static assets, credential protection, rate-limit bindings, a synthetic encrypted session, all reads and redirect rejection. It runs the same 14 release checks against the local Worker before any public deployment. Browser tests replace every network request with local fixtures, including all sign-ins. They check Chromium and WebKit, overflow, storage, export/import and CSP on multiple viewport sizes. Axe runs on Chromium for representative desktop and phone screens. Visual evidence and a JSON receipt go to `qa/browser/`.

```sh
npx playwright install chromium webkit
npm run test:browser
```

If using installed Chrome, set `CHROME_CHANNEL=chrome` and install WebKit only. Set `PLAYWRIGHT_BROWSERS_PATH` consistently for installation and test if relocating the browser cache. `npm run qa` runs type, unit, browser and Worker checks in one pass. An additional optional contract test uses the public upstream Python simulator, running only on loopback with fictional users. Set `OPEN_GM_FIXTURE_DIR` to a clean public checkout at the commit above, then run `npm run test:upstream`. No personal account credentials are needed for these checks.

## Deploy the dedicated Worker

Confirm the authenticated Cloudflare account owns the apex zone and that the route and Worker name are free or already assigned to this package. Verify the rate-limit namespace numbers are unused elsewhere in the account. The committed config disables workers.dev, preview URLs, observability and Logpush. Both native rate-limit bindings and a 32-byte server-side session encryption key are required. Keep the key out of source, environment files, shell history, client bundles and logs.

For the first authorized release, from this package directory after the build and tests:

```sh
(
  set -eu
  umask 077
  keydir=$(mktemp -d "${TMPDIR:-/tmp}/open-gm-key.XXXXXXXX")
  keyfile=$keydir/key.json
  trap 'rm -f -- "$keyfile"; rmdir -- "$keydir"' EXIT
  node -e 'const fs=require("node:fs"), crypto=require("node:crypto"); fs.writeFileSync(process.argv[1],JSON.stringify({OPEN_GM_SESSION_KEY:crypto.randomBytes(32).toString("base64")}))' "$keyfile"
  npx --no-install wrangler deploy --config wrangler.jsonc --secrets-file "$keyfile"
)
```

On subsequent authorized deployments, use `npx --no-install wrangler deploy --config wrangler.jsonc --keep-vars` without a secrets file. Do not rotate the key as part of routine releases. If a key is lost or exposed, rotating it invalidates all existing web sessions immediately.

Read back the exact zone route, confirm that it fails closed, and run `npm run verify:live` from the deployed revision. That check compares all six public files byte-for-byte with the local build, checks the CSP and isolation headers, verifies gateway readiness and checks rejection of a cross-origin request, an empty sign-in payload, an unauthenticated read, an unknown control path and a GET to the sign-in endpoint. It uses no Speediance account, password or valid upstream sign-in attempt. It cannot prove that a real account can authenticate or that every regional API is healthy. Keep the previous Worker version ID and previous static files together for rollback. In an emergency, removing the session secret disables account access while leaving guest and sample features available.

## Data and trust boundaries

The website's Cloudflare Single Redirect **Open GM index bookmarks to the sign-in page** handles GET and HEAD at the exact apex path `/open-gm/index.html` before the Worker. It sends a 308 to `https://tobyonfitnesstech.com/open-gm/` and drops the query string. Keep the client sign-in guard on that canonical path. The live check includes these two redirects in addition to the 14 Worker checks. Never redirect request bodies or broaden the match to the API.

- The Worker validates the exact host, method, path, Origin, request type, same-origin browser headers and request size. It rejects preflight, arbitrary URLs, unknown fields and unsupported operations.
- Only the two upstream login operations use POST. All remaining Speediance reads are fixed HTTPS GET requests to the selected region. Requests never forward browser credentials or follow redirects. Private session and workout details require a current ownership check. Responses are projected into small typed records, without upstream account IDs, tokens or debug information.
- The browser sends an encrypted, 30-minute, audience-bound JWE capability in the Authorization header. The key stays server-side. There is no cookie, localStorage, sessionStorage or completed-response API cache. Concurrent identical reads share one in-flight request within the active tab. Closing, reloading or signing out discards the tab's copy and aborts outstanding requests. Serverless sessions have no revocation database, so an already copied capability remains valid until its short expiry or a key rotation. Keep the whole origin free from untrusted scripts.
- The Worker does not retain the password or training history, and response caching is disabled. Cloudflare still processes network metadata and transient rate-limit counters. Speediance and any files the visitor saves have their own storage lifetimes. Only the user should choose where to store exports.
- The public app never requests a Speediance account change or remote logout. Speediance controls its own sign-in and session policies. Weight comparison uses reported resistance and excludes timed, Vita and estimated values. Calendar downloads are snapshots. Re-importing the same month can duplicate events.
