// Datenquelle: Supabase (SwissDB) über die REST-API mit dem öffentlichen Key.
// RLS liefert für anon nur aktive Shops und aktive, nicht abgelaufene Gutscheine.
// Ohne SUPABASE_URL / SUPABASE_ANON_KEY wird ein kleiner lokaler Datensatz genutzt.

import { fallback } from './fallback.js';

const CACHE_MS = Number(process.env.CACHE_SECONDS || 300) * 1000;
const PAGE = 1000;
let cache = null;
let cacheAt = 0;
let pending = null;

const normalize = (value) => String(value || '').toLocaleLowerCase('de-CH').normalize('NFD').replace(/[̀-ͯ]/g, '');

async function fetchAll(base, key, table, select, order) {
  const rows = [];
  for (let from = 0; ; from += PAGE) {
    const url = `${base}/rest/v1/${table}?select=${encodeURIComponent(select)}${order ? `&order=${order}` : ''}`;
    const response = await fetch(url, {
      headers: { apikey: key, Authorization: `Bearer ${key}`, Range: `${from}-${from + PAGE - 1}`, 'Range-Unit': 'items' },
      signal: AbortSignal.timeout(10000)
    });
    if (!response.ok) throw new Error(`Supabase ${table}: HTTP ${response.status}`);
    const page = await response.json();
    rows.push(...page);
    if (page.length < PAGE) return rows;
  }
}

async function loadRemote() {
  if (process.env.FIXTURE_FILE) {
    const { readFile } = await import('node:fs/promises');
    return JSON.parse(await readFile(process.env.FIXTURE_FILE, 'utf8'));
  }
  const base = (process.env.SUPABASE_URL || '').replace(/\/$/, '');
  const key = process.env.SUPABASE_ANON_KEY;
  if (!base || !key) return null;
  const [shops, coupons, categories] = await Promise.all([
    fetchAll(base, key, 'shops', 'id,name,slug,url,logo,beschreibung_kurz,beschreibung_lang,rating,review_count,wichtige_links,tracking_url,ratgeber_text,faq,einloese_anleitung,standard_kategorien,updated_at', 'name.asc'),
    fetchAll(base, key, 'gutscheine', 'id,titel,slug,code,beschreibung,shop_id,kategorien,startdatum,enddatum,affiliate_link,highlight,typ,erfolgsrate,rabatt_art,is_top_deal,discount_amount,created_at,updated_at', 'created_at.desc'),
    fetchAll(base, key, 'kategorien', 'id,name,slug,icon,intro_kurz,text_lang', 'name.asc')
  ]);
  return { shops, coupons, categories };
}

const asArray = (value) => (Array.isArray(value) ? value.map((x) => (x && x.value && typeof x.value === 'object' ? x.value : x)) : []);

function build({ shops, coupons, categories }) {
  const now = Date.now();
  const byId = new Map();
  const list = shops.map((shop) => {
    const entry = { ...shop, coupons: [], faq: asArray(shop.faq).filter((f) => f && f.frage), wichtige_links: asArray(shop.wichtige_links).filter((l) => l && l.url && /^https?:\/\//i.test(l.url)), standard_kategorien: shop.standard_kategorien || [] };
    byId.set(shop.id, entry);
    return entry;
  });
  const active = coupons.filter((c) => (!c.enddatum || Date.parse(c.enddatum) > now) && (!c.startdatum || Date.parse(c.startdatum) <= now));
  for (const coupon of active) {
    const shop = byId.get(coupon.shop_id);
    if (!shop) continue;
    coupon.shop = { id: shop.id, name: shop.name, slug: shop.slug, logo: shop.logo, kategorien: shop.standard_kategorien };
    if (!Array.isArray(coupon.kategorien) || !coupon.kategorien.length) coupon.kategorien = shop.standard_kategorien;
    shop.coupons.push(coupon);
  }
  const rank = (c) => (c.is_top_deal ? 4 : 0) + (c.highlight ? 2 : 0) + (c.typ === 'code' ? 1 : 0);
  for (const shop of list) shop.coupons.sort((a, b) => rank(b) - rank(a));
  const withShop = active.filter((c) => c.shop);
  const cats = categories.map((cat) => {
    const catCoupons = withShop.filter((c) => c.kategorien.includes(cat.slug));
    const shopIds = new Set(catCoupons.map((c) => c.shop_id));
    const shopsInCat = list.filter((s) => s.standard_kategorien.includes(cat.slug) || shopIds.has(s.id));
    return { ...cat, coupons: catCoupons, shops: shopsInCat };
  });
  const couponBySlug = new Map(withShop.filter((c) => c.slug).map((c) => [c.slug, c]));
  return { shops: list, coupons: withShop, couponBySlug, categories: cats, loadedAt: new Date().toISOString() };
}

export async function getData() {
  if (cache && Date.now() - cacheAt < CACHE_MS) return cache;
  if (!pending) {
    pending = (async () => {
      try {
        const remote = await loadRemote();
        cache = build(remote || fallback);
      } catch (error) {
        console.warn(`Datenquelle nicht erreichbar: ${error.message}`);
        if (!cache) cache = build(fallback);
      }
      cacheAt = Date.now();
      pending = null;
      return cache;
    })();
  }
  return pending;
}

export async function getShops() { return (await getData()).shops; }
export async function getShop(slug) { return (await getData()).shops.find((shop) => shop.slug === slug); }
export async function getCategories() { return (await getData()).categories; }
export async function getCategory(slug) { return (await getData()).categories.find((cat) => cat.slug === slug); }

export async function getCoupon(slug) { return (await getData()).couponBySlug.get(slug); }

export async function getTopDeals(limit = 12) {
  const { coupons } = await getData();
  const top = coupons.filter((c) => c.is_top_deal || c.highlight);
  const rest = coupons.filter((c) => !c.is_top_deal && !c.highlight);
  const seen = new Set();
  const out = [];
  for (const c of [...top, ...rest]) {
    if (seen.has(c.shop_id)) continue;
    seen.add(c.shop_id);
    out.push(c);
    if (out.length >= limit) break;
  }
  return out;
}

export async function searchShops(query) {
  const needle = normalize(query);
  const shops = await getShops();
  if (!needle) return shops;
  return shops.filter((shop) => normalize(`${shop.name} ${shop.slug} ${shop.standard_kategorien.join(' ')} ${shop.beschreibung_kurz}`).includes(needle));
}
