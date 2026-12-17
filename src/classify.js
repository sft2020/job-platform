// Sorts each job into one fixed set of filter values, driven by a rules file
// in config/ (config/departments.json for "Bereich", config/employment-types.json
// for "Art" - see their _comment for how the rules are applied).
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

export async function loadRules(configName) {
  const path = fileURLToPath(new URL(`../config/${configName}`, import.meta.url));
  const config = JSON.parse(await readFile(path, "utf-8"));
  const categories = new Set(config.categories);
  const check = (target, where) => {
    if (!categories.has(target)) {
      throw new Error(`config/${configName}: "${target}" (${where}) is not one of "categories"`);
    }
    return target;
  };
  const bySource = new Map(
    Object.entries(config.bySource).map(([raw, target]) => [raw.trim().toLowerCase(), check(target, `bySource "${raw}"`)])
  );
  const compile = (list, key) =>
    (list ?? []).map(({ pattern, value }) => ({
      regex: new RegExp(pattern, "i"),
      value: check(value, `${key} "${pattern}"`),
    }));
  return {
    configName,
    byTitleFirst: compile(config.byTitleFirst, "byTitleFirst"),
    bySource,
    byTitle: compile(config.byTitle, "byTitle"),
    hours: config.hours
      ? { ...config.hours, regex: new RegExp(config.hours.pattern, "i"), below: check(config.hours.below, "hours.below") }
      : null,
    fallback: check(config.fallback, "fallback"),
  };
}

// Returns the job with `field` set to its normalized value and the source
// feed's original value kept as `${field}Raw`.
export function classify(job, field, rules) {
  const raw = String(job[field] ?? "").trim();
  const title = job.title || "";
  let value = rules.byTitleFirst.find((r) => r.regex.test(title))?.value;
  if (!value && rules.hours) {
    const m = rules.hours.regex.exec(`${title} ${raw}`);
    if (m && Number(m[1]) < rules.hours.fullTimeFrom) value = rules.hours.below;
  }
  if (!value) value = rules.bySource.get(raw.toLowerCase());
  if (!value) value = rules.byTitle.find((r) => r.regex.test(title))?.value;
  if (!value) {
    value = rules.fallback;
    console.warn(
      `[unmapped ${field}] ${job.companySlug}: "${job.title}" (source value: "${raw}") -> "${rules.fallback}". ` +
        `Add a matching entry to config/${rules.configName} if a better one fits.`
    );
  }
  return { ...job, [field]: value, [`${field}Raw`]: raw };
}
