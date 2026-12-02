# Webflow embed

Two files here:

- **`embed-snippet.html`** — paste this into a Webflow **Embed** element on
  the `/jobs` page. **Once, ever.** It's intentionally tiny (an empty
  `<div>` plus a small inline `<script>`) and contains no page logic
  itself: it just does a plain `fetch()` of `embed-core.js` from
  `raw.githubusercontent.com` on every page load and runs it with `eval()`.
  Deliberately *not* a `<script src="...">` tag — see the main
  [README](../README.md) for why (short version: GitHub's raw-file server
  sends a header that blocks browsers from executing files loaded that
  way, and a jsDelivr-based workaround turned out to have unreliable,
  inconsistent CDN caching for this use case).

- **`embed-core.js`** — the actual page: styles, markup, filters, search,
  the rotating CI card colors, everything. Edit this file and push to
  `main` to change anything about the live page — no CDN purge, nothing to
  re-paste in Webflow. CSS is scoped under a `.sft-jobs` wrapper and
  element IDs are prefixed `sft-...`, so it can't collide with the rest of
  the site's styles. The company roster (Startup filter, overview list)
  comes from `jobs.json`'s `roster` field at runtime, not from anything
  hardcoded here - adding/removing a company never needs an edit to this
  file either (see the main README's "Keeping the member roster itself in
  sync").

- **`index.html`** — the original static design prototype used to validate
  the look before building the live embed (reads a local `jobs.json`
  snapshot, not wired to live data). Kept only as a design reference.
