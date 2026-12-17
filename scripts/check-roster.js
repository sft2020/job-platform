// Checks www.startupsfortomorrow.de/ueber-uns for the current Inner Circle and
// Netzwerkmitglieder ("Der erweiterte Kreis") rosters, and reconciles
// config/companies.json against it:
//   - a tracked company whose homepage is no longer listed on the site is removed
//     (and its manual job entries with it)
//   - a company listed on the site but not yet tracked is added, with a best-effort
//     auto-detected Personio/Recruitee/join.com feed, or as an empty "manual" entry
//     if nothing could be detected (see README's "Known limitations")
// Deliberately excluded companies (config/excluded.json) are never re-added even if
// still listed on the site, and companies marked "pinned": true in
// config/companies.json are never removed even though they aren't listed there.
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const UEBER_UNS_URL = "https://www.startupsfortomorrow.de/ueber-uns";
const COMPANIES_PATH = fileURLToPath(new URL("../config/companies.json", import.meta.url));
const EXCLUDED_PATH = fileURLToPath(new URL("../config/excluded.json", import.meta.url));
const MANUAL_JOBS_PATH = fileURLToPath(new URL("../data/manual-jobs.json", import.meta.url));

const CARD_MARKER = '<div role="listitem" class="startups_item w-dyn-item">';
const EXTERNAL_LINK_EXCLUDE =
  /startupsfortomorrow|website-files\.com|facebook\.com|instagram\.com|linkedin\.com|typeform\.com|goodaim\.de|twitter\.com|x\.com|tiktok\.com|youtube\.com/i;
const CAREER_PATHS = [
  "", // homepage itself may already contain the link/iframe
  "/pages/karriere",
  "/pages/jobs",
  "/pages/stellenanzeigen",
  "/karriere",
  "/jobs",
  "/careers",
];

function normalizeHomepage(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, "").toLowerCase();
  } catch {
    return null;
  }
}

function extractSection(html, headingMarker) {
  const start = html.indexOf(headingMarker);
  if (start === -1) return "";
  const sectionStart = html.lastIndexOf("<section", start);
  const sectionEnd = html.indexOf("</section>", start);
  if (sectionStart === -1 || sectionEnd === -1) return "";
  return html.slice(sectionStart, sectionEnd + "</section>".length);
}

function splitCards(sectionHtml) {
  return sectionHtml.split(CARD_MARKER).slice(1);
}

function decodeEntities(text) {
  return text
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

function cardName(card) {
  const m = card.match(/<h2 class="heading-style-h3">(.*?)<\/h2>/);
  return m ? decodeEntities(m[1]).trim() : null;
}

async function fetchUeberUnsHtml() {
  const res = await fetch(UEBER_UNS_URL);
  if (!res.ok) throw new Error(`${UEBER_UNS_URL} returned HTTP ${res.status}`);
  return res.text();
}

async function fetchInnerCircleRoster(html) {
  const section = extractSection(html, 'Der &quot;Inner Circle&quot;');
  const roster = [];
  for (const card of splitCards(section)) {
    const slugMatch = card.match(/href="\/startups\/([^"]+)"/);
    if (!slugMatch) continue;
    const slug = slugMatch[1];
    const name = cardName(card) ?? slug;
    let homepage = null;
    try {
      const res = await fetch(`https://www.startupsfortomorrow.de/startups/${slug}`);
      if (res.ok) {
        const detailHtml = await res.text();
        const hrefs = [...detailHtml.matchAll(/href="(https?:\/\/[^"]+)"/g)].map((m) => m[1]);
        const external = hrefs.find((h) => !EXTERNAL_LINK_EXCLUDE.test(h));
        if (external) homepage = normalizeHomepage(external);
      }
    } catch {
      // Leave homepage null - this company is skipped (can't be matched or added)
      // rather than guessed at, but it stays tracked if already in companies.json
      // since we can't confirm it's actually gone.
    }
    roster.push({ name, homepage, tier: "inner-circle" });
  }
  return roster;
}

function fetchNetzwerkRoster(html) {
  const section = extractSection(html, "Die Netzwerkmitgliedschaft");
  const roster = [];
  for (const card of splitCards(section)) {
    // The site's "Zur Webseite" label uses a non-breaking space (U+00A0) between the
    // words, not a regular one - \s matches both, a literal " " would silently match
    // nothing.
    const linkMatch = card.match(/<a href="([^"]+)" class="button outline-2 w-button">Zur\s*Webseite<\/a>/);
    if (!linkMatch) continue;
    const homepage = normalizeHomepage(linkMatch[1]);
    if (!homepage) continue;
    roster.push({ name: cardName(card) ?? homepage, homepage, tier: "netzwerkmitglied" });
  }
  return roster;
}

