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
export async function fetchPersonioJobs(company) {
  const res = await fetch(company.feedUrl);
  if (!res.ok) {
    throw new Error(`Personio feed for ${company.slug} returned HTTP ${res.status}`);
  }
  const xml = await res.text();
  const parsed = parser.parse(xml);
  const positions = toArray(parsed?.["workzag-jobs"]?.position);

  return positions
    .filter(
      (p) => p.recruitingCategory !== "Initiativbewerbung" && p.department !== "Initiativbewerbung"
    )
    .map((p) => ({
      externalId: `personio-${company.slug}-${p.id}`,
      companySlug: company.slug,
      companyName: company.name,
      title: typeof p.name === "string" ? p.name : String(p.name ?? ""),
      location: p.office ?? "",
      department: p.department ?? "",
      employmentType: p.employmentType ?? p.schedule ?? "",
      workMode: "",
      description: descriptionsToHtml(p.jobDescriptions),
      applyUrl: jobUrl(company.feedUrl, p.id),
      source: "personio",
    }));
}
