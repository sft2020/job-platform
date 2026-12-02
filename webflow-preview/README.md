# Webflow embed

- **`embed-snippet.html`** — paste this into a Webflow **Embed** element on
  the `/jobs` page. **Once, ever.** It's intentionally tiny (an empty `<div>`
  plus a `<script src>`) — it doesn't contain any page logic itself.

- **`embed.js`** — the actual page: styles, markup, filters, search, the
  rotating CI card colors, everything. Loaded at runtime from jsDelivr's
  GitHub CDN (`cdn.jsdelivr.net/gh/sft2020/job-platform@main/...`). CSS is
  scoped under a `.sft-jobs` wrapper and element IDs are prefixed `sft-...`,
  so it can't collide with the rest of the site's styles. Editing this file
  and pushing to `main` updates the live Webflow page automatically (a
  GitHub Action purges the CDN cache on every push to it) — see the main
  [README](../README.md) for details. Nothing ever needs to be re-pasted into
  Webflow again after the one-time setup.

- **`index.html`** — the original static design prototype used to validate
  the look before building the live embed (reads a local `jobs.json`
  snapshot, not wired to live data). Kept only as a design reference; it's
  `embed.js` that actually goes live.
