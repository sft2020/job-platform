import { XMLParser } from "fast-xml-parser";

const parser = new XMLParser({
  ignoreAttributes: false,
  cdataPropName: "__cdata",
  isArray: (name) => ["position", "jobDescription"].includes(name),
});

function toArray(value) {
  if (value === undefined || value === null) return [];
  return Array.isArray(value) ? value : [value];
}

function descriptionsToHtml(jobDescriptions) {
  const list = toArray(jobDescriptions?.jobDescription);
  return list
    .map((d) => {
      const heading = typeof d.name === "string" ? d.name : "";
      const body = typeof d.value === "object" ? d.value.__cdata ?? "" : d.value ?? "";
      return heading ? `<h3>${heading}</h3>${body}` : body;
    })
    .join("\n");
}

function jobUrl(feedUrl, id) {
  // Personio feed URLs look like https://<company>.jobs.personio.de/xml
  // and the matching public job page is the same host at /job/<id>.
  const base = feedUrl.replace(/\/xml\/?$/, "");
  return `${base}/job/${id}`;
}

/**
 * Fetches and normalizes a company's Personio XML job feed.
 * @param {{slug: string, name: string, feedUrl: string}} company
 * @returns {Promise<Array<object>>} normalized jobs
 */
// Personio employment types that aren't a regular full-/part-time role.
const NON_REGULAR_TYPES = new Set(["intern", "working_student", "trainee", "freelance"]);

export async function fetchPersonioJobs(company) {
  const res = await fetch(company.feedUrl);
  if (!res.ok) {
    throw new Error(`Personio feed for ${company.slug} returned HTTP ${res.status}`);
  }
  const xml = await res.text();
  const parsed = parser.parse(xml);
  const positions = toArray(parsed?.["workzag-jobs"]?.position);

  return positions
    .map((p) => ({
      externalId: `personio-${company.slug}-${p.id}`,
      companySlug: company.slug,
      companyName: company.name,
      title: typeof p.name === "string" ? p.name : String(p.name ?? ""),
      location: p.office ?? "",
      department: p.department ?? "",
      // The "Art" filter only distinguishes Vollzeit / Teilzeit / Praktikum, so
      // for regular roles Personio's schedule (full-time, part-time,
      // full-or-part-time) says more than permanent vs. temporary does.
      // Mapped onto the final filter value by config/employment-types.json.
      employmentType: NON_REGULAR_TYPES.has(p.employmentType)
        ? p.employmentType
        : p.schedule || p.employmentType || "",
      workMode: "",
      description: descriptionsToHtml(p.jobDescriptions),
      applyUrl: jobUrl(company.feedUrl, p.id),
      source: "personio",
    }));
}
