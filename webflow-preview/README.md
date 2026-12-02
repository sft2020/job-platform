# Webflow embed

Three files here:

- **`embed-snippet.html`** — paste this into a Webflow **Embed** element on
  the `/jobs` page. **Once, ever.** It's intentionally tiny (an empty `<div>`
  plus a `<script src>`) and doesn't contain any page logic itself.

- **`embed.js`** — a small, essentially permanent loader, loaded by the
  snippet above from jsDelivr's GitHub CDN. All it does is `fetch()` and
  `eval()` `embed-core.js` straight from `raw.githubusercontent.com` on
  every page load. This file should basically never need to change again —
  see the main [README](../README.md) for why it's split this way (short
  version: jsDelivr's cache for GitHub branch references can lag well
  behind an actual push even after an explicit purge, which is fine for a
  file that never changes, but not for one you're actively editing).

- **`embed-core.js`** — the actual page: styles, markup, filters, search,
  the rotating CI card colors, everything. Edit this file and push to
  `main` to change anything about the live page — no CDN purge, nothing to
  re-paste in Webflow. CSS is scoped under a `.sft-jobs` wrapper and
  element IDs are prefixed `sft-...`, so it can't collide with the rest of
  the site's styles.

- **`index.html`** — the original static design prototype used to validate
  the look before building the live embed (reads a local `jobs.json`
  snapshot, not wired to live data). Kept only as a design reference.
