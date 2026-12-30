import type { APIRoute } from 'astro';
import { readPublishedStore } from '../lib/store';

function escapeXml(value: string): string {
  return value.replace(/[<>&'"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' })[c] || c);
}

export const GET: APIRoute = async ({ url }) => {
  const base = (process.env.SITE_URL || url.origin).replace(/\/+$/, '');
  let store;
  try { store = readPublishedStore(); } catch { return new Response('Not ready', { status: 503 }); }
  const paths = ['/', '/work/', '/account/', '/experience/', '/experience/product/', '/wordbook/', '/about/', '/resume/'];
  for (const direction of store.directions.filter((d) => d.available)) paths.push(`/${direction.id}/`);
  for (const project of [...store.projects].sort((a, b) => a.workOrder - b.workOrder)) paths.push(`/work/${project.slug}/`);
  const lastmod = store.publishedAt ? `<lastmod>${escapeXml(store.publishedAt)}</lastmod>` : '';
  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...paths.map((p) => `<url><loc>${escapeXml(base + p)}</loc>${lastmod}</url>`),
    '</urlset>',
  ].join('\n');
  return new Response(xml, { headers: { 'content-type': 'application/xml; charset=utf-8' } });
};
