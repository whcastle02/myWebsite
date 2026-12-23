# Ubaidah Nazri · Personal portfolio

A responsive Nuxt 3 portfolio styled as a short film made from his own footage and photos (`public/film`). The home page is edited in `pages/index.vue`: each cue is a subtitle. The career is in `components/Credits.vue`. Local portrait and font assets keep the first screen independent of third-party requests.

## Run locally

Validated with Node 24.19.0 and Yarn 1.22.22. The exact Yarn version is declared in package.json.

```sh
yarn install --frozen-lockfile
yarn dev --host 0.0.0.0 --port 3000
```

In this cloud environment, Yarn is available at `/workspace/.onboarding-tools/node_modules/.bin/yarn`. Set `YARN_CACHE_FOLDER=/workspace/.cache/yarn` if the default home directory is not writable.

## Build and validate

Stop the development server before building: both commands write Nuxt's generated directory.

```sh
yarn build
PORT=3000 HOST=0.0.0.0 node .output/server/index.mjs
# In another terminal:
yarn test:smoke
```

`SMOKE_BASE_URL` can target a different running server. The smoke checks exercise server-rendered pages, public assets, the experience redirect, unpublished routes, canonical and share metadata, and the sitemap. No backend, database, secrets, or production credentials are required.

## Content and links

- Edit shared contact details and product links in `data/portfolio.ts`.
- Journal entries live in `content/journal/`; use `docs/templates/journal.md` to start.
- Only entries with `status: published` appear on public journal pages.
- Keep unpublished work outside `content/`, or use a `.draft.md` filename. Those files are excluded from the content API, not merely hidden from lists. **A draft status by itself does not make a file private in Nuxt Content.**
- The older sample posts in `content/blog/` remain preserved but are excluded from the content API. The unverified hiking story is not published. The existing welcome post has been adapted for the Journal.
- The Marang contribution page uses the original experience record. It claims no production metrics.
- A project outline is provided in `docs/templates/project.md`. Add a real route and an index entry when the contribution is ready; no fictional projects are included.
- `/experience` redirects permanently to `/about#experience`.
- The existing Google Drive resume URL is retained. Replace it with a local PDF when a verified resume file is available; do not use the proposal PDF as a resume.

## Site URL and sharing

Set optional `NUXT_PUBLIC_SITE_URL` to the final origin (for example, `https://your-domain.example`) at deployment. Otherwise canonical URLs, share-image URLs, and the sitemap use the incoming request origin. `/sitemap.xml` includes the main pages and published articles. Fonts and the portrait are self-hosted; the Jost license is in `public/fonts/`.

## Motion and accessibility

The film scenes (`components/Film.vue`) move with the scroll, frame by frame: `utils/frames.ts` opens each `.mp4` as a stack of frames (H.264, no B-frames, a key frame every 6 frames, 25 fps) and `utils/film.ts` grades it with a small WebGL shader and sets the words behind him. The hiking photos (`components/Hike.vue`) are each saved in two layers for the same effect. Without WebGL the same picture is drawn on a plain canvas; before a clip loads, a still is shown. Content never requires an animation to become available. Reduced-motion settings disable movement. A keyboard skip link, visible focus styles, labelled controls, and copy feedback are included.

## Privacy and analytics

The bilingual English / Bahasa Melayu notice is at `/privacy`, with Privacy and Privacy choices links in the footer. Vercel Web Analytics is **off by default** and starts only after a valid Allow choice. Rejecting or closing the prompt leaves it off. Browser GPC / DNT signals also keep it off. Withdrawal saves the change and reloads the page to unload analytics code and navigation hooks. Preference storage contains only a notice version, choice and time, and expires on a later visit after 180 days.

The automatic `@vercel/analytics` Nuxt module is intentionally not registered: it would bypass consent. The client plugin initializes the package's Nuxt runtime after permission, with URL minimisation and custom events blocked. Do not add an additional Analytics component or automatic module.

Run `yarn test:privacy` for preference and URL tests. Browser checks run against a started production build with `PRIVACY_TEST_BASE_URL` and `yarn test:privacy:browser`; install Chromium with `yarn playwright install chromium`, or set `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` to an existing executable. Test analytics scripts are stubbed, so test visits are not sent to Vercel.

See [privacy operations and owner review](docs/privacy-operations.md) for data flows and the provider/account/legal details requiring review. A website notice and consent controls do not establish ISO certification or immunity from legal claims.

## Artwork source

The clay portrait was extracted, with transparency, from the user-supplied proposal PDF and optimized to WebP. The full-resolution original is retained at `assets/img/ubaidah-clay-original.png` and is not imported into the application bundle.
