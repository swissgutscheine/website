import express from 'express';
import { getData, getShop, getCategory, getCoupon, getTopDeals, searchCatalog } from './src/catalog.js';
import { logoWebp } from './src/logos.js';
import {
  renderLayout, renderHome, renderAllShops, renderCategory, renderShop, renderDeal, renderSearch, renderTopDeals,
  renderNewCoupons, renderMerkliste, renderFaq, renderUeberUns, renderLegal, renderBlackFriday, render404, couponCard
} from './src/render.js';

const app = express();
const port = Number(process.env.PORT || 3000);
const siteUrl = (process.env.SITE_URL || 'https://swissgutscheine.ch').replace(/\/$/, '');
const indexable = process.env.ALLOW_INDEXING === 'true';

app.disable('x-powered-by');
app.set('trust proxy', true);
app.set('strict routing', true);
app.use((_req, res, next) => {
  res.set({ 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin', 'X-Frame-Options': 'SAMEORIGIN' });
  if (!indexable) res.set('X-Robots-Tag', 'noindex, nofollow');
  next();
});
app.use(express.static('public', { maxAge: '1h', redirect: false }));

let shopCount = 0;
const page = (res, view, status = 200) => res.status(status).set('Cache-Control', status === 200 ? 'public, max-age=300' : 'no-store').send(renderLayout({ shopCount, ...view }));
app.use((_req, _res, next) => { getData().then((d) => { shopCount = d.shops.length; }).catch(() => {}).finally(next); });
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const notFound = (res) => page(res, render404(), 404);

// Alte Pfade und Pfade ohne Schrägstrich am Ende auf die kanonische Form umleiten (wie die Live-Website).
app.use((req, res, next) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') return next();
  const [path, query = ''] = req.originalUrl.split('?');
  if (path === '/kategorien' || path === '/kategorien/') return res.redirect(301, '/');
  const skip = path === '/' || path.endsWith('/') || /\.[a-z0-9]+$/i.test(path) || path.startsWith('/go/') || path.startsWith('/api/') || path === '/healthz';
  if (skip) return next();
  return res.redirect(301, `${path}/${query ? `?${query}` : ''}`);
});

app.get('/robots.txt', (_req, res) => {
  res.type('text/plain').send(indexable
    ? `User-agent: *\nAllow: /\nDisallow: /go/\nDisallow: /deal/\nDisallow: /suche/\nDisallow: /merkliste/\nSitemap: ${siteUrl}/sitemap.xml\n`
    : 'User-agent: *\nDisallow: /\n');
});

// llms.txt: kompakte Übersicht für KI-Crawler (https://llmstxt.org).
app.get('/llms.txt', wrap(async (_req, res) => {
  const { shops, coupons, categories } = await getData();
  const top = [...shops].filter((s) => s.coupons.length).sort((a, b) => b.coupons.length - a.coupons.length).slice(0, 30);
  const lines = [
    '# SwissGutscheine',
    '',
    `> Kostenloses Gutscheinportal für die Schweiz: aktuelle Rabattcodes und Aktionen von ${shops.length} Onlineshops mit Lieferung in die Schweiz, ${coupons.length} aktive Angebote. Die Angebote werden mehrmals täglich aus den Partnernetzwerken Awin und Adtraction abgeglichen, stichprobenartig geprüft und die Top-Deals von Hand ausgewählt. Ohne Anmeldung nutzbar. Sprache: Deutsch (Schweiz), Preise in CHF.`,
    '',
    'SwissGutscheine finanziert sich über Provisionen der Partnershops (Affiliate-Links). Ob ein Code im Einzelfall greift, zeigt erst der Warenkorb des Shops.',
    '',
    '## Wichtige Seiten',
    '',
    `- [Top-Deals](${siteUrl}/top-deals/): handverlesene beste Angebote`,
    `- [Neue Gutscheine](${siteUrl}/neue-gutscheine/): die neuesten Codes und Aktionen`,
    `- [Alle Shops A–Z](${siteUrl}/alle-shops/): alle Onlineshops mit Gutscheinen`,
    `- [Black Friday Schweiz](${siteUrl}/black-friday/): Termine und Angebote zu Black Friday und Cyber Monday`,
    `- [FAQ](${siteUrl}/faq/): Fragen zum Einlösen und Kombinieren von Gutscheinen`,
    `- [Über uns](${siteUrl}/ueber-uns/): wie die Angebote entstehen und womit wir Geld verdienen`,
    '',
    '## Kategorien',
    '',
    ...categories.map((c) => `- [${c.name}](${siteUrl}/kategorie/${c.slug}/)${c.intro_kurz ? `: ${c.intro_kurz.replace(/\s+/g, ' ').trim()}` : ''}`),
    '',
    '## Shops mit den meisten Angeboten',
    '',
    ...top.map((s) => `- [${s.name} Gutscheine](${siteUrl}/shop/${s.slug}/): ${s.coupons.length} aktive Angebote`),
    '',
    '## Optional',
    '',
    `- [Impressum](${siteUrl}/impressum/)`,
    `- [Datenschutz](${siteUrl}/datenschutz/)`,
    ''
  ];
  res.type('text/plain; charset=utf-8').set('Cache-Control', 'public, max-age=3600').send(lines.join('\n'));
}));

app.get('/sitemap.xml', wrap(async (_req, res) => {
  const { shops, categories } = await getData();
  const today = new Date().toISOString().slice(0, 10);
  const day = (value) => (value ? String(value).slice(0, 10) : today);
  const urls = [
    ['/', today], ['/top-deals/', today], ['/neue-gutscheine/', today], ['/alle-shops/', today], ['/black-friday/', today],
    ['/faq/', today], ['/ueber-uns/', today], ['/impressum/', today], ['/datenschutz/', today],
    ...categories.map((c) => [`/kategorie/${c.slug}/`, today]),
    // Deal-Seiten sollen nicht ranken (robots.txt), leere Shop-Seiten stehen auf noindex.
    ...shops.filter((s) => s.coupons.length).map((s) => [`/shop/${s.slug}/`, day(s.updated_at)])
  ];
  const body = urls.map(([path, mod]) => `<url><loc>${siteUrl}${path}</loc><lastmod>${mod}</lastmod></url>`).join('');
  res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${body}</urlset>`);
}));

app.get('/healthz', wrap(async (_req, res) => {
  const { shops, coupons, loadedAt } = await getData();
  res.json({ ok: true, shops: shops.length, coupons: coupons.length, loadedAt, source: process.env.FIXTURE_FILE ? 'fixture' : process.env.SUPABASE_URL ? 'supabase' : 'fallback' });
}));

// Weiterleitung zum Shop: Klick zählen (wie live in coupon_clicks), dann zum Affiliate-Link.
app.get('/go/:id', wrap(async (req, res) => {
  const { coupons } = await getData();
  const coupon = coupons.find((c) => String(c.id) === req.params.id);
  if (!coupon) return notFound(res);
  const shop = (await getData()).shops.find((s) => s.id === coupon.shop_id);
  const target = coupon.affiliate_link || shop?.tracking_url || shop?.url;
  if (!target || !/^https?:\/\//i.test(target)) return notFound(res);
  const base = (process.env.SUPABASE_URL || '').replace(/\/$/, '');
  const key = process.env.SUPABASE_ANON_KEY;
  if (base && key && !process.env.FIXTURE_FILE) {
    fetch(`${base}/rest/v1/coupon_clicks`, {
      method: 'POST',
      headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
      body: JSON.stringify({ coupon_id: coupon.id }),
      signal: AbortSignal.timeout(4000)
    }).catch(() => {});
  }
  res.set({ 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' }).redirect(302, target);
}));

// A1: Shop-Logo als WebP (aus dem PNG in Supabase Storage umgewandelt, im Speicher zwischengespeichert).
app.get('/logo/:file', wrap(async (req, res) => {
  const m = /^([a-z0-9-]+)\.webp$/i.exec(req.params.file);
  if (!m) return notFound(res);
  const shop = (await getData()).shops.find((s) => s.slug === m[1]);
  if (!shop?.logo || !/^https?:\/\//i.test(shop.logo)) return notFound(res);
  const img = await logoWebp(shop.logo);
  if (!img) return res.set('Cache-Control', 'public, max-age=3600').redirect(302, shop.logo);
  res.set({ 'Content-Type': 'image/webp', 'Cache-Control': 'public, max-age=604800' }).send(img);
}));

// Merkliste: Karten zu gespeicherten Gutschein-IDs.
app.get('/api/coupons', wrap(async (req, res) => {
  const ids = new Set(String(req.query.ids || '').split(',').map((s) => s.trim()).filter(Boolean).slice(0, 100));
  const { coupons } = await getData();
  const found = coupons.filter((c) => ids.has(String(c.id)));
  res.set('Cache-Control', 'no-store').json({ ids: found.map((c) => c.id), html: found.map((c) => couponCard(c)).join('') });
}));

app.get('/', wrap(async (_req, res) => {
  const { shops, categories, coupons } = await getData();
  const topDeals = await getTopDeals(12);
  const shown = new Set(topDeals.map((c) => c.id));
  const latest = [...coupons].filter((c) => !shown.has(c.id)).sort((a, b) => String(b.created_at || '').localeCompare(String(a.created_at || ''))).slice(0, 8);
  page(res, renderHome({ shops, categories, topDeals, latest, couponCount: coupons.length }));
}));
app.get('/top-deals/', wrap(async (_req, res) => page(res, renderTopDeals(await getTopDeals(48)))));
app.get('/neue-gutscheine/', wrap(async (_req, res) => {
  const { coupons } = await getData();
  const latest = [...coupons].sort((a, b) => String(b.created_at || '').localeCompare(String(a.created_at || ''))).slice(0, 48);
  page(res, renderNewCoupons(latest));
}));
app.get('/alle-shops/', wrap(async (_req, res) => page(res, renderAllShops((await getData()).shops))));
app.get('/kategorie/:slug/', wrap(async (req, res) => {
  const cat = await getCategory(req.params.slug);
  return cat ? page(res, renderCategory(cat, (await getData()).categories)) : notFound(res);
}));
app.get('/shop/:slug/', wrap(async (req, res) => {
  const shop = await getShop(req.params.slug);
  return shop ? page(res, renderShop(shop, await getData())) : notFound(res);
}));
app.get('/deal/:slug/', wrap(async (req, res) => {
  const coupon = await getCoupon(req.params.slug);
  return coupon ? page(res, renderDeal(coupon, await getData())) : notFound(res);
}));
app.get('/suche/', wrap(async (req, res) => {
  const query = String(req.query.q || '').trim().slice(0, 80);
  const { shops, coupons, fuzzy } = await searchCatalog(query);
  page(res, renderSearch(query, shops, coupons, fuzzy));
}));
app.get('/merkliste/', (_req, res) => page(res, renderMerkliste()));
app.get('/faq/', (_req, res) => page(res, renderFaq()));
app.get('/ueber-uns/', wrap(async (_req, res) => {
  const { shops, coupons } = await getData();
  page(res, renderUeberUns({ shops: shops.length, coupons: coupons.length, codes: coupons.filter((c) => c.typ === 'code' && c.code).length }));
}));
app.get('/impressum/', (_req, res) => page(res, renderLegal('impressum')));
app.get('/datenschutz/', (_req, res) => page(res, renderLegal('datenschutz')));
app.get('/black-friday/', wrap(async (_req, res) => page(res, renderBlackFriday(await getData()))));

app.use((_req, res) => notFound(res));
app.use((error, _req, res, _next) => { console.error(error); res.status(500).send('Interner Serverfehler'); });

app.listen(port, () => {
  console.log(`SwissGutscheine SSR listening on port ${port}`);
  getData().catch(() => {});
});
