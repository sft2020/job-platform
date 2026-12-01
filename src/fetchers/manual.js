import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const DATA_PATH = fileURLToPath(new URL("../../data/manual-jobs.json", import.meta.url));

/**
 * Reads the hand-maintained job list for a company with no automated feed.
 * @param {{slug: string, name: string}} company
 * @returns {Promise<Array<object>>} normalized jobs
 */
export async function fetchManualJobs(company) {
  const raw = await readFile(DATA_PATH, "utf-8");
  const all = JSON.parse(raw);
  const jobs = all[company.slug] ?? [];

  return jobs.map((j) => ({
    externalId: `manual-${company.slug}-${j.id}`,
    companySlug: company.slug,
    companyName: company.name,
    title: j.title ?? "",
    location: j.location ?? "",
    department: j.department ?? "",
    employmentType: j.employmentType ?? "",
    workMode: j.workMode ?? "",
    description: j.description ?? "",
    applyUrl: j.applyUrl ?? "",
    source: "manual",
  }));
}
