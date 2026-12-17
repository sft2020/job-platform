(function () {
  "use strict";

  const JOBS_URL = "https://raw.githubusercontent.com/sft2020/job-platform/main/data/public/jobs.json";

  const CSS = `
    .sft-jobs {
      --bg: #fff;
      --surface: #fff;
      --ink: #000;
      --ink-soft: #666;
      --border: #000;
      --tag-bg: #eee;
      --tag-ink: #000;
      --mint: #46e5a9;
      --lachs: #f15104;
      --lachs-light: #ebbebe;
      --apple: #a4f246;
      --green-dark: #00624f;
      --apply-bg: #000;
      --apply-ink: #fff;
      background: var(--bg); color: var(--ink);
      font-family: "Inter", Verdana, sans-serif;
      color-scheme: light;
    }
    .sft-jobs, .sft-jobs * { box-sizing: border-box; }
    .sft-jobs h1, .sft-jobs h2, .sft-jobs h3 {
      font-family: "Bricolage Grotesque", Georgia, sans-serif; font-weight: 500; line-height: 1; margin: 0;
    }
    .sft-jobs a { color: inherit; }

    .sft-jobs .wrap { max-width: 1180px; margin: 0 auto; padding: 2rem 1rem 4rem; }

    .sft-jobs header.hero { margin-top: 3rem; margin-bottom: 2.5rem; }
    .sft-jobs h1.title { font-size: clamp(2.2rem, 1.3rem + 4vw, 4rem); text-wrap: balance; }
    .sft-jobs h1.title .count { font-variant-numeric: tabular-nums; }
    .sft-jobs .sub { color: var(--ink); max-width: 58ch; margin: 1rem 0 0; line-height: 1.5; font-size: 1.05rem; }

    .sft-jobs .filterbar {
      background: var(--surface); color: var(--ink); border: 2px solid var(--border); border-radius: 1.5rem;
      padding: 0.9rem 1rem 1rem; display: flex; flex-direction: column; gap: 0.7rem; margin-bottom: 2rem;
    }
    .sft-jobs .reset-row { display: flex; justify-content: flex-end; margin-bottom: 0.5rem; }
    .sft-jobs .reset-link {
      background: none; border: none; padding: 0; margin: 0; font: inherit; font-size: 0.78rem;
      color: var(--ink-soft); cursor: pointer; text-decoration: underline; text-underline-offset: 0.15em;
      transition: color 0.15s ease;
    }
    .sft-jobs .reset-link:hover { color: var(--mint); }
    .sft-jobs .filterbar .search {
      width: 100%; background: transparent; border: none; border-bottom: 1px solid var(--tag-bg);
      color: inherit; font: inherit; font-size: 0.95rem; padding-bottom: 0.6rem; min-width: 0;
    }
    .sft-jobs .filterbar .search::placeholder { color: var(--ink-soft); }
    .sft-jobs .filterbar .search:focus { outline: none; }
    .sft-jobs .filter-row { display: flex; align-items: center; gap: 0.7rem; min-width: 0; }
    .sft-jobs .filter-row .label {
      flex: 0 0 auto; font-size: 0.72rem; text-transform: uppercase; letter-spacing: 0.04em;
      color: var(--ink-soft); font-weight: 600; width: 3.2rem;
    }
    .sft-jobs .scrollrow {
      flex: 1 1 auto; min-width: 0; display: flex; gap: 0.4rem; overflow-x: auto; scrollbar-width: none; padding: 0.1rem;
    }
    .sft-jobs .scrollrow::-webkit-scrollbar { display: none; }
    .sft-jobs .chip {
      flex: 0 0 auto; border: 1px solid var(--border); border-radius: 4rem; padding: 0.4rem 0.9rem;
      background: var(--tag-bg); color: var(--ink); font: inherit; font-size: 0.82rem;
      text-transform: uppercase; letter-spacing: 0.02em; cursor: pointer; white-space: nowrap;
    }
    .sft-jobs .chip[aria-pressed="true"] { background: var(--mint); border-color: var(--mint); color: #000; font-weight: 600; }
    .sft-jobs .chip .n { opacity: 0.65; margin-left: 0.35rem; font-variant-numeric: tabular-nums; }

    .sft-jobs .results {
      display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 1rem;
      align-items: stretch;
    }

    /* The open description is an absolutely positioned overlay (see below), so it never
       adds to a card's own content height - every card in a row can safely stretch to
       match its tallest neighbor without an opened description dragging the whole row
       (and its siblings) along with it. */
    .sft-jobs .card {
      position: relative; background: var(--card-bg, var(--surface)); border: 2px solid var(--border);
      border-radius: 1.5rem; padding: 1.3rem 1.4rem; display: flex; flex-direction: column;
      gap: 0.7rem; min-width: 0;
    }
    .sft-jobs .card.is-mint { --card-bg: var(--mint); }
    .sft-jobs .card.is-rosa { --card-bg: var(--lachs-light); }
    .sft-jobs .card.is-apple { --card-bg: var(--apple); }
    .sft-jobs .card.is-orange { --card-bg: var(--lachs); }
    .sft-jobs .card.is-dark { --card-bg: var(--green-dark); color: var(--mint); }
    .sft-jobs .card.is-dark .company { color: var(--mint); opacity: 0.85; }
    .sft-jobs .card.is-dark .detail-toggle { color: var(--mint); }
    .sft-jobs .card.is-dark .description { color: var(--mint); }
    /* With the description open, the card's own bottom edge merges into the overlay
       below it so the two read as one seamless frame instead of two stacked boxes
       with a visible seam. The border width itself must stay 2px either way (only
       its color/radius change) - removing it entirely would shrink the card's own
       box by 2px, which with align-items:stretch recomputes that whole grid row's
       height and visibly nudges every card in the row by a pixel or two. */
    .sft-jobs .card:has(.description:not([hidden])) {
      border-bottom-color: transparent; border-bottom-left-radius: 0; border-bottom-right-radius: 0;
    }
    .sft-jobs .card.is-dark a.apply { background: var(--mint); color: #000; border-color: var(--mint); }
    .sft-jobs .card .company {
      text-transform: uppercase; letter-spacing: 0.03em; font-size: 0.75rem; font-weight: 600; color: var(--ink);
    }
    .sft-jobs .card h3 { font-size: 1.25rem; font-weight: 500; }
    .sft-jobs .tagrow { display: flex; flex-wrap: wrap; gap: 0.4rem; }
    .sft-jobs .tag {
      border: 1px solid var(--border); background: var(--tag-bg); color: var(--tag-ink); border-radius: 4rem;
      padding: 0.25rem 0.75rem; font-size: 0.72rem; text-transform: uppercase; letter-spacing: 0.02em; font-weight: 600;
    }
    .sft-jobs .tag.is-type { background: #000; color: #fff; border-color: #000; }
    .sft-jobs .card.is-dark .tag.is-type { background: var(--mint); color: #000; border-color: var(--mint); }

    .sft-jobs .card-foot { display: flex; justify-content: space-between; align-items: center; gap: 1rem; margin-top: auto; flex-wrap: wrap; }
    /* Fixed width (sized for the longer of the two states) so switching between
       "Beschreibung anzeigen" and "Beschreibung ausblenden" never changes the
       button's own box size and nudges the apply button next to it. */
    .sft-jobs .detail-toggle {
      background: none; border: none; color: var(--ink); font: inherit; font-size: 0.82rem;
      font-weight: 600; cursor: pointer; padding: 0.2rem 0; text-decoration: underline; text-underline-offset: 2px;
      min-width: 13em; text-align: left; flex: 0 0 auto;
    }
    .sft-jobs a.apply {
      background: var(--apply-bg); color: var(--apply-ink); text-decoration: none; text-transform: uppercase;
      font-weight: 600; letter-spacing: 0.02em; font-size: 0.78rem; padding: 0.7rem 1.3rem; border-radius: 3rem;
      white-space: nowrap; border: 1px solid var(--apply-bg);
    }
    .sft-jobs a.apply:hover { background: var(--mint); color: #000; border-color: var(--mint); }

    .sft-jobs .description {
      font-size: 0.9rem; line-height: 1.6; color: var(--ink); overflow-wrap: anywhere; min-width: 0;
    }
    .sft-jobs .description * {
      background-color: transparent !important; color: inherit !important;
      max-width: 100% !important; box-sizing: border-box !important;
    }
    /* Opened description floats below the card instead of pushing its own height, so a
       long description never forces every card in the same grid row to stretch to match. */
    .sft-jobs .description:not([hidden]) {
      position: absolute; top: 100%; left: -2px; right: -2px; z-index: 5;
      background: var(--card-bg, var(--surface)); border: 2px solid var(--border); border-top: none;
      border-radius: 0 0 1.5rem 1.5rem; padding: 0.9rem 1.4rem 1.3rem;
      max-height: min(32rem, 70vh); overflow-y: auto; box-shadow: 0 16px 28px rgba(0, 0, 0, 0.18);
    }
    .sft-jobs .description ul { padding-left: 1.2rem; }
    .sft-jobs .description h3 { font-family: inherit; font-size: 0.92rem; font-weight: 700; margin: 0.8rem 0 0.2rem; }
    .sft-jobs .description h3:first-child { margin-top: 0; }
    .sft-jobs .description img, .sft-jobs .description table, .sft-jobs .description iframe { max-width: 100%; }
    .sft-jobs .description table { display: block; overflow-x: auto; }

    .sft-jobs .empty {
      text-align: center; color: var(--ink-soft); padding: 3rem 1rem; border: 2px dashed var(--border);
      border-radius: 1.5rem; font-size: 0.95rem; grid-column: 1 / -1;
    }

    .sft-jobs .roster { margin-top: 3.5rem; }
    .sft-jobs .roster h2 { font-size: 1.6rem; margin-bottom: 1rem; }
    .sft-jobs .roster-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(190px, 1fr)); gap: 0.6rem; }
    .sft-jobs .roster-item {
      border: 2px solid var(--border); border-radius: 1rem; padding: 0.7rem 0.9rem; font-size: 0.84rem;
      display: flex; justify-content: space-between; gap: 0.6rem; color: var(--ink-soft); background: var(--surface);
      width: 100%; text-align: left; font-family: inherit; appearance: none; margin: 0; cursor: pointer;
      transition: background-color 0.15s ease, color 0.15s ease;
    }
    .sft-jobs .roster-item b { color: var(--ink); font-weight: 600; transition: color 0.15s ease; }
    /* Hover highlight cycles through the same CI colors the job cards above use,
       so clicking through the overview feels like part of the same system. */
    .sft-jobs .roster-item:hover { background: var(--tag-bg); }
    .sft-jobs .roster-item.is-mint:hover { background: var(--mint); }
    .sft-jobs .roster-item.is-rosa:hover { background: var(--lachs-light); }
    .sft-jobs .roster-item.is-apple:hover { background: var(--apple); }
    .sft-jobs .roster-item.is-orange:hover { background: var(--lachs); color: #fff; }
    .sft-jobs .roster-item.is-orange:hover b { color: #fff; }
    .sft-jobs .roster-item.is-dark:hover { background: var(--green-dark); color: var(--mint); }
    .sft-jobs .roster-item.is-dark:hover b { color: var(--mint); }

    .sft-jobs footer.sft-foot {
      margin-top: 3.5rem; background: var(--green-dark); color: var(--mint); border-radius: 1.5rem;
      padding: 1.6rem 1.8rem; outline: 2px solid #000; outline-offset: -1px;
    }
    .sft-jobs footer.sft-foot p { margin: 0; font-size: 0.85rem; line-height: 1.6; max-width: 65ch; }
    .sft-jobs footer.sft-foot p.disclaimer {
      margin-top: 0.9rem; padding-top: 0.9rem; border-top: 1px solid rgba(70, 229, 169, 0.3); opacity: 0.85;
    }
    .sft-jobs footer.sft-foot code { background: rgba(0,0,0,0.25); padding: 0.1rem 0.35rem; border-radius: 0.3rem; }
  `;

  const MARKUP = `
    <div class="sft-jobs">
      <div class="wrap">
        <header class="hero">
          <h1 class="title"><span class="count" id="sft-result-count">0</span> offene Stellen</h1>
          <p class="sub">Hier findest du alle offenen Stellen unserer Mitgliedsunternehmen. Vielleicht ist dein nächster Job mit Sinn dabei?</p>
        </header>

        <div class="reset-row"><button type="button" class="reset-link" id="sft-reset-filters">Filter zur&uuml;cksetzen</button></div>
        <div class="filterbar">
          <input id="sft-q" class="search" type="text" placeholder="Jobtitel, Ort, Team suchen…" autocomplete="off">
          <div class="filter-row"><span class="label">Startup</span><div class="scrollrow" id="sft-company-filters"></div></div>
          <div class="filter-row"><span class="label">Branche</span><div class="scrollrow" id="sft-industry-filters"></div></div>
          <div class="filter-row"><span class="label">Ort</span><div class="scrollrow" id="sft-location-filters"></div></div>
          <div class="filter-row"><span class="label">Art</span><div class="scrollrow" id="sft-type-filters"></div></div>
          <div class="filter-row"><span class="label">Bereich</span><div class="scrollrow" id="sft-department-filters"></div></div>
        </div>

        <main>
          <div class="results" id="sft-results"></div>

          <div class="roster">
            <h2>Übersicht</h2>
            <div class="roster-grid" id="sft-roster"></div>
          </div>

          <footer class="sft-foot">
            <p>
              Alle offenen Stellen unserer Mitgliedsunternehmen, automatisch t&auml;glich aktualisiert.
            </p>
            <p class="disclaimer">
              Wir übernehmen keine Haftung für die hier angezeigten Stellen &ndash; weder auf (rechtliche) Korrektheit
              noch Vollständigkeit.
            </p>
          </footer>
        </main>
      </div>
    </div>
  `;

  function mountFonts() {
    if (document.getElementById("sft-jobs-fonts")) return;
    const link = document.createElement("link");
    link.id = "sft-jobs-fonts";
    link.rel = "stylesheet";
    link.href = "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Bricolage+Grotesque:wght@400;500;600;700&display=swap";
    document.head.appendChild(link);
  }

  function mountStyle() {
    if (document.getElementById("sft-jobs-style")) return;
    const style = document.createElement("style");
    style.id = "sft-jobs-style";
    style.textContent = CSS;
    document.head.appendChild(style);
  }

  // scripts/sync.js already maps every job's employment type onto the final
  // "Art" value (config/employment-types.json), so only an empty one needs a label.
  const EMPLOYMENT_LABELS = { "": "Sonstige" };
  // Populated from jobs.json's "roster" field (itself generated from
  // config/companies.json by scripts/sync.js) rather than hardcoded here, so
  // adding/removing a company never requires touching this file - see
  // scripts/check-roster.js, which keeps config/companies.json itself in sync
  // with www.startupsfortomorrow.de's member list.
  let ROSTER = [];

  function employmentLabel(code) {
    return EMPLOYMENT_LABELS[(code || "").toLowerCase()] || code || "Sonstige";
  }

  // The "Art" filter values a job counts under. scripts/sync.js already maps
  // every job onto Vollzeit / Teilzeit / Vollzeit oder Teilzeit /
  // Praktikum/Werkstudent*in / Sonstige (config/employment-types.json); a
  // "Vollzeit oder Teilzeit" job is listed under both Vollzeit and Teilzeit.
  function employmentFacets(job) {
    const label = employmentLabel(job.employmentType);
    return label === "Vollzeit oder Teilzeit" ? ["Vollzeit", "Teilzeit"] : [label];
  }

  const DEPARTMENT_ABBREVIATIONS = {
    "People, Culture & Workplace Management": "People & Culture",
  };

  function departmentLabel(department) {
    const trimmed = (department || "").trim();
    if (!trimmed) return "Sonstige";
    return DEPARTMENT_ABBREVIATIONS[trimmed] || trimmed;
  }

  // A job can match several location facets at once (e.g. a hybrid role based in
  // München matches both "München" and "Hybrid" - they are not mutually exclusive).
  function jobLocationFacets(job) {
    const facets = [];
    const city = job.location ? job.location.split(",")[0].trim() : "";
    if (city) facets.push(city);
    if (job.workMode === "Remote" || job.workMode === "Hybrid") facets.push(job.workMode);
    return facets.length ? facets : ["Unbekannt"];
  }

  async function init(root) {
    mountFonts();
    mountStyle();
    root.innerHTML = MARKUP;

    let jobs = [];
    try {
      const res = await fetch(JOBS_URL, { cache: "no-store" });
      const data = await res.json();
      jobs = data.jobs || [];
      ROSTER = data.roster || [];
    } catch (e) {
      document.getElementById("sft-results").innerHTML = '<div class="empty">Stellen konnten gerade nicht geladen werden.</div>';
      return;
    }

    const state = { q: "", company: "all", industry: "all", location: "all", type: "all", department: "all" };
    const CARD_VARIANTS = ["is-mint", "is-orange", "is-rosa", "", "is-apple", "is-dark"];

    function jobIndustry(job) {
      const company = ROSTER.find((r) => r.slug === job.companySlug);
      return (company && company.industry) || "Sonstige";
    }

    function renderChipGroup(containerId, stateKey, allLabel, entries) {
      const chip = (value, label, count) => `
        <button class="chip" data-value="${value}" aria-pressed="${state[stateKey] === value}">
          ${label}<span class="n">${count}</span>
        </button>`;
      const el = document.getElementById(containerId);
      el.innerHTML = chip("all", allLabel, jobs.length) + entries.map(([v, l, c]) => chip(v, l, c)).join("");
      el.querySelectorAll(".chip").forEach((btn) =>
        btn.addEventListener("click", () => { state[stateKey] = btn.dataset.value; update(); })
      );
    }

    function renderFilters() {
      const byCompany = new Map();
      const byIndustry = new Map();
      const byLocation = new Map();
      const byType = new Map();
      const byDepartment = new Map();
      for (const j of jobs) {
        byCompany.set(j.companySlug, (byCompany.get(j.companySlug) || 0) + 1);
        const industry = jobIndustry(j);
        byIndustry.set(industry, (byIndustry.get(industry) || 0) + 1);
        for (const loc of jobLocationFacets(j)) byLocation.set(loc, (byLocation.get(loc) || 0) + 1);
        for (const type of employmentFacets(j)) byType.set(type, (byType.get(type) || 0) + 1);
        const department = departmentLabel(j.department);
        byDepartment.set(department, (byDepartment.get(department) || 0) + 1);
      }

      renderChipGroup("sft-company-filters", "company", "Alle", ROSTER.filter((c) => byCompany.has(c.slug)).map((c) => [c.slug, c.name, byCompany.get(c.slug)]));
      renderChipGroup("sft-industry-filters", "industry", "Alle", [...byIndustry.entries()].sort((a, b) => b[1] - a[1]).map(([industry, n]) => [industry, industry, n]));
      // Ort and Bereich are listed alphabetically (German collation, so
      // umlauts sort naturally and case doesn't matter), except that the
      // catch-all values always come last, in this order.
      const LAST = ["Initiativbewerbung", "Sonstige"];
      const lastRank = (label) => LAST.indexOf(label); // -1 = a normal value
      const alphabetical = (a, b) =>
        lastRank(a[0]) - lastRank(b[0]) || a[0].localeCompare(b[0], "de", { sensitivity: "base" });
      // Art has a fixed order instead; anything unexpected goes before Sonstige.
      const TYPE_ORDER = ["Vollzeit", "Teilzeit", "Praktikum/Werkstudent*in", "Sonstige"];
      const typeRank = (label) => (TYPE_ORDER.includes(label) ? TYPE_ORDER.indexOf(label) : TYPE_ORDER.length - 1.5);
      const typeOrder = (a, b) => typeRank(a[0]) - typeRank(b[0]) || alphabetical(a, b);
      renderChipGroup("sft-location-filters", "location", "Alle", [...byLocation.entries()].sort(alphabetical).map(([loc, n]) => [loc, loc, n]));
      renderChipGroup("sft-type-filters", "type", "Alle", [...byType.entries()].sort(typeOrder).map(([type, n]) => [type, type, n]));
      renderChipGroup("sft-department-filters", "department", "Alle", [...byDepartment.entries()].sort(alphabetical).map(([department, n]) => [department, department, n]));
    }

    function renderRoster() {
      const counts = new Map();
      for (const j of jobs) counts.set(j.companySlug, (counts.get(j.companySlug) || 0) + 1);
      const el = document.getElementById("sft-roster");
      el.innerHTML = ROSTER.map((c, i) => {
        const n = counts.get(c.slug) || 0;
        const variant = CARD_VARIANTS[i % CARD_VARIANTS.length];
        return `
          <button type="button" class="roster-item ${variant}" data-company="${c.slug}">
            <b>${c.name}</b><span>${n > 0 ? n + " offen" : "keine offenen Stellen"}</span>
          </button>`;
      }).join("");
      el.querySelectorAll(".roster-item").forEach((btn) =>
        btn.addEventListener("click", () => {
          state.company = btn.dataset.company;
          update();
          document.querySelector(".sft-jobs .filterbar").scrollIntoView({ behavior: "smooth", block: "start" });
        })
      );
    }

    function plainText(html) {
      return (html || "").replace(/<[^>]+>/g, " ");
    }

    function searchHaystack(job) {
      return [
        job.title, job.companyName, job.location, job.department, job.workMode,
        employmentLabel(job.employmentType), jobIndustry(job), plainText(job.description),
      ].join(" ").toLowerCase();
    }

    function matches(job) {
      if (state.company !== "all" && job.companySlug !== state.company) return false;
      if (state.industry !== "all" && jobIndustry(job) !== state.industry) return false;
      if (state.location !== "all" && !jobLocationFacets(job).includes(state.location)) return false;
      if (state.type !== "all" && !employmentFacets(job).includes(state.type)) return false;
      if (state.department !== "all" && departmentLabel(job.department) !== state.department) return false;
      if (state.q && !searchHaystack(job).includes(state.q.toLowerCase())) return false;
      return true;
    }

    function card(job, i) {
      const detailId = `sft-d${i}`;
      const variant = CARD_VARIANTS[i % CARD_VARIANTS.length];
      return `
        <article class="card ${variant}">
          <div class="company">${job.companyName}</div>
          <h3>${job.title}</h3>
          <div class="tagrow">
            ${jobLocationFacets(job).filter((f) => f !== "Unbekannt").map((f) => `<span class="tag">${f}</span>`).join("")}
            ${job.department ? `<span class="tag">${departmentLabel(job.department)}</span>` : ""}
            <span class="tag is-type">${employmentLabel(job.employmentType)}</span>
          </div>
          <div class="card-foot">
            <button class="detail-toggle" data-target="${detailId}" aria-expanded="false">Beschreibung anzeigen</button>
            <a class="apply" href="${job.applyUrl}" target="_blank" rel="noopener">Zur Stelle →</a>
          </div>
          <div class="description" id="${detailId}" hidden>${job.description || "<em>Keine Beschreibung verfügbar.</em>"}</div>
        </article>`;
    }

    function update() {
      renderFilters();
      const filtered = jobs.filter(matches);
      document.getElementById("sft-result-count").textContent = filtered.length;
      const el = document.getElementById("sft-results");
      el.innerHTML = filtered.length
        ? filtered.map(card).join("")
        : '<div class="empty">Aktuell ist kein offener Job zu finden.</div>';

      el.querySelectorAll(".detail-toggle").forEach((btn) =>
        btn.addEventListener("click", () => {
          const target = document.getElementById(btn.dataset.target);
          const open = !target.hidden;
          target.hidden = open;
          btn.setAttribute("aria-expanded", String(!open));
          btn.textContent = open ? "Beschreibung anzeigen" : "Beschreibung ausblenden";
        })
      );
    }

    document.getElementById("sft-q").addEventListener("input", (e) => { state.q = e.target.value; update(); });

    document.getElementById("sft-reset-filters").addEventListener("click", () => {
      state.q = "";
      state.company = "all"; state.industry = "all"; state.location = "all";
      state.type = "all"; state.department = "all";
      document.getElementById("sft-q").value = "";
      update();
    });

    renderRoster();
    update();
  }

  function start() {
    const root = document.getElementById("sft-jobs-root");
    if (!root) return;
    init(root);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
