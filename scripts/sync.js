import { readFile, writeFile, mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { fetchPersonioJobs } from "../src/fetchers/personio.js";
import { fetchRecruiteeJobs } from "../src/fetchers/recruitee.js";
import { fetchManualJobs } from "../src/fetchers/manual.js";
import { fetchJoinJobs } from "../src/fetchers/join.js";
import { loadDepartmentRules, normalizeDepartment } from "../src/departments.js";

const COMPANIES_PATH = fileURLToPath(new URL("../config/companies.json", import.meta.url));
const OUTPUT_PATH = fileURLToPath(new URL("../data/public/jobs.json", import.meta.url));

const FETCHERS = {
  personio: fetchPersonioJobs,
  recruitee: fetchRecruiteeJobs,
  manual: fetchManualJobs,
  join: fetchJoinJobs,
};

async function collectJobs(companies) {
  const jobs = [];
  for (const company of companies) {
    const fetchFn = FETCHERS[company.type];
    if (!fetchFn) {
      console.warn(`[skip] ${company.slug}: unknown source type "${company.type}"`);
      continue;
    }
    try {
      const companyJobs = await fetchFn(company);
      console.log(`[ok] ${company.slug}: ${companyJobs.length} job(s)`);
      jobs.push(...companyJobs);
    } catch (err) {
      // One company's feed breaking (site redesign, feed moved, temporary outage)
      // should not take down the whole sync, and should not wipe that company's
      // jobs from the public file either - keep whatever was last generated for it.
      console.error(`[error] ${company.slug}: ${err.message}`);
    }
  }
  return jobs;
}

function warnAboutMissingDescriptions(jobs) {
  // A job with no description shows "Keine Beschreibung verfügbar." on the live
  // page instead of real content - almost always a sign that a manual company's
  // entry in data/manual-jobs.json was added with just title/location/applyUrl
  // and never had its "description" filled in. Surfaced here (GitHub Actions
  // logs, visible on every sync run) so it gets caught and fixed right away
  // instead of sitting unnoticed on the live site.
  const missing = jobs.filter((j) => !j.description || !j.description.trim());
  for (const j of missing) {
    console.warn(`[missing description] ${j.companySlug}: "${j.title}" has no description - add one to data/manual-jobs.json (or check the source feed).`);
  }
  return missing.length;
}

// "Initiativbewerbung" (unsolicited application) placeholders aren't real open
// roles. The Personio fetcher already drops ones filed under that category, but
// some companies file them under a normal department (e.g. vetain under "HR"),
// so catch them by title too, for every source.
function isUnsolicitedPlaceholder(job) {
  return /^\s*initiativbewerbung/i.test(job.title || "");
}

async function main() {
  const companies = JSON.parse(await readFile(COMPANIES_PATH, "utf-8"));
  const departmentRules = await loadDepartmentRules();
  const jobs = (await collectJobs(companies))
    .filter((j) => !isUnsolicitedPlaceholder(j))
    .map((j) => normalizeDepartment(j, departmentRules));
  console.log(`Collected ${jobs.length} job(s) total across ${companies.length} compan(y/ies).`);
  const missingCount = warnAboutMissingDescriptions(jobs);
  if (missingCount > 0) {
    console.warn(`${missingCount} job(s) have no description - see warnings above.`);
  }

  // The roster (every tracked company, regardless of whether it currently has
  // open roles) ships inside jobs.json too, so the embed's company filter and
  // overview list stay in sync with config/companies.json automatically -
  // nothing to edit in webflow-preview/embed-core.js when a company is added
  // or removed (see scripts/check-roster.js).
  const roster = companies.map((c) => ({ slug: c.slug, name: c.name, industry: c.industry ?? "" }));

  await mkdir(fileURLToPath(new URL("../data/public", import.meta.url)), { recursive: true });
  await writeFile(
    OUTPUT_PATH,
    JSON.stringify({ generatedAt: new Date().toISOString(), roster, jobs }, null, 2)
  );
  console.log(`Wrote ${jobs.length} job(s) and a ${roster.length}-company roster to data/public/jobs.json`);
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
