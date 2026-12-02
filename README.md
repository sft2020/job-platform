# Startups for Tomorrow – Job Platform Sync

Pulls open job postings from Startups for Tomorrow's **Inner Circle** and
**Netzwerkmitglieder** ("Der erweiterte Kreis") member companies and makes
them show up, live and auto-updating, on a `/jobs` page on
[www.startupsfortomorrow.de](https://www.startupsfortomorrow.de).

## Status / next steps

- [x] Identify data sources for all 9 Inner Circle companies (Personio, Recruitee, manual)
- [x] Identify data sources for the Netzwerkmitglieder companies (join.com, manual)
- [x] Sync script + GitHub Actions workflow (runs daily, publishes `data/public/jobs.json`)
- [x] Design built as a self-updating script (`webflow-preview/embed-core.js`), fetched fresh on every page load — nothing to re-paste in Webflow for future changes
- [x] Made the repo public (needed so `jobs.json`/`embed-core.js` are fetchable with no auth)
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
   - **join.com** companies: `join.com/companies/{slug}` embeds its job list
     as JSON in a `__NEXT_DATA__` script tag (no real API needed);
     `founders-bay` and `project-bay` use this. Each job's full description
     needs one further fetch of its own `join.com/companies/{slug}/{id}`
     page, which embeds the same way.
   - **manual** companies: hand-maintained entries in
     [`data/manual-jobs.json`](data/manual-jobs.json) (`djoon`, `wiwin`,
     `vidar`, `critical-friends`, `loewenzahn-organics`, `panelretter`,
     `saendorn` — these have no public job-feed API today; their career
     pages just list roles as plain text).
3. Normalizes all of the above into one common shape and writes it to
   [`data/public/jobs.json`](data/public/jobs.json), which the workflow
   commits back to the repo.
4. The live `/jobs` page (an Embed block in Webflow, see below) fetches that
   file straight from GitHub on every page load — no database, no backend,
   no Webflow CMS involved.

**Excluded on request:** `hey circle` (left out deliberately), `oyess` (no
careers page at all), and `kloster-kitchen` (left out deliberately - its
feed was found but excluded on request before it was added). Also excluded:
`adventsome`, `fairster`, `fitundfroehlich`, `leichter-leben`, `msm.tax`,
`packundsatt`, `schokoschatz`, `thesoapi`, and `startnext` — all Netzwerk-
mitglieder with no careers page found on their site (`startnext` blocks
automated requests, so this one is unconfirmed rather than certain).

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
   (an empty `<div>` plus a small inline `<script>` — no external `<script
   src="...">` tag at all).
3. Publish the site.

That's the only manual step, ever. The snippet contains no page logic
itself — on every page load it does a plain `fetch()` of
[`webflow-preview/embed-core.js`](webflow-preview/embed-core.js) (styles,
markup, filters, search — everything) straight from
`raw.githubusercontent.com` and runs it with `eval()`.

Its CSS is scoped under a `.sft-jobs` wrapper and its element IDs are
prefixed (`sft-...`), so it can't collide with the rest of the site's
styles or scripts — verified by embedding it next to a page that deliberately
redefines `.button`/`.tag`/`.card` with clashing styles.

### 3. How changes reach the live site automatically

Edit [`embed-core.js`](webflow-preview/embed-core.js) (design tweaks, new
filters, copy, bug fixes) or let `sync-jobs.yml` update
`data/public/jobs.json` (runs daily) — either way, push to `main` and
you're done. Both files are fetched fresh via plain `fetch()` (not a
`<script src>`) straight from `raw.githubusercontent.com` on every single
page load, with no caching on the request itself (`cache: "no-store"`) and
only `raw.githubusercontent.com`'s own short edge cache (a few minutes at
most) in between. No CDN purge step, no human step in Webflow, ever again.

**Why not load `embed-core.js` as a `<script src>` instead of
fetch+eval:** GitHub serves raw files as `text/plain` with
`X-Content-Type-Options: nosniff`, which makes browsers refuse to execute
them as a `<script src>`. An earlier version of this routed around that by
loading a small stable loader from jsDelivr's GitHub CDN (which serves the
correct JS content type) and having *that* fetch+eval the real logic — but
jsDelivr's cache for GitHub **branch** references (`@main`) turned out to
be unreliable in practice: different edge nodes served different, stale
commits for the same file well after an explicit purge reported
`"status": "finished"`, and a hard refresh on one visitor's machine wasn't
enough to fix it since different requests could hit different stale edges.
Doing the fetch+eval directly in the Embed's own inline `<script>` — never
as a `<script src>` — sidesteps the MIME-type restriction entirely and
removes jsDelivr (and its caching behavior) from the chain altogether.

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
- **join.com company**: add an entry with `"type": "join"` and
  `"feedUrl": "https://join.com/companies/{their-slug}"` (found in a
  "powered by join.com" link, or by searching `site:join.com "company
  name"`).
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

- The "manual" companies (`djoon`, `wiwin`, `vidar`, `critical-friends`,
  `loewenzahn-organics`, `panelretter`, `saendorn`) are not actually
  auto-crawled — it's a maintained JSON file, by design, since none of them
  expose a structured feed today.
- `startnext` (a Netzwerkmitglied) blocks automated requests entirely, so
  whether it has a careers page at all is unconfirmed rather than ruled
  out - worth a manual look if it should be included.
- The join.com fetcher makes one request per job (to get its full
  description) in addition to the one request for the company's job list,
  so a join.com company with many open roles means proportionally more
  requests during sync. Not an issue at today's scale (1-2 jobs per
  company).
- `jobs.json` and `embed-core.js` are both served via
  `raw.githubusercontent.com`, which can cache a file for a few minutes
  after a push. Fine for daily job updates and for iterating on the page;
  if either ever needs to go live faster than that, move it to a proper
  static host (e.g. GitHub Pages or Cloudflare Pages) instead.
