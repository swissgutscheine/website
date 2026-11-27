import express from 'express';
import { getShops, getShop, searchShops } from './src/catalog.js';
import { renderLayout, renderHome, renderAllShops, renderShop, renderSearch, render404 } from './src/render.js';

const app = express();
const port = Number(process.env.PORT || 3000);
const siteUrl = (process.env.SITE_URL || 'https://swissgutscheine.ch').replace(/\/$/, '');

app.disable('x-powered-by');
app.use(express.static('public', { maxAge: '1h' }));

app.get('/robots.txt', (_req, res) => {
  res.type('text/plain').send(`User-agent: *\nAllow: /\nDisallow: /api/\nSitemap: ${siteUrl}/sitemap.xml\n`);
});

app.get('/sitemap.xml', async (_req, res, next) => {
  try {
    const shops = await getShops();
    const urls = ['', '/alle-shops', ...shops.map((shop) => `/shop/${shop.slug}`)];
    const body = urls.map((path) => `<url><loc>${siteUrl}${path || '/'}</loc></url>`).join('');
    res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${body}</urlset>`);
  } catch (error) { next(error); }
});

app.get('/', async (_req, res, next) => {
  try { res.send(renderLayout('Gutscheine und Rabattcodes Schweiz', renderHome(await getShops()), '/')); } catch (error) { next(error); }
});

app.get('/alle-shops', async (_req, res, next) => {
  try { res.send(renderLayout('Alle Shops', renderAllShops(await getShops()), '/alle-shops')); } catch (error) { next(error); }
});

app.get('/shop/:slug', async (req, res, next) => {
  try {
    const shop = await getShop(req.params.slug);
    if (!shop) return res.status(404).send(renderLayout('Shop nicht gefunden', render404(), req.path));
    res.send(renderLayout(`${shop.name} Gutscheine`, renderShop(shop), req.path));
  } catch (error) { next(error); }
});

app.get('/suche', async (req, res, next) => {
  try {
    const query = String(req.query.q || '').trim();
    res.send(renderLayout(query ? `Suche: ${query}` : 'Gutscheine suchen', renderSearch(query, await searchShops(query)), req.path));
  } catch (error) { next(error); }
});

app.use((_req, res) => res.status(404).send(renderLayout('Seite nicht gefunden', render404(), '/404')));
app.use((error, _req, res, _next) => { console.error(error); res.status(500).send('Interner Serverfehler'); });

app.listen(port, () => console.log(`SwissGutscheine SSR listening on port ${port}`));
