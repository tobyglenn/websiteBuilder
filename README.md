# Toby On Fitness Tech

[The public site](https://tobyonfitnesstech.com) combines first-hand gear reviews, training data, guides, videos, games and apps. Astro generates the site. The five standalone browser apps use their own entry pages on the same domain.

## Local development

Use the current Node 26 LTS patch (at least 26.15.1) and npm. Both `.nvmrc` files and GitHub Actions use Node 26. From the repository root, `./start-dev.sh` installs locked dependencies when needed and starts Astro. For a fresh environment, use the following commands.

```sh
cd frontend
npm ci
node ../scripts/generate_videos_data.mjs
npx astro sync
PUBLIC_WORKOUT_HUB_ENABLED=true npm run dev
```

The public routine catalog works from static files. The Python service and optional Supabase tools are separate. A local Open GM preview runs in sample or guest mode.

## Build and check

Run these commands in `frontend/`. Use a local test configuration for analytics-dependent tests. Keep credentials and personal records out of source, test fixtures and the static artifact.

```sh
npm run lint -- --max-warnings=0
npm test
PUBLIC_WORKOUT_HUB_ENABLED=true npm run build
npm run preview -- --host 127.0.0.1 --port 4321
```

In another terminal, run the browser suite against the preview from `frontend/`.

```sh
npx playwright install chromium webkit
SITE_TEST_URL=http://127.0.0.1:4321 npm run test:browser
```

The build refreshes public fitness metrics, local image variants and the fitness podcast snapshot. It generates the HTML and Pagefind index, then checks search metadata, localized links, translations, page budgets and podcast assets. Browser tests cover filtering, navigation, motion settings, keyboard use, workout export, search recovery and media interactions. A small set of production checks requires a deployed URL.

## Website structure

- `frontend/src/layouts/Layout.astro` owns the header, main landmark and footer. `frontend/src/components/home/Homepage.astro` renders a compact introduction and a continuous feed. Direct section links track scrolling. Visitors can swipe or pause highlights. Reduced-motion settings disable automatic rotation.
- `frontend/src/data/projects.ts` owns category and project order. The directory searches names, aliases, platforms and tags. The GitHub filter uses the public repository list in `frontend/src/lib/projectRoutes.mjs`. Run `npm run refresh:project-releases` to verify public release assets and review changes to `src/data/projectReleases.json`. The Markdown Shelf GitHub download and store listings have independent release states.
- `scripts/generate_videos_data.mjs` builds the source catalog from YouTube metadata and transcripts. The published catalog at `/videos/all.json` is filtered. Inspect each inventory separately when reporting counts. Video pages include chapter links and verified transcripts where available.
- `frontend/src/components/` contains Astro components and React islands. Tailwind v4 and site theme variables live in `frontend/src/styles/`. Search uses Pagefind and a small list of direct destinations. Preserve analytics events without capturing raw searches, email addresses or app records.
- `frontend/src/data/locales/` contains the public interface translations. The build checks Spanish, German, Portuguese and Hindi. Use `node scripts/collect-release-messages.mjs --from-dist` in `frontend/` to collect messages from a fresh build. Review the resulting strings and translations before release.
- `backend/` contains the optional local Python catalog and Workout Hub service. `supabase/` contains database migrations and edge functions. The public site does not require those services to read shared routines.

## Apps on the main domain

| Route | Release and storage |
| --- | --- |
| [/bjj-buddy/](https://tobyonfitnesstech.com/bjj-buddy/) | The BJJ Buddy web build in `frontend/public/bjj-buddy/` supports a local journal and optional account sync. Existing users should export a backup in the original browser before importing here. |
| [/nutritrack/](https://tobyonfitnesstech.com/nutritrack/) | The NutriTrack web build in `frontend/public/nutritrack/` keeps diary data on the device. Use the [original export tool](https://tobyglenn.github.io/nutritrack/export.html) from the browser that holds the diary. Open [Backups](https://tobyonfitnesstech.com/nutritrack/#backups) to import the file. |
| [/open-gm/](https://tobyonfitnesstech.com/open-gm/) | A scoped Cloudflare Worker serves the account interface and read-only gateway. The static fallback offers planning and sample data. See [Open GM setup and release checks](apps/open-gm/README.md). |
| [/mma-rpg/](https://tobyonfitnesstech.com/mma-rpg/) and [/gridbound-realms/](https://tobyonfitnesstech.com/gridbound-realms/) | Run `npm run games:package -- /path/to/game-parent` in `frontend/` to refresh the games from matching Git checkouts at the pinned revisions. The locked Phaser runtime and license are copied before development, tests and builds. |

Use ordinary document navigation with `data-astro-reload` for app links. Each app must keep its own storage keys, scope offline behavior to its path and leave other apps' data intact. Different paths on this domain share a browser origin. A move from another domain requires an explicit data transfer. Treat exported JSON as private. Keep mobile installation files, signing material and test evidence outside the site.

To update Open GM, build and test `apps/open-gm/` separately. Keep its six static files in sync with `frontend/public/open-gm/`. The Pages deploy does not update the Worker. After a Worker release, run `npm run verify:live` in `apps/open-gm/` to check the HTTPS route, security headers, file hashes and unauthenticated responses without signing in.

## Production

[The Pages workflow](.github/workflows/deploy.yml) runs on pushes to `main`, a manual run, and the scheduled Monday feature refresh. It checks the public data boundary, installs dependencies from the lockfile, tests content generation, builds the site and validates the standalone apps. It preserves recently used hashed browser assets for 30 days, checks the finished artifact, uploads `frontend/dist/` and deploys through GitHub Pages. IndexNow runs after publication.

Use the deployed commit, the `toft-release` metadata on the public site and live route checks to confirm a release. Keep the public site, the Open GM Worker, GitHub app downloads and app stores as independent release records.
