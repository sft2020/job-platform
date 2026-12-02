function extractNextData(html) {
  const match = html.match(/<script id="__NEXT_DATA__"[^>]*>(.*?)<\/script>/s);
  if (!match) return null;
  try {
    return JSON.parse(match[1]);
  } catch {
    return null;
  }
}

const EMPLOYMENT_TYPE_MAP = {
  Employee: "permanent",
  Internship: "intern",
  "Working student": "working_student",
  Freelance: "freelance",
};

/**
 * Fetches and normalizes a company's public join.com job board.
 * @param {{slug: string, name: string, feedUrl: string}} company feedUrl is the join.com company slug URL, e.g. https://join.com/companies/founders-bay
 * @returns {Promise<Array<object>>} normalized jobs
 */
export async function fetchJoinJobs(company) {
  const res = await fetch(company.feedUrl);
  if (!res.ok) {
    throw new Error(`join.com page for ${company.slug} returned HTTP ${res.status}`);
  }
  const html = await res.text();
  const data = extractNextData(html);
  const items = data?.props?.pageProps?.pageData?.jobs?.items ?? [];

  const jobs = [];
  for (const item of items) {
    const jobUrl = `${company.feedUrl}/${item.idParam}`;
    let description = "";
    let workMode = "";
    try {
      const jobRes = await fetch(jobUrl);
      if (jobRes.ok) {
        const jobHtml = await jobRes.text();
        const jobData = extractNextData(jobHtml);
        const job = jobData?.props?.pageProps?.pageData?.job;
        description = job?.description ?? "";
        if (job?.workplaceType === "REMOTE") workMode = "Remote";
        else if (job?.workplaceType === "HYBRID") workMode = "Hybrid";
      }
    } catch {
      // Missing description shouldn't drop the job entirely - list it without one.
    }

    jobs.push({
      externalId: `join-${company.slug}-${item.id}`,
      companySlug: company.slug,
      companyName: company.name,
      title: item.title ?? "",
      location: item.city?.cityName ?? "",
      department: item.category?.name ?? "",
      employmentType: EMPLOYMENT_TYPE_MAP[item.employmentType?.name] ?? item.employmentType?.name ?? "",
      workMode,
      description,
      applyUrl: jobUrl,
      source: "join",
    });
  }
  return jobs;
}
