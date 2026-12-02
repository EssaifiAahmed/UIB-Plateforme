import axios from 'axios';

const PAYLOAD_URL = import.meta.env.VITE_PAYLOAD_URL || 'http://127.0.0.1:3000';
// Get current host (e.g., localhost:5174)
const CURRENT_HOST = typeof window !== 'undefined' ? window.location.host : '';

const PORT_SITE_SLUGS: Record<string, string> = {
  '5173': 'uib',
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
  if (CURRENT_HOST.startsWith('localhost:')) hosts.add(CURRENT_HOST.replace('localhost:', '127.0.0.1:'));
  if (CURRENT_HOST.startsWith('127.0.0.1:')) hosts.add(CURRENT_HOST.replace('127.0.0.1:', 'localhost:'));
  return Array.from(hosts);
};

const getCurrentSiteSlug = () => {
  const port = CURRENT_HOST.split(':')[1];
  return port ? PORT_SITE_SLUGS[port] : undefined;
};

const matchesCurrentTenant = (doc: any) => {
  const sites = Array.isArray(doc?.site) ? doc.site : [doc?.site].filter(Boolean);
  if (!sites.length) return false;

  return sites.some((site: any) => {
    const siteDomain = typeof site === 'object' ? site.domain : undefined;
    const siteSlug = typeof site === 'object' ? site.slug : undefined;
    return getTenantHosts().includes(siteDomain) || siteSlug === getCurrentSiteSlug();
  });
};

const withQuery = (base: string, query?: string) => {
  const cleanQuery = query?.replace(/^\?/, '').trim();
  return cleanQuery ? `${base}?${cleanQuery}` : base;
};

export const fetchTenantDocs = async (collection: string, query = '') => {
  const normalizedQuery = query.replace(/^\?/, '').trim();
  const exactQuery = [getTenantFilter(), normalizedQuery].filter(Boolean).join('&');
  const exactResponse = await api.get(withQuery(`/${collection}`, exactQuery));

  if (exactResponse.data.docs?.length) return exactResponse.data.docs;

  const fallbackQuery = ['depth=1', 'limit=100', normalizedQuery].filter(Boolean).join('&');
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

export const fetchFormations = async () => {
  return fetchTenantDocs('formations', 'depth=1');
};

export const fetchFormationById = async (id: string) => {
  const docs = await fetchTenantDocs('formations', `where[code][equals]=${encodeURIComponent(id)}&depth=1`);
  return docs[0];
};

export const fetchNotices = async () => {
  return fetchTenantDocs('notices', 'depth=1&sort=-date');
};

export const fetchNoticeById = async (id: string) => {
  const { data } = await api.get(`/notices/${id}?depth=1`);
  return data;
};

export const fetchSiteConfig = async () => {
  const docs = await fetchTenantDocs('site-configs', 'depth=1&limit=1');
  return docs[0];
};

export const fetchNews = async () => {
  return fetchTenantDocs('news', 'depth=1&sort=-date');
};

export const fetchNewsBySlug = async (slug: string) => {
  const docs = await fetchTenantDocs('news', `where[slug][equals]=${encodeURIComponent(slug)}&depth=1`);
  return docs[0];
};

export const fetchPartners = async () => {
  return fetchTenantDocs('partners', 'depth=1');
};
