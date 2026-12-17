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
- [x] `/jobs` page created in Webflow with the bootstrap snippet pasted in
- [x] Weekly roster check (`scripts/check-roster.js`) keeps the company list itself in sync with the site, not just each company's jobs

## How it works

Once a day (and on demand), a GitHub Actions workflow runs `npm run sync`,
which:

1. Reads [`config/companies.json`](config/companies.json) for the list of
   companies and where their jobs come from.
2. Fetches each company's jobs:
   - **Personio** companies: the company's public `/xml` feed
     (`happybrush`, `junglueck`, `vetain`, `got-bag`, `the-female-company`).
     "Initiativbewerbung" (unsolicited application) entries are listed too,
     under their own Bereich "Initiativbewerbung".
   - **Recruitee** companies: the public `/api/offers/` endpoint (`everdrop`),
     including its `remote`/`hybrid` flags.
   - **join.com** companies: `join.com/companies/{slug}` embeds its job list
     as JSON in a `__NEXT_DATA__` script tag (no real API needed);
     `founders-bay` and `project-bay` use this. Each job's full description
     needs one further fetch of its own `join.com/companies/{slug}/{id}`
     page, which embeds the same way.
   - **manual** companies: hand-maintained entries in
     [`data/manual-jobs.json`](data/manual-jobs.json) - no public job-feed
     API found for these (see "Keeping the member roster itself in sync"
     and "Known limitations" below for how they get added this way and
     what that means).
3. Normalizes all of the above into one common shape - including sorting
   every job into one fixed set of "Bereich" filters via
   [`config/departments.json`](config/departments.json) (source department
   first, then job-title keywords; "Sonstige" only if neither fits, with an
   `[unmapped department]` warning in the Actions log; "Initiativbewerbung"
   entries get their own Bereich) and every job into one "Art" via
   [`config/employment-types.json`](config/employment-types.json): Vollzeit,
   Teilzeit (under 40 h/week), Praktikum/Werkstudent*in or Sonstige - a
   "Vollzeit oder Teilzeit" job is listed under both filters. Both use
   [`src/classify.js`](src/classify.js) - and writes it to
   [`data/public/jobs.json`](data/public/jobs.json), which the workflow
   commits back to the repo.
4. The live `/jobs` page (an Embed block in Webflow, see below) fetches that
   file straight from GitHub on every page load — no database, no backend,
   no Webflow CMS involved.

**Deliberately excluded** (see [`config/excluded.json`](config/excluded.json),
respected by the roster check below so these are never re-added even while
still listed on the site): `hey circle`, `kloster-kitchen` (has a working
Personio feed - `curameo-ag.jobs.personio.de` - that was found but is
excluded on request), `panelretter`, `saendorn` and `Soapi` (all excluded
on request).

**Added by hand** (marked `"pinned": true` in
[`config/companies.json`](config/companies.json), so the roster check never
removes them even though they aren't listed on the site): `STRAYZ`.

Every other listed company is tracked, even ones with no open roles or no
detectable feed (shown as "manual" with an empty job list until someone
checks by hand and fills it in - see "Known limitations").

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

## Keeping the member roster itself in sync

Beyond syncing each tracked company's jobs daily, a separate weekly workflow
(`check-roster.yml`, running `scripts/check-roster.js`) keeps
`config/companies.json` itself in sync with
[www.startupsfortomorrow.de/ueber-uns](https://www.startupsfortomorrow.de/ueber-uns):

- A company no longer listed in either the Inner Circle or Netzwerkmitglieder
  section is removed from `config/companies.json` (and its entry in
  `data/manual-jobs.json`, if any) - its jobs disappear from the site on the
  next sync.
- A company listed on the site but not yet tracked is added automatically.
  The script makes a best-effort attempt to detect its feed (checking the
  homepage and a few common career-page paths for a Personio, Recruitee, or
  join.com reference); if nothing is found, it's added as `"type": "manual"`
  with an empty job list, the same way `djoon`/`wiwin`/etc. started out -
  someone can fill in real roles by hand later, same as any other manual
  company.
- Companies in [`config/excluded.json`](config/excluded.json) are never
  re-added, even while still listed on the site.
- Companies marked `"pinned": true` in `config/companies.json` are never
  removed, even though they aren't listed on the site - use this for
  startups added by hand.

This runs right before the normal job sync in the same workflow, so a
membership change and its jobs can both go live within the same run. Trigger
it on demand: Actions tab → "Check member roster" → Run workflow.

Matching is by **homepage domain** (a `homepage` field on each
`config/companies.json` entry), not by name or slug, since those can be
spelled differently between the site and a company's own branding.

## Local development

```bash
npm install
npm run sync
# writes data/public/jobs.json
```

## Adding or removing a company by hand

Usually this happens automatically (see above) once a week, but to do it
immediately rather than wait for the scheduled check, or to fix something
the auto-detection got wrong:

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
  `data/manual-jobs.json`. Whenever a role actually gets added there (not
  just an empty placeholder list), always fill in its `description` (the
  full posting text/HTML from the company's own careers page, not just a
  `title`/`location`/`applyUrl`) - otherwise the live page shows "Keine
  Beschreibung verfügbar." instead of real content. `scripts/sync.js` warns
  in the sync log about any job missing one; check that log after every run.
- **Removing a company**: delete its entry from `config/companies.json`
  (and from `data/manual-jobs.json` if present). Add it to
  `config/excluded.json` too if it should stay excluded even though it's
  still listed on the site - otherwise the next roster check just re-adds it.

Every `config/companies.json` entry needs a `slug`, a `name`, a `homepage`
(bare domain, no `https://`/`www.` - this is what the roster check matches
on), a `type`, and an `industry` (free text, used for the Branche filter -
pick one of the existing values where it fits, e.g. "Kosmetik & Pflege",
"Food" (also covers Gesundheit & Fitness - the two were merged into one
Branche filter entry), "Fashion", "Haushalt", "Energie", "Finance &
Investment", "Beratung & Impact", rather than inventing a near-duplicate; a company the
roster check adds automatically has no `industry` set, falls back to
"Sonstige" in the embed, and is worth assigning a real one by hand).
Nothing needs to be touched in `webflow-preview/embed-core.js` or anywhere
else - the company list the embed shows (Startup/Branche filters,
overview) is generated from `config/companies.json` into `jobs.json`'s
`roster` field by every sync run.

## Known limitations

- "manual" companies are never actually auto-crawled for their job
  listings — `data/manual-jobs.json` is a maintained file, by design, for
  any company with no structured feed. Several were added this way by the
  roster check with an empty list (it found no feed, not necessarily that
  there are no open roles) - worth a look by hand occasionally to see if
  any of them actually have roles worth listing.
- The roster check doesn't set an `industry` on a newly added company
  (there's no reliable way to auto-classify that) - it falls back to
  "Sonstige" in the Branche filter until someone assigns a real one in
  `config/companies.json` by hand.
- The roster check's feed auto-detection only looks at static HTML (the
  homepage and a few common career-page paths), so an ATS embedded via
  client-side JavaScript (as several companies' Personio/Recruitee widgets
  are) won't be found this way even though a feed exists - it'll be added
  as "manual" instead, same as a company with no feed at all. Worth a
  manual look (open the career page's dev tools, check Network for a
  request to `*.jobs.personio.de`/`.com` or `*.recruitee.com`) for any
  newly auto-added "manual" company before assuming it truly has no feed.
- `startnext` blocks automated requests entirely, so even the roster
  check's homepage fetch for it fails - it's tracked as "manual" with an
  empty list by default rather than something confirmed to have no careers
  page.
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
