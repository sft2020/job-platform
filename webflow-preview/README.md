# Webflow preview & embed

Two files here:

- **`embed-snippet.html`** — the file to actually paste into a Webflow
  **Embed** element on the `/jobs` page. Self-contained (CSS scoped under
  `.sft-jobs`, element IDs prefixed `sft-...`) so it can't collide with the
  rest of the site's styles, and fetches live data from
  `raw.githubusercontent.com/sft2020/job-platform/main/data/public/jobs.json`
  on every page load. See the main [README](../README.md) for the full setup.

- **`index.html`** — the original design prototype used to validate the look
  before building the embed: card layout, rotating CI background colors
  (mint/orange/rosa/white/apple/dark green), company/location/work-mode
  filters, live search, and the "offene Stellen" counter. It's a snapshot
  demo (reads a local `jobs.json`, not wired to live data) matched to
  startupsfortomorrow.de's actual fonts (Bricolage Grotesque + Inter),
  colors, and component styles (pill buttons/tags, black outlines, logo).
  Useful as a reference if the design ever needs revisiting, but it's
  `embed-snippet.html` that actually goes live.
