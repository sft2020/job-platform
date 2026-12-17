// The "Art" filter only distinguishes Vollzeit / Teilzeit / Praktikum, so for
// regular roles the offer's weekly hours say more than its contract code.
// Mapped onto the final filter value by config/employment-types.json.
function employmentType(o) {
  const code = o.employment_type_code ?? "";
  if (/intern|trainee|freelance/i.test(code)) return code;
  const min = Number(o.min_hours) || 0;
  const max = Number(o.max_hours) || 0;
  if (max > 0 && max < 40) return "part-time";
  if (min > 0 && min < 40 && max >= 40) return "full-or-part-time";
  if (max >= 40) return "full-time";
  return code;
}

/**
 * Fetches and normalizes a company's public Recruitee job offers API.
 * @param {{slug: string, name: string, feedUrl: string}} company
 * @returns {Promise<Array<object>>} normalized jobs
 */
export async function fetchRecruiteeJobs(company) {
  const res = await fetch(company.feedUrl);
  if (!res.ok) {
    throw new Error(`Recruitee feed for ${company.slug} returned HTTP ${res.status}`);
  }
  const data = await res.json();
  const offers = data.offers ?? [];

  return offers.map((o) => ({
    externalId: `recruitee-${company.slug}-${o.id}`,
    companySlug: company.slug,
    companyName: company.name,
    title: o.title ?? "",
    location: o.location || o.city || "",
    department: o.department ?? "",
    employmentType: employmentType(o),
    workMode: o.remote ? "Remote" : o.hybrid ? "Hybrid" : "",
    description: o.description ?? "",
    applyUrl: o.careers_apply_url || o.careers_url,
    source: "recruitee",
  }));
}
