# Startups for Tomorrow – Job Platform Sync

Pulls open job postings from the Startups for Tomorrow **Inner Circle** member
companies and makes them show up, live and auto-updating, on a `/jobs` page
on [www.startupsfortomorrow.de](https://www.startupsfortomorrow.de).

## Status / next steps

- [x] Identify data sources for all 9 Inner Circle companies (Personio, Recruitee, manual)
- [x] Sync script + GitHub Actions workflow (runs daily, publishes `data/public/jobs.json`)
- [x] Design prototype validated against the real site's look, CSS-isolated for a Webflow Embed ([`webflow-preview/`](webflow-preview))
- [x] Tested side by side with a page carrying its own colliding `.button`/`.tag`/`.card` styles — no bleed either way
- [ ] Make this repo public (needed so `jobs.json` is fetchable with no auth)
- [ ] Create the `/jobs` page in Webflow and paste in the Embed code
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

### 2. Add the Embed to the `/jobs` page in Webflow

1. In Webflow Designer, create a new page at `/jobs` (Pages panel → Add page).
2. Add an **Embed** element (anywhere in the page body) and paste in the
   entire contents of [`webflow-preview/embed-snippet.html`](webflow-preview/embed-snippet.html).
3. Publish the site.

That file is self-contained (style, markup and script together) and already
points at:

```
https://raw.githubusercontent.com/sft2020/job-platform/main/data/public/jobs.json
```

Its CSS is scoped under a `.sft-jobs` wrapper and its element IDs are
prefixed (`sft-...`), so it can't collide with the rest of the site's
styles or scripts — verified by embedding it next to a page that deliberately
redefines `.button`/`.tag`/`.card` with clashing styles.

### 3. Confirm the daily sync

The workflow runs automatically once a day (04:00 UTC) and needs no secrets —
it just needs permission to push back to the repo, which the default
`GITHUB_TOKEN` already has (`permissions: contents: write` in the workflow
file). To trigger it immediately: Actions tab → "Sync jobs" → Run workflow.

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
  near the top of `webflow-preview/embed-snippet.html`'s script. On the next
  sync its jobs disappear from `jobs.json` automatically.

Adding a new company to `config/companies.json` or `data/manual-jobs.json`
also needs the same entry added to the `ROSTER` array in
`webflow-preview/embed-snippet.html`, so it shows up in the Startup filter
and the overview list even before/without any open roles.

## Known limitations

- `djoon`, `wiwin`, and `vidar` are not actually auto-crawled — the "manual"
  source is a maintained JSON file, by design, since none of the three expose
  a structured feed today.
- `jobs.json` is served via `raw.githubusercontent.com`, which can cache a
  file for a few minutes after a push. Fine for a once-a-day sync; if the
  cadence ever needs to go much faster, move the file to a proper static
  host (e.g. GitHub Pages or Cloudflare Pages) instead.
