import axios from 'axios';
import { erpApi } from './erpApi';

const PRODUCTION_PAYLOAD_URL = 'https://cms-erp-uib-prod-g6d5g3d7eucnfkfy.spaincentral-01.azurewebsites.net';

const normalizeTenantHost = (value: string) => {
  const trimmed = value.trim();
  if (!trimmed) return '';

  try {
    const host = trimmed.includes('://') ? new URL(trimmed).host : new URL(`https://${trimmed}`).host;
    return host.replace(/^www\./, '').toLowerCase();
  } catch {
    return trimmed.replace(/^https?:\/\//, '').replace(/\/.*$/, '').replace(/^www\./, '').toLowerCase();
  }
};

const getDefaultPayloadUrl = () => {
  const host = typeof window !== 'undefined' ? window.location.hostname : '';
  return host === 'localhost' || host === '127.0.0.1' ? 'http://127.0.0.1:3000' : PRODUCTION_PAYLOAD_URL;
};

const PAYLOAD_URL = (import.meta.env.VITE_PAYLOAD_URL || getDefaultPayloadUrl()).replace(/\/$/, '');
// This value would change for each school app (e.g., 'suptech-sante', 'suptech-info')
// Get current host (e.g., localhost:5173)
const CURRENT_HOST = typeof window !== 'undefined' ? normalizeTenantHost(window.location.host) : '';

const PORT_SITE_SLUGS: Record<string, string> = {
  '5173': 'uib-website',
  '5174': 'suptech-sante',
  '5175': 'suptech-info',
  '5176': 'suptech-environnement',
};

export const api = axios.create({
  baseURL: `${PAYLOAD_URL}/api`,
  timeout: 5000,
});

// Helper to add site filter by domain instead of slug
export const getTenantFilter = () => `where[site.domain][contains]=${encodeURIComponent(CURRENT_HOST)}`;

const getTenantHosts = () => {
  if (!CURRENT_HOST) return [];

  const hosts = new Set([CURRENT_HOST]);
  if (CURRENT_HOST.startsWith('localhost:')) {
    hosts.add(CURRENT_HOST.replace('localhost:', '127.0.0.1:'));
  }
  if (CURRENT_HOST.startsWith('127.0.0.1:')) {
    hosts.add(CURRENT_HOST.replace('127.0.0.1:', 'localhost:'));
  }

  return Array.from(hosts);
};

const getCurrentSiteSlug = () => {
  const port = CURRENT_HOST.split(':')[1];
  if (port) return PORT_SITE_SLUGS[port];
  if (CURRENT_HOST === 'uib.ma') return 'uib-website';
  return undefined;
};

const matchesCurrentTenant = (doc: any) => {
  const rawSites = Array.isArray(doc?.site) ? doc.site : [doc?.site].filter(Boolean);
  const sites = rawSites.flatMap((site: any) => [site, site?.parentSite].filter(Boolean));
  if (!sites.length) return false;

  return sites.some((site: any) => {
    const siteDomain = typeof site === 'object' ? site.domain : undefined;
    const siteSlug = typeof site === 'object' ? site.slug : undefined;
    return getTenantHosts().includes(normalizeTenantHost(siteDomain || '')) || siteSlug === getCurrentSiteSlug();
  });
};

const withQuery = (base: string, query?: string) => {
  const cleanQuery = query?.replace(/^\?/, '').trim();
  return cleanQuery ? `${base}?${cleanQuery}` : base;
};

const hasQueryParam = (query: string, name: string) => {
  return new URLSearchParams(query).has(name);
};

export const fetchTenantDocs = async (collection: string, query = '') => {
  const normalizedQuery = query.replace(/^\?/, '').trim();
  const exactQuery = [getTenantFilter(), normalizedQuery].filter(Boolean).join('&');

  try {
    const exactResponse = await api.get(withQuery(`/${collection}`, exactQuery));

    if (exactResponse.data.docs?.length) {
      return exactResponse.data.docs;
    }
  } catch (error) {
    console.warn(`Unable to fetch tenant-filtered ${collection}. Falling back to client-side tenant matching.`, error);
  }

  const fallbackQuery = [
    hasQueryParam(normalizedQuery, 'depth') ? '' : 'depth=1',
    hasQueryParam(normalizedQuery, 'limit') ? '' : 'limit=100',
    normalizedQuery,
  ].filter(Boolean).join('&');
  const fallbackResponse = await api.get(withQuery(`/${collection}`, fallbackQuery));
  return (fallbackResponse.data.docs || []).filter(matchesCurrentTenant);
};

export const getImageUrl = (image: any) => {
  if (!image) return '';
  if (typeof image === 'string') return image;
  if (image.url) {
    if (image.url.startsWith('http')) return image.url;
    return `${PAYLOAD_URL}${image.url}`;
  }
  return '';
};

export const fetchNotices = async () => {
  return fetchTenantDocs('notices', 'depth=1&sort=-date');
};

export const fetchSchools = async () => {
  const { data } = await api.get(`/schools`); // Ecoles can be universal
  return data.docs;
};

export const fetchNoticeById = async (id: string) => {
  const { data } = await api.get(`/notices/${id}?depth=1`);
  return data;
};

export const fetchNews = async () => {
  return fetchTenantDocs('news', 'depth=1&sort=-date');
};

export const fetchPartners = async () => {
  return fetchTenantDocs('partners', 'depth=1');
};

export const fetchGallery = async () => {
  return fetchTenantDocs('gallery', 'depth=2&sort=-updatedAt&limit=100');
};

const getDocs = (payload: any) => {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.docs)) return payload.docs;
  return [];
};

