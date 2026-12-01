# Startups for Tomorrow – Job Platform Sync

Pulls open job postings from the Startups for Tomorrow **Inner Circle** member
companies and syncs them into a Webflow CMS Collection, so they show up on
[www.startupsfortomorrow.de](https://www.startupsfortomorrow.de) as a normal
Webflow Collection List — no custom JS widget needed on the page itself.

## Status / next steps

- [x] Identify data sources for all 9 Inner Circle companies (Personio, Recruitee, manual)
- [x] Sync script + GitHub Actions workflow (runs daily)
- [x] Design prototype validated against the real site's look ([`webflow-preview/`](webflow-preview))
- [ ] Create the `Jobs` Collection in Webflow with the fields below
- [ ] Add `WEBFLOW_API_TOKEN` / `WEBFLOW_JOBS_COLLECTION_ID` as repo secrets
- [ ] Build the Collection List + page design in Webflow Designer, based on `webflow-preview/`
- [ ] Trigger the workflow once manually to confirm the first sync works end to end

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
   - **Recruitee** companies: the public `/api/offers/` endpoint (`everdrop`).
   - **manual** companies: hand-maintained entries in
     [`data/manual-jobs.json`](data/manual-jobs.json) (`djoon`, `wiwin`,
     `vidar` — these have no public job-feed API today; their career pages
     just list roles as plain text).
3. Normalizes all of the above into one common shape and upserts it into a
   Webflow CMS Collection via the Webflow API, matching items by an
   `external-id` field so re-runs update existing jobs instead of duplicating
   them. Jobs that disappear from every source (closed positions) are deleted
   from the collection automatically.

**Excluded on request:** `hey circle` (left out deliberately) and `oyess`
(has no careers page at all).

## One-time setup

### 1. Create the Webflow CMS Collection

In Webflow, create a Collection (e.g. named "Jobs") with these fields. The
**Slug** column must match exactly — Webflow derives it from the field's
display name, so either name the field exactly as shown or set the slug
manually in the field's advanced settings.

| Display name     | Slug              | Type        |
|------------------|-------------------|-------------|
| Name             | `name`            | built-in    |
| Slug             | `slug`            | built-in    |
| Company Name     | `company-name`    | Plain text  |
| Company Slug     | `company-slug`    | Plain text  |
| Location         | `location`        | Plain text  |
| Department       | `department`      | Plain text  |
| Employment Type  | `employment-type` | Plain text  |
| Work Mode        | `work-mode`       | Plain text  |
| Apply URL        | `apply-url`       | Link        |
| Source           | `source`          | Plain text  |
| External ID      | `external-id`     | Plain text  |
| Description      | `description`     | Rich text   |

Then add a **Collection List** on the Jobs page in Webflow Designer, bound to
this Collection, and lay out the fields above however you like.

### 2. Get a Webflow API token

Webflow → Site settings → Apps & integrations → API access → Generate API
token. Needs CMS read + write access on the site.

### 3. Get the Collection ID

Webflow → open the Jobs collection → Settings → the Collection ID is shown
there (or via the Webflow API).

### 4. Add GitHub repository secrets

In this repo: Settings → Secrets and variables → Actions → New repository
secret:

- `WEBFLOW_API_TOKEN`
- `WEBFLOW_JOBS_COLLECTION_ID`

### 5. Run it

The workflow runs automatically once a day (04:00 UTC). To trigger it immediately:
Actions tab → "Sync jobs to Webflow" → Run workflow.

## Local development

```bash
npm install
cp .env.example .env   # fill in the two values
node --env-file=.env scripts/sync.js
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
  (and from `data/manual-jobs.json` if present). On the next sync, its jobs
  are detected as gone from every source and removed from Webflow.

## Known limitations

- Webflow's Data API v2 endpoints used here (`/items/live`, field slugs, etc.)
  were implemented against documentation from this project's build time —
  worth a quick sanity check against the current
  [Webflow Data API docs](https://developers.webflow.com/data/reference) if
  the first sync run errors out.
- `djoon`, `wiwin`, and `vidar` are not actually auto-crawled — the "manual"
  source is a maintained JSON file, by design, since none of the three expose
  a structured feed today.
