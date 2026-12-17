// Normalizes each job's department into one fixed set of "Bereich" filters,
// driven by config/departments.json (see its _comment for the rules).
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const DEPARTMENTS_PATH = fileURLToPath(new URL("../config/departments.json", import.meta.url));

export async function loadDepartmentRules() {
  const config = JSON.parse(await readFile(DEPARTMENTS_PATH, "utf-8"));
  const categories = new Set(config.categories);
  const check = (target, where) => {
    if (!categories.has(target)) {
      throw new Error(`config/departments.json: "${target}" (${where}) is not one of "categories"`);
    }
    return target;
  };
  const byDepartment = new Map(
    Object.entries(config.byDepartment).map(([raw, target]) => [raw.trim().toLowerCase(), check(target, `byDepartment "${raw}"`)])
  );
  const compile = (list, key) =>
    (list ?? []).map(({ pattern, department }) => ({
      regex: new RegExp(pattern, "i"),
      department: check(department, `${key} "${pattern}"`),
    }));
  const byTitleFirst = compile(config.byTitleFirst, "byTitleFirst");
  const byTitle = compile(config.byTitle, "byTitle");
  return { byDepartment, byTitleFirst, byTitle, fallback: check(config.fallback, "fallback") };
}

// Returns the job with `department` set to its normalized Bereich and the
// source feed's original value kept as `departmentRaw`.
export function normalizeDepartment(job, rules) {
  const raw = (job.department || "").trim();
  const title = job.title || "";
  let department = rules.byTitleFirst.find((r) => r.regex.test(title))?.department;
  if (!department) department = rules.byDepartment.get(raw.toLowerCase());
  if (!department) {
    department = rules.byTitle.find((r) => r.regex.test(title))?.department;
  }
  if (!department) {
    department = rules.fallback;
    console.warn(
      `[unmapped department] ${job.companySlug}: "${job.title}" (source department: "${raw}") -> "${rules.fallback}". ` +
        `Add a matching entry to config/departments.json if a better Bereich fits.`
    );
  }
  return { ...job, department, departmentRaw: raw };
}