const hasItems = (value: any) => Array.isArray(value) && value.length > 0;

const fetchFormationOverrides = async () => {
  try {
    return await fetchTenantDocs('formations', 'depth=1&limit=200');
  } catch (error) {
    console.warn('Unable to fetch Payload formation overrides. Using ERP formations only.', error);
    return [];
  }
};

const mergeFormationWithCms = (erpFormation: any, cmsFormation?: any) => {
  if (!cmsFormation) return erpFormation;

  return {
    ...erpFormation,
    cmsId: cmsFormation.id,
    modalite: cmsFormation.modalite || erpFormation.modalite,
    description: cmsFormation.description || erpFormation.description,
    objectifs: cmsFormation.objectifs || erpFormation.objectifs,
    prerequis: hasItems(cmsFormation.prerequis) ? cmsFormation.prerequis : erpFormation.prerequis,
    debouches: hasItems(cmsFormation.debouches) ? cmsFormation.debouches : erpFormation.debouches,
    frais: cmsFormation.frais || erpFormation.frais,
    // The ERP keeps the official cursus/modules. Payload can fill it only if the ERP has no plan yet.
    programme: hasItems(erpFormation.programme) ? erpFormation.programme : cmsFormation.programme,
  };
};

const mergeErpAndCmsFormations = (erpFormations: any[], cmsFormations: any[]) => {
  const cmsByCode = new Map(
    cmsFormations
      .filter((formation: any) => formation?.code)
      .map((formation: any) => [String(formation.code).toLowerCase(), formation]),
  );

  return erpFormations.map((formation) =>
    mergeFormationWithCms(formation, cmsByCode.get(String(formation.code).toLowerCase())),
  );
};

export const fetchFormations = async () => {
  const [{ data: erpResponse }, cmsFormations] = await Promise.all([
    erpApi.get('/public/formations'),
    fetchFormationOverrides(),
  ]);

  return mergeErpAndCmsFormations(getDocs(erpResponse), cmsFormations);
};

export const fetchFormationByCode = async (code: string) => {
  try {
    const [{ data: erpFormation }, cmsDocs] = await Promise.all([
      erpApi.get(`/public/formations/${encodeURIComponent(code)}`),
      fetchTenantDocs('formations', `where[code][equals]=${encodeURIComponent(code)}&depth=1`).catch(() => []),
    ]);

    return mergeFormationWithCms(erpFormation, cmsDocs[0]);
  } catch (error) {
    const docs = await fetchTenantDocs('formations', `where[code][equals]=${encodeURIComponent(code)}&depth=1`);
    return docs[0];
  }
};

export const fetchSiteConfig = async () => {
  const docs = await fetchTenantDocs('site-configs', 'depth=1&limit=1');
  return docs[0];
};

export const richTextToPlainTextBlocks = (richTextNode: any): string[] | null => {
  if (!richTextNode) return null;
  if (typeof richTextNode === 'string') {
    const stripped = richTextNode.replace(/<[^>]+>/g, '').trim();
    return stripped ? [stripped] : null;
  }

  const lines: string[] = [];
  const extractText = (node: any): string => {
    if (!node) return '';

    let text = typeof node.text === 'string' ? node.text : '';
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
    if ((node.type === 'list' || node.type === 'ul' || node.type === 'ol') && Array.isArray(node.children)) {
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
