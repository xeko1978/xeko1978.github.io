import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';

export const prerender = true;

interface UrlEntry {
  loc: string;
  priority: string;
  changefreq: string;
}

export const GET: APIRoute = async ({ site }) => {
  const base = (site?.href ?? 'https://zizolab.com/').replace(/\/$/, '');
  const now = new Date().toISOString().slice(0, 10);

  const entries: UrlEntry[] = [
    { loc: `${base}/nls/`, priority: '1.0', changefreq: 'weekly' },
    { loc: `${base}/products/vi/`, priority: '0.9', changefreq: 'weekly' },
    { loc: `${base}/products/en/`, priority: '0.8', changefreq: 'weekly' },
    { loc: `${base}/docs/vi/`, priority: '0.7', changefreq: 'monthly' },
    { loc: `${base}/docs/en/`, priority: '0.6', changefreq: 'monthly' },
    { loc: `${base}/support/vi/`, priority: '0.6', changefreq: 'monthly' },
    { loc: `${base}/support/en/`, priority: '0.5', changefreq: 'monthly' },
    { loc: `${base}/privacy/vi/`, priority: '0.5', changefreq: 'monthly' },
    { loc: `${base}/privacy/en/`, priority: '0.5', changefreq: 'monthly' },
  ];

  const [products, docs, privacy] = await Promise.all([
    getCollection('products'),
    getCollection('docs'),
    getCollection('privacy'),
  ]);

  const hiddenSlugs = new Set<string>();
  for (const p of products) {
    if (p.data.hidden) {
      const slug = p.id.split('/').pop() ?? '';
      hiddenSlugs.add(slug);
    }
  }

  for (const p of products) {
    if (p.data.hidden) continue;
    const [lang, slug] = p.id.split('/');
    entries.push({
      loc: `${base}/products/${lang}/${slug}/`,
      priority: slug === 'nls' ? '0.95' : '0.7',
      changefreq: slug === 'nls' ? 'weekly' : 'monthly',
    });
  }

  for (const d of docs) {
    const [lang, slug] = d.id.split('/');
    if (hiddenSlugs.has(slug)) continue;
    entries.push({
      loc: `${base}/docs/${lang}/${slug}/`,
      priority: slug === 'nls' ? '0.85' : '0.6',
      changefreq: 'monthly',
    });
  }

  for (const pr of privacy) {
    const [lang, slug] = pr.id.split('/');
    if (hiddenSlugs.has(slug)) continue;
    entries.push({
      loc: `${base}/privacy/${lang}/${slug}/`,
      priority: '0.5',
      changefreq: 'yearly',
    });
  }

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...entries.map(
      (e) =>
        `  <url>\n    <loc>${e.loc}</loc>\n    <lastmod>${now}</lastmod>\n    <changefreq>${e.changefreq}</changefreq>\n    <priority>${e.priority}</priority>\n  </url>`
    ),
    '</urlset>',
  ].join('\n');

  return new Response(xml, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
};
