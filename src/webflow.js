const API_BASE = "https://api.webflow.com/v2";

function slugify(value) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 256);
}

export class WebflowClient {
  constructor({ apiToken, collectionId }) {
    if (!apiToken) throw new Error("Missing WEBFLOW_API_TOKEN");
    if (!collectionId) throw new Error("Missing WEBFLOW_JOBS_COLLECTION_ID");
    this.apiToken = apiToken;
    this.collectionId = collectionId;
  }

  async #request(path, options = {}) {
    const res = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers: {
        Authorization: `Bearer ${this.apiToken}`,
        "Content-Type": "application/json",
        accept: "application/json",
        ...(options.headers ?? {}),
      },
    });
    if (!res.ok) {
      const body = await res.text().catch(() => "");
      throw new Error(`Webflow API ${options.method ?? "GET"} ${path} -> HTTP ${res.status}: ${body}`);
    }
    if (res.status === 204) return null;
    return res.json();
  }

  /** Lists every live item currently in the jobs collection. */
  async listItems() {
    const items = [];
    const limit = 100;
    let offset = 0;
    for (;;) {
      const page = await this.#request(
        `/collections/${this.collectionId}/items/live?limit=${limit}&offset=${offset}`
      );
      items.push(...(page.items ?? []));
      const total = page.pagination?.total ?? items.length;
      offset += limit;
      if (offset >= total) break;
    }
    return items;
  }

  /** Creates a new item and publishes it immediately. */
  async createItem(fieldData) {
    return this.#request(`/collections/${this.collectionId}/items/live`, {
      method: "POST",
      body: JSON.stringify({ fieldData }),
    });
  }

  /** Updates an existing live item in place. */
  async updateItem(itemId, fieldData) {
    return this.#request(`/collections/${this.collectionId}/items/${itemId}/live`, {
      method: "PATCH",
      body: JSON.stringify({ fieldData }),
    });
  }

  async deleteItem(itemId) {
    return this.#request(`/collections/${this.collectionId}/items/${itemId}`, {
      method: "DELETE",
    });
  }
}

/** Maps one normalized job object onto the Webflow CMS field slugs documented in README.md. */
export function jobToFieldData(job) {
  return {
    name: job.title,
    slug: slugify(job.externalId),
    "company-name": job.companyName,
    "company-slug": job.companySlug,
    location: job.location,
    department: job.department,
    "employment-type": job.employmentType,
    "work-mode": job.workMode,
    "apply-url": job.applyUrl,
    source: job.source,
    "external-id": job.externalId,
    description: job.description,
  };
}
