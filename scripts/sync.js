import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { fetchPersonioJobs } from "../src/fetchers/personio.js";
import { fetchRecruiteeJobs } from "../src/fetchers/recruitee.js";
import { fetchManualJobs } from "../src/fetchers/manual.js";
import { WebflowClient, jobToFieldData } from "../src/webflow.js";

const COMPANIES_PATH = fileURLToPath(new URL("../config/companies.json", import.meta.url));

const FETCHERS = {
  personio: fetchPersonioJobs,
  recruitee: fetchRecruiteeJobs,
  manual: fetchManualJobs,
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
      // should not take down the whole sync.
      console.error(`[error] ${company.slug}: ${err.message}`);
    }
  }
  return jobs;
}

function fieldDataChanged(existingFieldData, nextFieldData) {
  const keys = Object.keys(nextFieldData);
  return keys.some((key) => (existingFieldData?.[key] ?? "") !== (nextFieldData[key] ?? ""));
}

async function main() {
  const companies = JSON.parse(await readFile(COMPANIES_PATH, "utf-8"));
  const jobs = await collectJobs(companies);
  console.log(`Collected ${jobs.length} job(s) total across ${companies.length} compan(y/ies).`);

  const webflow = new WebflowClient({
    apiToken: process.env.WEBFLOW_API_TOKEN,
    collectionId: process.env.WEBFLOW_JOBS_COLLECTION_ID,
  });

  const existingItems = await webflow.listItems();
  const existingByExternalId = new Map(
    existingItems
      .filter((item) => item.fieldData?.["external-id"])
      .map((item) => [item.fieldData["external-id"], item])
  );

  let created = 0;
  let updated = 0;
  let unchanged = 0;

  for (const job of jobs) {
    const fieldData = jobToFieldData(job);
    const existing = existingByExternalId.get(job.externalId);

    if (!existing) {
      await webflow.createItem(fieldData);
      created += 1;
    } else if (fieldDataChanged(existing.fieldData, fieldData)) {
      await webflow.updateItem(existing.id, fieldData);
      updated += 1;
    } else {
      unchanged += 1;
    }
    existingByExternalId.delete(job.externalId);
  }

  // Anything left in existingByExternalId is a job that disappeared from every
  // source feed (closed position) - remove it so the Webflow collection never
  // shows stale postings.
  let removed = 0;
  for (const stale of existingByExternalId.values()) {
    await webflow.deleteItem(stale.id);
    removed += 1;
  }

  console.log(
    `Done. created=${created} updated=${updated} unchanged=${unchanged} removed=${removed}`
  );
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