function detectFromHtml(html) {
  const personio = html.match(/([a-z0-9-]+\.jobs\.personio\.(?:de|com))/i);
  if (personio) return { type: "personio", feedUrl: `https://${personio[1]}/xml` };
  const recruitee = html.match(/([a-z0-9-]+\.recruitee\.com)/i);
  if (recruitee) return { type: "recruitee", feedUrl: `https://${recruitee[1]}/api/offers/` };
  const join = html.match(/join\.com\/companies\/([a-z0-9-]+)/i);
  if (join) return { type: "join", feedUrl: `https://join.com/companies/${join[1]}` };
  return null;
}

/** Best-effort feed auto-detection for a newly discovered company's homepage. */
async function detectFeed(homepage) {
  for (const base of [`https://www.${homepage}`, `https://${homepage}`]) {
    for (const path of CAREER_PATHS) {
      try {
        const res = await fetch(base + path);
        if (!res.ok) continue;
        const html = await res.text();
        const detected = detectFromHtml(html);
        if (detected) return detected;
      } catch {
        // try the next path/base
      }
    }
  }
  return null;
}

const GERMAN_TRANSLITERATION = { ä: "ae", ö: "oe", ü: "ue", ß: "ss" };

function slugify(name) {
  return name
    .toLowerCase()
    .replace(/[äöüß]/g, (ch) => GERMAN_TRANSLITERATION[ch])
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

async function main() {
  const [companies, excluded, manualJobs] = await Promise.all([
    JSON.parse(await readFile(COMPANIES_PATH, "utf-8")),
    JSON.parse(await readFile(EXCLUDED_PATH, "utf-8")),
    JSON.parse(await readFile(MANUAL_JOBS_PATH, "utf-8")),
  ]);

  const excludedHomepages = new Set(excluded.map((e) => e.homepage));

  const html = await fetchUeberUnsHtml();
  const [innerCircle, netzwerk] = await Promise.all([
    fetchInnerCircleRoster(html),
    Promise.resolve(fetchNetzwerkRoster(html)),
  ]);
  const live = [...innerCircle, ...netzwerk].filter((c) => c.homepage);
  const liveHomepages = new Set(live.map((c) => c.homepage));

  console.log(`Live roster: ${live.length} compan(y/ies) found on ${UEBER_UNS_URL}.`);

  const removed = [];
  const kept = companies.filter((c) => {
    // "pinned" companies were added by hand and aren't listed on the site, so
    // their absence from the live roster is expected - keep them.
    if (c.pinned || liveHomepages.has(c.homepage)) return true;
    removed.push(c);
    return false;
  });
  for (const c of removed) {
    delete manualJobs[c.slug];
    console.log(`[removed] ${c.name} (${c.homepage}) - no longer listed on the site.`);
  }

  const trackedHomepages = new Set(companies.map((c) => c.homepage));
  const added = [];
  for (const entry of live) {
    if (trackedHomepages.has(entry.homepage) || excludedHomepages.has(entry.homepage)) continue;
    const feed = await detectFeed(entry.homepage);
    const slug = slugify(entry.name) || slugify(entry.homepage);
    const newCompany = feed
      ? { slug, name: entry.name, homepage: entry.homepage, type: feed.type, feedUrl: feed.feedUrl }
      : { slug, name: entry.name, homepage: entry.homepage, type: "manual" };
    kept.push(newCompany);
    if (!feed) manualJobs[slug] = manualJobs[slug] ?? [];
    added.push(newCompany);
    trackedHomepages.add(entry.homepage);
    console.log(
      `[added] ${entry.name} (${entry.homepage}) as "${newCompany.type}"` +
        (feed ? ` -> ${feed.feedUrl}` : " (no feed detected - maintain manually)")
    );
  }

  if (removed.length === 0 && added.length === 0) {
    console.log("No roster changes.");
    return;
  }

  kept.sort((a, b) => a.slug.localeCompare(b.slug));
  await writeFile(COMPANIES_PATH, JSON.stringify(kept, null, 2) + "\n");
  await writeFile(MANUAL_JOBS_PATH, JSON.stringify(manualJobs, null, 2) + "\n");
  console.log(`Done. added=${added.length} removed=${removed.length}`);
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
