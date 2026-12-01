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
    employmentType: o.employment_type_code ?? "",
    workMode: o.remote ? "Remote" : o.hybrid ? "Hybrid" : "",
    description: o.description ?? "",
    applyUrl: o.careers_apply_url || o.careers_url,
    source: "recruitee",
  }));
}
