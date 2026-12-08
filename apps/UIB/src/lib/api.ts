import axios from "axios";
import type { CampusDocument, Formation, FormationSummary, School } from "./payloadTypes";

const PRODUCTION_PAYLOAD_URL =
  "https://cms-erp-uib-prod-g6d5g3d7eucnfkfy.spaincentral-01.azurewebsites.net";

const normalizeTenantHost = (value: string) => {
  const trimmed = value.trim();
  if (!trimmed) return "";

  try {
    const host = trimmed.includes("://")
      ? new URL(trimmed).host
      : new URL(`https://${trimmed}`).host;
    return host.replace(/^www\./, "").toLowerCase();
  } catch {
    return trimmed
      .replace(/^https?:\/\//, "")
      .replace(/\/.*$/, "")
      .replace(/^www\./, "")
      .toLowerCase();
  }
};

const getDefaultPayloadUrl = () => {
  const host = typeof window !== "undefined" ? window.location.hostname : "";
  return host === "localhost" || host === "127.0.0.1"
    ? "http://127.0.0.1:3000"
    : PRODUCTION_PAYLOAD_URL;
};

const PAYLOAD_URL = (
  import.meta.env.VITE_PAYLOAD_URL || getDefaultPayloadUrl()
).replace(/\/$/, "");
// This value would change for each school app (e.g., 'suptech-sante', 'suptech-info')
// Get current host (e.g., localhost:5173)
const CURRENT_HOST =
  typeof window !== "undefined"
    ? normalizeTenantHost(window.location.host)
    : "";

const PORT_SITE_SLUGS: Record<string, string> = {
  "5173": "uib-website",
  "5174": "suptech-sante",
  "5175": "suptech-info",
  "5176": "suptech-environnement",
};

export const api = axios.create({
  baseURL: `${PAYLOAD_URL}/api`,
  timeout: 5000,
});

// Helper to add site filter by domain instead of slug
export const getTenantFilter = () =>
  `where[site.domain][contains]=${encodeURIComponent(CURRENT_HOST)}`;

const getTenantHosts = () => {
  if (!CURRENT_HOST) return [];

  const hosts = new Set([CURRENT_HOST]);
  if (CURRENT_HOST.startsWith("localhost:")) {
    hosts.add(CURRENT_HOST.replace("localhost:", "127.0.0.1:"));
  }
  if (CURRENT_HOST.startsWith("127.0.0.1:")) {
    hosts.add(CURRENT_HOST.replace("127.0.0.1:", "localhost:"));
  }

  return Array.from(hosts);
};

const getCurrentSiteSlug = () => {
  const port = CURRENT_HOST.split(":")[1];
  if (port) return PORT_SITE_SLUGS[port];
  if (CURRENT_HOST === "uib.ma") return "uib-website";
  return undefined;
};

const matchesCurrentTenant = (doc: any) => {
  const rawSites = Array.isArray(doc?.site)
    ? doc.site
    : [doc?.site].filter(Boolean);
  const sites = rawSites.flatMap((site: any) =>
    [site, site?.parentSite].filter(Boolean),
  );
  if (!sites.length) return false;

  return sites.some((site: any) => {
    const siteDomain = typeof site === "object" ? site.domain : undefined;
    const siteSlug = typeof site === "object" ? site.slug : undefined;
    return (
      getTenantHosts().includes(normalizeTenantHost(siteDomain || "")) ||
      siteSlug === getCurrentSiteSlug()
    );
  });
};

const withQuery = (base: string, query?: string) => {
  const cleanQuery = query?.replace(/^\?/, "").trim();
  return cleanQuery ? `${base}?${cleanQuery}` : base;
};

const hasQueryParam = (query: string, name: string) => {
  return new URLSearchParams(query).has(name);
};

export const fetchTenantDocs = async (collection: string, query = "") => {
  const normalizedQuery = query.replace(/^\?/, "").trim();
  const exactQuery = [getTenantFilter(), normalizedQuery]
    .filter(Boolean)
    .join("&");

  try {
    const exactResponse = await api.get(
      withQuery(`/${collection}`, exactQuery),
    );

    if (exactResponse.data.docs?.length) {
      return exactResponse.data.docs;
    }
  } catch (error) {
    console.warn(
      `Unable to fetch tenant-filtered ${collection}. Falling back to client-side tenant matching.`,
      error,
    );
  }

  const fallbackQuery = [
    hasQueryParam(normalizedQuery, "depth") ? "" : "depth=1",
    hasQueryParam(normalizedQuery, "limit") ? "" : "limit=100",
    normalizedQuery,
  ]
    .filter(Boolean)
    .join("&");
  const fallbackResponse = await api.get(
    withQuery(`/${collection}`, fallbackQuery),
  );
  return (fallbackResponse.data.docs || []).filter(matchesCurrentTenant);
};

export const getImageUrl = (image: any) => {
  if (!image) return "";
  if (typeof image === "string") return image;
  if (image.url) {
    if (image.url.startsWith("http")) return image.url;
    return `${PAYLOAD_URL}${image.url}`;
  }
  return "";
};

export const fetchNotices = async () => {
  return fetchTenantDocs("notices", "depth=1&sort=-date");
};

type PayloadPage<T> = {
  docs: T[];
  hasNextPage: boolean;
};

const fetchAllDocs = async <T>(
  collection: string,
  params: Record<string, string | number>,
) => {
  const docs: T[] = [];
  let page = 1;
  let hasNextPage: boolean;

  do {
    const { data } = await api.get<PayloadPage<T>>(`/${collection}`, {
      params: { limit: 100, page, ...params },
    });
    docs.push(...data.docs);
    hasNextPage = data.hasNextPage;
    page += 1;
  } while (hasNextPage);

  return docs;
};

export const fetchSchools = () => fetchAllDocs<School>("schools", { sort: "nom", depth: 0 });

export const fetchCampuses = () => fetchAllDocs<CampusDocument>("campuses", { sort: "id", depth: 1 });

export const fetchNoticeById = async (id: string) => {
  const { data } = await api.get(`/notices/${id}?depth=1`);
  return data;
};

export const fetchNews = async () => {
  return fetchTenantDocs("news", "depth=1&sort=-date");
};

export const fetchPartners = async () => {
  return fetchTenantDocs("partners", "depth=1");
};

export const fetchGallery = async () => {
  return fetchTenantDocs("gallery", "depth=2&sort=-updatedAt&limit=100");
};

export const fetchFormations = () =>
  fetchAllDocs<FormationSummary>("formations", {
    depth: 1,
    sort: "id",
    "select[code]": "true",
    "select[nom]": "true",
    "select[type]": "true",
    "select[modalite]": "true",
    "select[duree]": "true",
    "select[school]": "true",
  });

export const fetchFormationByCode = async (code: string) => {
  const { data } = await api.get<PayloadPage<Formation>>("/formations", {
    params: { "where[code][equals]": code, depth: 1, limit: 1 },
  });
  return data.docs[0] ?? null;
};

export const fetchSiteConfig = async () => {
  const docs = await fetchTenantDocs("site-configs", "depth=1&limit=1");
  return docs[0];
};

export const richTextToPlainTextBlocks = (
  richTextNode: any,
): string[] | null => {
  if (!richTextNode) return null;
  if (typeof richTextNode === "string") {
    const stripped = richTextNode.replace(/<[^>]+>/g, "").trim();
    return stripped ? [stripped] : null;
  }

  const lines: string[] = [];
  const extractText = (node: any): string => {
    if (!node) return "";

    let text = typeof node.text === "string" ? node.text : "";
    if (Array.isArray(node.children)) {
      node.children.forEach((child: any) => {
        text += extractText(child);
      });
    }
    return text;
  };

  const nodes = Array.isArray(richTextNode?.root?.children)
    ? richTextNode.root.children
    : Array.isArray(richTextNode)
      ? richTextNode
      : [];

  if (!nodes.length) {
    const rawText = extractText(richTextNode).trim();
    return rawText ? [rawText] : null;
  }

  nodes.forEach((node: any) => {
    if (
      (node.type === "list" || node.type === "ul" || node.type === "ol") &&
      Array.isArray(node.children)
    ) {
      node.children.forEach((item: any) => {
        const text = extractText(item).trim();
        if (text) lines.push(`- ${text}`);
      });
      return;
    }

    const text = extractText(node).trim();
    if (text) lines.push(text);
  });

  return lines.length ? lines : null;
};
