# Startups for Tomorrow – Job Platform Sync

Pulls open job postings from the Startups for Tomorrow **Inner Circle** member
companies and makes them show up, live and auto-updating, on a `/jobs` page
on [www.startupsfortomorrow.de](https://www.startupsfortomorrow.de).

## Status / next steps

- [x] Identify data sources for all 9 Inner Circle companies (Personio, Recruitee, manual)
- [x] Sync script + GitHub Actions workflow (runs daily, publishes `data/public/jobs.json`)
- [x] Design built as a self-updating script (`webflow-preview/embed.js`) instead of static inline code
- [x] Made the repo public (needed so `jobs.json`/`embed.js` are fetchable with no auth)
- [x] Tested side by side with a page carrying its own colliding `.button`/`.tag`/`.card` styles — no bleed either way
- [ ] Create the `/jobs` page in Webflow and paste in the one-time bootstrap snippet
- [ ] Confirm the first daily sync run actually updates `data/public/jobs.json`

## How it works

Once a day (and on demand), a GitHub Actions workflow runs `npm run sync`,
which:

1. Reads [`config/companies.json`](config/companies.json) for the list of
   companies and where their jobs come from.
2. Fetches each company's jobs:
   - **Personio** companies: the company's public `/xml` feed
     (`happybrush`, `junglueck`, `vetain`, `got-bag`, `the-female-company`).
     "Initiativbewerbung" (unsolicited application) placeholder entries are
     filtered out — they aren't real open roles.
   - **Recruitee** companies: the public `/api/offers/` endpoint (`everdrop`),
     including its `remote`/`hybrid` flags.
   - **manual** companies: hand-maintained entries in
     [`data/manual-jobs.json`](data/manual-jobs.json) (`djoon`, `wiwin`,
     `vidar` — these have no public job-feed API today; their career pages
     just list roles as plain text).
3. Normalizes all of the above into one common shape and writes it to
   [`data/public/jobs.json`](data/public/jobs.json), which the workflow
   commits back to the repo.
4. The live `/jobs` page (an Embed block in Webflow, see below) fetches that
   file straight from GitHub on every page load — no database, no backend,
   no Webflow CMS involved.

**Excluded on request:** `hey circle` (left out deliberately) and `oyess`
(has no careers page at all).

## One-time setup

### 1. Make this repository public

`jobs.json` needs to be fetchable from a visitor's browser with no
authentication. The simplest way is serving it straight off
`raw.githubusercontent.com`, which only works for public repos. Nothing
sensitive lives here — the job data is the same information already public
on each company's own careers page, and credentials are never stored in the
repo.

GitHub → this repo → **Settings** → scroll to **Danger Zone** → **Change
visibility** → **Make public**.

### 2. Add the Embed to the `/jobs` page in Webflow — once, ever

1. In Webflow Designer, create a new page at `/jobs` (Pages panel → Add page).
2. Add an **Embed** element (anywhere in the page body) and paste in the
   entire contents of [`webflow-preview/embed-snippet.html`](webflow-preview/embed-snippet.html)
   (just two lines: an empty `<div>` and a `<script src="...">`).
3. Publish the site.

That's the only manual step, ever. The snippet doesn't contain any of the
actual page logic — it loads
[`webflow-preview/embed.js`](webflow-preview/embed.js), a small, essentially
permanent **loader**, from jsDelivr's GitHub CDN. On every page load, that
loader fetches the real page logic,
[`webflow-preview/embed-core.js`](webflow-preview/embed-core.js) (styles,
markup, filters, search — everything), directly from
`raw.githubusercontent.com` and runs it.

Its CSS is scoped under a `.sft-jobs` wrapper and its element IDs are
prefixed (`sft-...`), so it can't collide with the rest of the site's
styles or scripts — verified by embedding it next to a page that deliberately
redefines `.button`/`.tag`/`.card` with clashing styles.

### 3. How changes reach the live site automatically

- **`sync-jobs.yml`** — runs daily, regenerates `data/public/jobs.json`, and
  commits it. It's fetched fresh (≤5 min cache) by `embed-core.js` on every
  page load, so new/closed job postings show up automatically.
- **Everything else** (design tweaks, new filters, copy, bug fixes): edit
  [`embed-core.js`](webflow-preview/embed-core.js) and push to `main`. It's
  fetched straight from `raw.githubusercontent.com` on every page load
  (same short, reliable cache as `jobs.json`), so changes are live within a
  few minutes — no CDN purge step, no human step in Webflow.

**Why the split into two files, and why `embed.js` itself is loaded via
jsDelivr instead of the same direct-from-GitHub approach:** GitHub serves
raw files as `text/plain` with `X-Content-Type-Options: nosniff`, which
makes browsers refuse to execute them as a `<script src>`. jsDelivr serves
the correct `application/javascript` type, so it's needed for the one file
that's actually loaded as a `<script src>` tag — but jsDelivr also caches
GitHub **branch** references (like `@main`) in a way that can lag behind
the actual latest commit by more than the stated cache window, even right
after an explicit purge (observed firsthand: a purge reported
`"status": "finished"` immediately, yet the CDN kept serving the previous
commit's content for several minutes after). That's fine for `embed.js`,
since it's intentionally tiny and essentially never changes — but it would
make every real edit (design tweaks, new filters, bug fixes) land on the
live site unpredictably late. So `embed.js` only does one thing: fetch the
actual logic from `embed-core.js` via `fetch()` and `eval()` it — a request
to `raw.githubusercontent.com`, not a `<script src>`, so its MIME type
doesn't matter, and its cache window is the same short, reliable one
`jobs.json` already uses.

## Local development

```bash
npm install
npm run sync
# writes data/public/jobs.json
```

## Adding or removing a company

- **Personio or Recruitee company**: add an entry to
  `config/companies.json` with its feed URL. Find the Personio feed by
  opening the company's careers page in a browser's dev tools and looking
  for a request or iframe `src` to `*.jobs.personio.de` / `*.jobs.personio.com`
  — the feed is the same host with `/xml` appended. For Recruitee, look for
  `*.recruitee.com` and append `/api/offers/`.
- **Company with no feed**: add it to `config/companies.json` with
  `"type": "manual"`, then maintain its open roles by hand in
  `data/manual-jobs.json`.
- **Removing a company**: delete its entry from `config/companies.json`
  (and from `data/manual-jobs.json` if present), and from the `ROSTER` array
  near the top of `webflow-preview/embed-core.js`. On the next sync its jobs
  disappear from `jobs.json` automatically.

Adding a new company to `config/companies.json` or `data/manual-jobs.json`
also needs the same entry added to the `ROSTER` array in
`webflow-preview/embed-core.js`, so it shows up in the Startup filter and
the overview list even before/without any open roles. Pushing that change to
`main` updates the live page automatically (see above) — nothing to do in
Webflow.

## Known limitations

- `djoon`, `wiwin`, and `vidar` are not actually auto-crawled — the "manual"
  source is a maintained JSON file, by design, since none of the three expose
  a structured feed today.
- `jobs.json` and `embed-core.js` are both served via
  `raw.githubusercontent.com`, which can cache a file for a few minutes
  after a push. Fine for daily job updates and for iterating on the page;
  if either ever needs to go live faster than that, move it to a proper
  static host (e.g. GitHub Pages or Cloudflare Pages) instead.
