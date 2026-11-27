import express from 'express';
import { getData, getShop, getCategory, getTopDeals, searchShops } from './src/catalog.js';
import { renderLayout, renderHome, renderAllShops, renderCategories, renderCategory, renderShop, renderSearch, renderStatic, renderCouponPage, render404 } from './src/render.js';

const app = express();
const port = Number(process.env.PORT || 3000);
const siteUrl = (process.env.SITE_URL || 'https://swissgutscheine.ch').replace(/\/$/, '');
const indexable = process.env.ALLOW_INDEXING === 'true';

app.disable('x-powered-by');
app.set('trust proxy', true);
app.use((_req, res, next) => {
  res.set({ 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin', 'X-Frame-Options': 'SAMEORIGIN' });
  if (!indexable) res.set('X-Robots-Tag', 'noindex, nofollow');
  next();
});
app.use(express.static('public', { maxAge: '1h' }));

const page = (res, view, status = 200) => res.status(status).set('Cache-Control', 'public, max-age=300').send(renderLayout(view));
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res)).catch(next);

app.get('/robots.txt', (_req, res) => {
  res.type('text/plain').send(indexable
    ? `User-agent: *\nAllow: /\nDisallow: /suche\nSitemap: ${siteUrl}/sitemap.xml\n`
    : 'User-agent: *\nDisallow: /\n');
});

app.get('/sitemap.xml', wrap(async (_req, res) => {
  const { shops, categories } = await getData();
  const today = new Date().toISOString().slice(0, 10);
  const urls = [
    ['/', today], ['/alle-shops', today], ['/kategorien', today], ['/top-deals', today], ['/neue-gutscheine', today],
    ...categories.map((c) => [`/kategorie/${c.slug}`, today]),
    ...shops.map((s) => [`/shop/${s.slug}`, (s.updated_at || today).slice(0, 10)])
  ];
  const body = urls.map(([path, mod]) => `<url><loc>${siteUrl}${path}</loc><lastmod>${mod}</lastmod></url>`).join('');
  res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${body}</urlset>`);
}));

app.get('/healthz', wrap(async (_req, res) => {
  const { shops, coupons, loadedAt } = await getData();
  res.json({ ok: true, shops: shops.length, coupons: coupons.length, loadedAt, source: process.env.SUPABASE_URL ? 'supabase' : 'fallback' });
}));

app.get('/', wrap(async (_req, res) => {
  const { shops, categories } = await getData();
  page(res, renderHome({ shops, categories, topDeals: await getTopDeals(12) }));
}));
app.get('/alle-shops', wrap(async (_req, res) => page(res, renderAllShops((await getData()).shops))));
app.get('/kategorien', wrap(async (_req, res) => page(res, renderCategories((await getData()).categories))));
app.get('/kategorie/:slug', wrap(async (req, res) => {
  const cat = await getCategory(req.params.slug);
  return cat ? page(res, renderCategory(cat)) : page(res, render404(), 404);
}));
app.get('/shop/:slug', wrap(async (req, res) => {
  const shop = await getShop(req.params.slug);
  return shop ? page(res, renderShop(shop, (await getData()).categories)) : page(res, render404(), 404);
}));
app.get('/top-deals', wrap(async (_req, res) => page(res, renderCouponPage('top', await getTopDeals(48)))));
app.get('/neue-gutscheine', wrap(async (_req, res) => {
  const { coupons } = await getData();
  const latest = [...coupons].sort((a, b) => String(b.created_at || '').localeCompare(String(a.created_at || ''))).slice(0, 48);
  page(res, renderCouponPage('neu', latest));
}));
app.get('/suche', wrap(async (req, res) => {
  const query = String(req.query.q || '').trim().slice(0, 80);
  page(res, renderSearch(query, await searchShops(query)));
}));
app.get(['/impressum', '/datenschutz'], (req, res) => page(res, renderStatic(req.path.slice(1))));

app.use((_req, res) => page(res, render404(), 404));
app.use((error, _req, res, _next) => { console.error(error); res.status(500).send('Interner Serverfehler'); });

app.listen(port, () => {
  console.log(`SwissGutscheine SSR listening on port ${port}`);
  getData().catch(() => {});
});
