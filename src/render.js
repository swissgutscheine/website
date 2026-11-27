import { icon } from './icons.js';
import { content, categoryIcon } from './content.js';

const SITE = () => (process.env.SITE_URL || 'https://swissgutscheine.ch').replace(/\/$/, '');
const TZ = 'Europe/Zurich';
const DAY = 86400000;

export const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[char]));

// Redaktionelles HTML aus der Datenbank: Skripte, Styles, iframes und Event-Attribute entfernen.
export function safeHtml(html) {
  return String(html || '')
    .replace(/<\s*(script|style|iframe|object|embed|form)[\s\S]*?<\s*\/\s*\1\s*>/gi, '')
    .replace(/<\s*(script|style|iframe|object|embed|form|link|meta)[^>]*>/gi, '')
    .replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/(href|src)\s*=\s*(["']?)\s*javascript:[^"'\s>]*\2/gi, '$1="#"');
}

const stripTags = (html) => String(html || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const truncate = (text, max) => (text.length > max ? `${text.slice(0, max - 1).replace(/\s+\S*$/, '')}…` : text);
const now = () => new Date();
const monthYear = () => now().toLocaleDateString('de-CH', { month: 'long', year: 'numeric', timeZone: TZ });
const dateLong = (d) => new Date(d).toLocaleDateString('de-CH', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: TZ });
const dateShort = (d) => new Date(d).toLocaleDateString('de-CH', { day: 'numeric', month: 'numeric', year: 'numeric', timeZone: TZ });
const isNew = (c) => c.created_at && Date.now() - Date.parse(c.created_at) < 3 * DAY;
const endsSoon = (c) => c.enddatum && Date.parse(c.enddatum) - Date.now() < 3 * DAY;
const isNovember = () => Number(now().toLocaleDateString('de-CH', { month: 'numeric', timeZone: TZ })) === 11;
const pct = (c) => { const m = `${c.discount_amount || ''} ${c.titel || ''}`.match(/(?<!\d)(\d{1,2})\s?%/); return m ? Number(m[1]) : 0; };
// B5: Frankenbetrag eines Rabatts («CHF 20 Rabatt», «20 CHF Gutschein»), nicht Mindestbestellwerte («ab 64 CHF»).
const chf = (c) => { const s = `${c.discount_amount || ''} ${c.titel || ''}`; const m = s.match(/(?:CHF|Fr\.)\s?(\d{1,4})(?:[.,]-+|\.–)?\*?\s*(?:Rabatt|Gutschein|Gutschrift|Rabattcode|Willkommensrabatt|geschenkt|sparen)/i) || s.match(/(?<![\d.])(\d{1,4})(?:[.,]-+)?\s?(?:CHF|Franken|Fr\.)\*?\s*(?:Rabatt|Gutschein|Gutschrift)/i) || String(c.discount_amount || '').match(/^\s*CHF\s?(\d{1,4})\b/i); const v = m ? Number(m[1]) : 0; return v > 0 && v <= 1000 ? v : 0; };
const freeShipping = (c) => /gratis\s?-?versand|versandkostenfrei|kostenlose[rn]?\s+(?:versand|lieferung)|gratis\s+lieferung|free shipping/i.test(`${c.discount_amount || ''} ${c.titel || ''}`);
// Black Friday: Freitag nach dem 4. Donnerstag im November. Ab 1. Dezember zeigt die Seite das Folgejahr.
const zurichParts = () => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: 'numeric', day: 'numeric' }).formatToParts(now()).map((x) => [x.type, Number(x.value)])); return p; };
const bfDay = (y) => { const first = new Date(Date.UTC(y, 10, 1)).getUTCDay(); const firstThu = 1 + ((4 - first + 7) % 7); return firstThu + 21 + 1; };
export function bfInfo() {
  const t = zurichParts();
  const year = t.month === 12 ? t.year + 1 : t.year;
  const day = bfDay(year);
  const weekday = (d) => new Date(Date.UTC(year, 10, d)).toLocaleDateString('de-CH', { weekday: 'long', timeZone: 'UTC' });
  const at = (d) => new Date(`${year}-11-${String(d).padStart(2, '0')}T00:00:00+01:00`).getTime();
  const delta = day - 27;
  // Die redaktionellen Texte sind für 2026 geschrieben (Black Friday 27.11.); Daten und Jahr werden aufs Zieljahr verschoben.
  const shift = (str) => String(str)
    .replace(/Mittwoch, 11\./g, `${weekday(11)}, 11.`)
    .replace(/\b(2[0-9]|30)\.(?=\s*(?:bis|November|Nov|und))/g, (m, d) => { const v = Number(d) + delta; return `${v}.`; })
    .replace(/2026/g, String(year));
  const deep = (v) => (Array.isArray(v) ? v.map(deep) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, deep(x)])) : typeof v === 'string' ? shift(v) : v);
  return { year, day, weekStart: day - 4, cyberDay: day + 3, bfAt: at(day), weekAt: at(day - 4), endAt: at(day + 4), content: deep(content.blackFriday) };
}

export const maxDiscount = (coupons) => coupons.reduce((max, c) => Math.max(max, pct(c)), 0);

const container = 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8';
const h2cls = 'text-2xl md:text-3xl font-bold text-gray-900 tracking-tight';

// ---------- Bausteine ----------

const logoMark = (cls = 'h-7 md:h-9') => `<svg class="${cls} w-auto" viewBox="0 0 268 40" role="img" aria-label="SwissGutscheine – Gutscheine &amp; Rabattcodes Schweiz"><rect x="0" y="2" width="36" height="36" rx="7" fill="#e30613"/><text x="18" y="29.5" text-anchor="middle" font-family="Inter Variable, Inter, Arial, sans-serif" font-weight="900" font-size="25" fill="#fff">%</text><text x="44" y="30" font-family="Inter Variable, Inter, Arial, sans-serif" font-weight="800" font-size="27" letter-spacing="-0.5" fill="#111827">Swiss<tspan fill="#e30613">Gutscheine</tspan></text></svg>`;
const logoMarkDark = () => logoMark('h-7').replace('fill="#111827"', 'fill="#ffffff"');

// A1: Die Logos sind im Querformat 3:1 (300×100) und werden als WebP über /logo/<slug>.webp ausgeliefert.
const shopLogo = (shop, size = '', eager = false) => shop.logo
  ? `<img src="/logo/${esc(encodeURIComponent(shop.slug))}.webp" alt="${esc(shop.name)} Logo" class="w-full h-full object-contain" width="300" height="100" loading="${eager ? 'eager' : 'lazy'}" decoding="async">`
  : `<span class="w-full h-full flex items-center justify-center rounded bg-gray-50 text-gray-500 font-bold text-sm">${esc(shop.name.slice(0, 2).toUpperCase())}</span>`;

const breadcrumbs = (items) => `<nav aria-label="Brotkrümelnavigation" class="mb-6"><ol class="flex flex-wrap items-center gap-1.5 text-sm text-gray-500">${items.map(([label, href], i) => (i < items.length - 1
  ? `<li class="flex items-center gap-1.5"><a href="${href}" class="hover:text-green-600 flex items-center gap-1">${i === 0 ? icon('house', 'w-3.5 h-3.5') : ''}${esc(label)}</a>${icon('chevron-right', 'w-3.5 h-3.5 text-gray-300')}</li>`
  : `<li><span aria-current="page" class="text-gray-900 font-medium">${esc(label)}</span></li>`)).join('')}</ol></nav>`;
const breadcrumbLd = (items) => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: items.map(([name, href], i) => ({ '@type': 'ListItem', position: i + 1, name, item: `${SITE()}${href}` })) });

const reportHref = (c) => {
  const lines = ['Hallo SwissGutscheine-Team,', 'folgender Gutschein hat bei mir leider nicht funktioniert:', `Shop: ${c.shop?.name || ''}`, `Angebot: ${c.titel}`];
  if (c.code) lines.push(`Code: ${c.code}`);
  lines.push(`Seite: ${SITE()}/deal/${c.slug}/`, 'Was ich getan habe / was passiert ist:');
  return `mailto:kontakt@swissgutscheine.ch?subject=${encodeURIComponent(`Gutscheincode funktioniert nicht: ${c.shop?.name || ''} – ${c.titel}`)}&body=${encodeURIComponent(lines.join('\n'))}`;
};

const isCode = (c) => c.typ === 'code' && c.code;
// B5: der konkreteste Vorteil eines Shops für Title und Description, z. B. «20% Rabattcode», «bis 50% Rabatt», «CHF 20 Rabatt», «Gratis Versand».
export function shopAdvantage(coupons) {
  const best = (list, f) => list.reduce((m, c) => Math.max(m, f(c)), 0);
  const codes = coupons.filter(isCode);
  const p = best(coupons, pct);
  if (p) return best(codes, pct) === p ? `${p}% Rabattcode` : `bis ${p}% Rabatt`;
  const v = best(coupons, chf);
  if (v) return best(codes, chf) === v ? `CHF ${v} Rabattcode` : `bis CHF ${v} Rabatt`;
  return coupons.some(freeShipping) ? 'Gratis Versand' : '';
}
// Strukturierte Daten: ein Gutschein als Offer des Shops (Deal-Seiten sind gesperrt, daher zeigt url auf die Shop-Seite).
const offerLd = (c, shop = c.shop) => {
  const shopUrl = `${SITE()}/shop/${shop.slug}/`;
  return {
    '@type': 'Offer', name: c.titel, ...(c.beschreibung ? { description: stripTags(c.beschreibung) } : {}), url: shopUrl,
    priceCurrency: 'CHF', availability: 'https://schema.org/InStock', category: isCode(c) ? 'Gutscheincode' : 'Aktion',
    ...(c.startdatum || c.created_at ? { validFrom: new Date(c.startdatum || c.created_at).toISOString() } : {}),
    ...(c.enddatum ? { validThrough: new Date(c.enddatum).toISOString() } : {}),
    offeredBy: { '@type': 'Organization', name: shop.name, ...(shop.url ? { url: shop.url } : { url: shopUrl }) }
  };
};
const offerListLd = (name, url, coupons) => ({ '@context': 'https://schema.org', '@type': 'ItemList', name, url, numberOfItems: coupons.length, itemListElement: coupons.slice(0, 50).map((c, i) => ({ '@type': 'ListItem', position: i + 1, item: offerLd(c) })) });
const dealHref = (c) => (c.slug ? `/deal/${encodeURIComponent(c.slug)}/` : `/shop/${c.shop.slug}/`);

function actionButton(c, size = 'h-11') {
  if (isCode(c)) {
    return `<button type="button" data-reveal="${esc(c.id)}" data-code="${esc(c.code)}" data-title="${esc(c.titel)}" data-shop="${esc(c.shop.name)}" aria-label="Code anzeigen: ${esc(c.titel)} bei ${esc(c.shop.name)}" class="w-full font-bold shadow-sm ${size} transition-all rounded-md flex items-center justify-center gap-2 select-none bg-green-600 text-white hover:bg-green-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-700 focus-visible:ring-offset-2">Code anzeigen ${icon('scissors', 'w-4 h-4')}</button>`;
  }
  return `<a href="/go/${esc(c.id)}" target="_blank" rel="nofollow sponsored noopener" data-click="${esc(c.id)}" aria-label="Zum Deal: ${esc(c.titel)} bei ${esc(c.shop.name)}" class="w-full font-bold shadow-sm ${size} transition-all rounded-md flex items-center justify-center gap-2 select-none bg-white border-2 border-green-600 text-green-600 hover:bg-green-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-700 focus-visible:ring-offset-2">Zum Deal ${icon('external-link', 'w-4 h-4')}</a>`;
}

const validity = (c) => `<div class="flex items-center gap-1.5" title="Gültig bis">${icon('calendar', 'w-3.5 h-3.5')}<span>${c.enddatum ? dateShort(c.enddatum) : 'Gültig auf Widerruf'}</span>${endsSoon(c) ? `<span class="inline-flex items-center gap-1 ml-1 text-red-600 font-bold bg-red-50 px-1.5 py-0.5 rounded">${icon('clock', 'w-3 h-3')} Endet bald</span>` : ''}</div>`;
const checked = (c) => `<span class="inline-flex items-center gap-1 text-gray-400" title="Zuletzt geprüft">${icon('shield-check', 'w-3.5 h-3.5 text-green-500')}Geprüft am ${dateLong(c.updated_at || c.created_at || Date.now())}</span>`;

export function couponCard(c, { tall = true } = {}) {
  const border = isCode(c) ? 'border-l-green-500' : 'border-l-blue-500';
  const sortAttrs = `data-top="${c.is_top_deal ? 1 : 0}" data-pct="${pct(c)}" data-created="${esc(c.created_at || '')}" data-end="${esc(c.enddatum || '9999')}" data-code="${isCode(c) ? 1 : 0}"`;
  return `<article class="coupon group relative flex flex-col bg-white rounded-xl overflow-hidden transition-all duration-300 h-full ${tall ? 'min-h-[300px]' : ''} border border-gray-100 border-l-[6px] ${border} hover:shadow-xl hover:-translate-y-1" ${sortAttrs}>
${c.is_top_deal ? `<div class="absolute top-0 right-0 z-10"><div class="bg-yellow-400 text-yellow-900 text-xs font-bold px-3 py-1 rounded-bl-lg shadow-sm flex items-center gap-1">${icon('flame', 'w-3 h-3 fill-yellow-900')} TOP</div></div>` : ''}
<div class="p-5 flex flex-col h-full gap-4">
<div class="flex items-start justify-between gap-2"><div class="flex items-center gap-3 min-w-0"><a tabindex="-1" aria-hidden="true" class="block w-20 h-10 bg-white border border-gray-100 rounded-lg p-1 hover:border-green-500 transition-colors shadow-sm flex-shrink-0 overflow-hidden" href="/shop/${esc(c.shop.slug)}/">${shopLogo(c.shop)}</a><div class="min-w-0"><a class="text-xs font-bold text-gray-500 hover:text-green-600 uppercase tracking-wide block mb-0.5 leading-tight break-words line-clamp-2" href="/shop/${esc(c.shop.slug)}/">${esc(c.shop.name)}</a>${c.discount_amount && !/^\d+\s?%$/.test(c.discount_amount) ? `<span class="inline-block text-[11px] font-bold text-orange-700 bg-orange-100 px-1.5 py-0.5 rounded mr-1">${esc(c.discount_amount)}</span>` : ''}${isNew(c) ? '<span class="inline-block text-[11px] font-bold text-green-700 bg-green-100 px-1.5 py-0.5 rounded">NEU</span>' : ''}</div></div>
<button type="button" data-bookmark="${esc(c.id)}" aria-pressed="false" aria-label="Gutschein merken: ${esc(c.titel)}" class="shrink-0 w-9 h-9 rounded-full flex items-center justify-center transition-colors border border-gray-200 bg-white text-gray-400 hover:border-green-500 hover:bg-green-50 hover:text-green-600 ${c.is_top_deal ? 'mt-5' : ''}">${icon('bookmark', 'w-4 h-4')}</button></div>
<div class="flex-1 min-h-[4rem]"><a class="block group-hover:text-green-700 transition-colors" href="${dealHref(c)}"><h3 class="text-base font-bold text-gray-900 leading-snug line-clamp-2" title="${esc(c.titel)}">${esc(c.titel)}</h3></a></div>
<div class="pt-4 border-t border-dashed border-gray-200 mt-auto"><div class="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs text-gray-500 mb-4">${validity(c)}${checked(c)}</div>
${actionButton(c)}
<a href="${esc(reportHref(c))}" class="mt-2 inline-flex items-center gap-1 text-[11px] text-gray-400 hover:text-gray-600 hover:underline py-1">${icon('flag', 'w-3 h-3')} Code nicht funktioniert?</a></div>
</div></article>`;
}

const couponGrid = (coupons, cols = 'sm:grid-cols-2 lg:grid-cols-4') => (coupons.length
  ? `<div class="coupon-grid grid grid-cols-1 ${cols} gap-6">${coupons.map((c) => couponCard(c)).join('')}</div>`
  : '<p class="p-6 rounded-xl bg-gray-50 text-gray-500">Im Moment gibt es hier keine aktiven Angebote. Schauen Sie bald wieder vorbei.</p>');

const shopTile = (s, badgeNew = false) => `<a href="/shop/${esc(s.slug)}/" class="group relative flex flex-col items-center text-center bg-white border border-gray-100 rounded-xl p-4 hover:shadow-lg hover:border-green-200 transition-all">${badgeNew ? '<span class="absolute top-2 right-2 text-[10px] font-bold text-white bg-green-500 px-1.5 py-0.5 rounded">Neu</span>' : ''}<div class="w-full h-16 bg-gray-50 rounded-lg p-2 mb-3 flex items-center justify-center overflow-hidden">${shopLogo(s)}</div><p class="font-semibold text-gray-900 text-sm truncate w-full group-hover:text-green-700">${esc(s.name)}</p><p class="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-green-700 bg-green-50 px-2 py-1 rounded-full">${icon('tag', 'w-3 h-3')} ${s.coupons.length} verfügbare Deals</p></a>`;
const shopGrid = (shops) => `<div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">${shops.map((s) => shopTile(s, s.neu_markiert_am && Date.now() - Date.parse(s.neu_markiert_am) < 14 * DAY)).join('')}</div>`;

const newsletterBox = (source = 'website') => `<section class="border-y border-gray-100 bg-white"><div class="max-w-2xl mx-auto px-4 py-16 text-center"><div class="w-14 h-14 mx-auto mb-5 rounded-full bg-green-50 text-green-600 flex items-center justify-center">${icon('mail', 'w-6 h-6')}</div><h2 class="${h2cls}">Der beste Deal-Newsletter der Schweiz</h2><p class="mt-3 text-gray-600">Erhalten Sie wöchentlich die besten Codes und exklusive Geheim-Deals direkt in Ihr Postfach. Kostenlos und jederzeit abbestellbar – verpassen Sie keine Top-Deals mehr.</p>
<form class="js-newsletter mt-6 flex flex-col sm:flex-row gap-3 max-w-md mx-auto" data-source="${esc(source)}" novalidate><label class="sr-only" for="nl-${esc(source)}">E-Mail-Adresse für den Newsletter</label><input id="nl-${esc(source)}" type="email" name="email" required autocomplete="email" placeholder="Ihre E-Mail-Adresse" class="flex-1 h-11 rounded-md border border-gray-300 px-4 focus:outline-none focus:ring-2 focus:ring-green-500"><button class="btn-primary" type="submit">Anmelden</button></form><p class="js-msg mt-3 text-xs text-gray-400" aria-live="polite">100% Gratis. Abmeldung jederzeit möglich.</p></div></section>`;

const codeAlarm = (shop, compact = false) => `<div class="rounded-xl border border-green-200 bg-green-50 p-5"><h${compact ? 2 : 3} class="font-bold text-gray-900 flex items-center gap-2">${icon('mail', 'w-4 h-4 text-green-600')}${compact ? 'Code-Alarm' : `Code-Alarm für ${esc(shop.name)}`}</h${compact ? 2 : 3}><p class="mt-1 text-sm text-gray-600">${compact ? `Keinen ${esc(shop.name)} Gutschein mehr verpassen.` : `Keinen ${esc(shop.name)} Gutschein mehr verpassen – wir benachrichtigen dich per E-Mail bei neuen Codes.`}</p><form class="js-alarm mt-3 flex ${compact ? 'flex-col' : 'flex-col sm:flex-row'} gap-2" data-shop="${esc(shop.id)}" novalidate><label class="sr-only" for="alarm-${compact ? 's' : 'm'}">E-Mail-Adresse für den Code-Alarm</label><input id="alarm-${compact ? 's' : 'm'}" type="email" name="email" required autocomplete="email" placeholder="Ihre E-Mail-Adresse" class="flex-1 h-10 rounded-md border border-gray-300 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"><button class="btn-primary h-10 text-sm" type="submit">Alarm aktivieren</button></form><p class="js-msg mt-2 text-xs text-gray-500" aria-live="polite">${compact ? `Nur für ${esc(shop.name)}. Abmeldung jederzeit über den Link in jeder E-Mail.` : ''}</p></div>`;

const bfBanner = () => (isNovember() ? `<a href="/black-friday/" class="block bg-green-600 hover:bg-green-700 text-white text-center font-semibold py-3 px-4 transition-colors">Black Friday Schweiz: ${esc(bfInfo().content.termine[2][1].replace(/^Freitag, /, ''))} – alle Termine und Codes</a>` : '');
const bfLink = () => (isNovember() ? `<a href="/black-friday/" class="inline-flex items-center gap-1 mt-4 text-sm font-semibold text-green-600 hover:underline">Black-Friday-Termine ${now().getFullYear()} im Überblick</a>` : '');

const sortBar = (count, withFilter = false) => `<div class="flex flex-wrap items-center gap-3 mb-5">${withFilter ? `<div class="flex items-center gap-1 text-sm"><span class="text-gray-500 mr-1">Filter:</span><button type="button" data-filter="all" aria-pressed="true" class="px-3 py-1.5 rounded-md font-medium aria-pressed:bg-green-50 aria-pressed:text-green-700 text-gray-600 hover:bg-gray-50">Alle</button><button type="button" data-filter="code" aria-pressed="false" class="px-3 py-1.5 rounded-md font-medium aria-pressed:bg-green-50 aria-pressed:text-green-700 text-gray-600 hover:bg-gray-50">Nur Codes</button></div>` : ''}<span class="text-sm text-gray-500"><span class="js-count">${count}</span> Angebote</span><div class="flex flex-wrap gap-1 bg-white border border-gray-200 rounded-lg p-1 text-sm" role="group" aria-label="Sortierung">${[['empfohlen', 'Empfohlen'], ['rabatt', 'Höchster Rabatt'], ['neu', 'Neueste'], ['ende', 'Endet bald']].map(([k, l], i) => `<button type="button" data-sort="${k}" aria-pressed="${i === 0}" class="px-3 py-1.5 rounded-md font-medium text-gray-600 hover:bg-gray-50 aria-pressed:bg-green-50 aria-pressed:text-green-700">${l}</button>`).join('')}</div></div>`;

// ---------- Layout ----------

export function renderLayout({ title, description, path, content: body, jsonLd = [], noindex = false, ogImage, shopCount = 0 }) {
  const site = SITE();
  const canonical = `${site}${path}`;
  const ga = process.env.GA4_ID || '';
  const ld = jsonLd.map((obj) => `<script type="application/ld+json">${JSON.stringify(obj).replace(/</g, '\\u003c')}</script>`).join('');
  const nav = [['/neue-gutscheine/', 'sparkles', 'Neu'], ['/top-deals/', 'percent', 'Top Deals'], ['/alle-shops/', 'store', 'Shops'], ['/merkliste/', 'bookmark', 'Merkliste'], ['/faq/', null, 'FAQ']];
  const footShops = [['nettoshop-ch', 'nettoshop.ch'], ['fust-ch', 'fust.ch'], ['orell-fuessli-ch', 'Orell Füssli'], ['coop-vitality', 'Coop Vitality'], ['livique', 'LIVIQUE'], ['dyson-ch', 'Dyson CH']];
  return `<!doctype html><html lang="de-CH"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(description)}"><link rel="canonical" href="${esc(canonical)}"><link rel="alternate" hreflang="de-CH" href="${esc(canonical)}"><link rel="alternate" hreflang="x-default" href="${esc(canonical)}">${noindex ? '<meta name="robots" content="noindex,follow">' : '<meta name="robots" content="index,follow,max-image-preview:large">'}
<meta property="og:type" content="website"><meta property="og:site_name" content="SwissGutscheine"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta property="og:url" content="${esc(canonical)}"><meta property="og:image" content="${esc(ogImage || `${site}/og-default.png`)}"><meta property="og:locale" content="de_CH"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="SwissGutscheine – Gutscheine &amp; Rabattcodes für die Schweiz"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(title)}"><meta name="twitter:description" content="${esc(description)}"><meta name="twitter:image" content="${esc(ogImage || `${site}/og-default.png`)}"><meta name="theme-color" content="#16a34a">
<link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="preload" href="/fonts/inter-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="/assets/app.css">${ld}
</head><body class="min-h-screen flex flex-col" data-ga="${esc(ga)}" data-sb="${esc(process.env.SUPABASE_URL || '')}" data-sbk="${esc(process.env.SUPABASE_ANON_KEY || '')}">
<a href="#main" class="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:bg-white focus:px-3 focus:py-2 focus:rounded">Zum Inhalt springen</a>
<header class="sticky top-0 z-40 w-full bg-white border-b border-gray-200 shadow-sm"><div class="${container}"><div class="flex justify-between items-center h-16 gap-4"><a class="flex items-center shrink-0" href="/">${logoMark()}</a>
<nav aria-label="Hauptnavigation" class="hidden md:flex items-center space-x-6 lg:space-x-8 text-gray-600 font-medium text-sm">${nav.map(([href, ic, label]) => `<a href="${href}" class="hover:text-green-600 flex items-center gap-1${path === href ? ' text-green-600' : ''}"${path === href ? ' aria-current="page"' : ''}>${ic ? icon(ic, 'w-4 h-4') : ''}${label}${href === '/merkliste/' ? '<span class="js-bm-count hidden ml-0.5 text-[10px] font-bold bg-green-600 text-white rounded-full px-1.5"></span>' : ''}</a>`).join('')}</nav>
<div class="flex items-center gap-1"><button type="button" class="js-search-toggle p-2 rounded-full text-gray-600 hover:bg-gray-100" aria-label="Suche öffnen" aria-expanded="false" aria-controls="search-panel">${icon('search', 'w-5 h-5')}</button><button type="button" class="js-menu-toggle md:hidden p-2 rounded-full text-gray-600 hover:bg-gray-100" aria-label="Menü öffnen" aria-expanded="false" aria-controls="mobile-menu">${icon('menu', 'w-5 h-5')}</button></div></div></div>
<div id="search-panel" class="hidden border-t border-gray-100 bg-white"><form action="/suche/" method="get" role="search" class="${container} py-3 flex gap-2"><label class="sr-only" for="q-top">Gutscheine oder Shops suchen</label><input id="q-top" name="q" type="search" placeholder="Gutscheine oder Shops suchen..." class="flex-1 h-11 rounded-full border border-gray-300 px-5 focus:outline-none focus:ring-2 focus:ring-green-500"><button class="h-11 px-6 rounded-full bg-green-600 text-white font-bold hover:bg-green-700" type="submit">Suchen</button></form></div>
<nav id="mobile-menu" aria-label="Mobile Navigation" class="hidden md:hidden border-t border-gray-100 bg-white"><div class="${container} py-2 flex flex-col">${nav.map(([href, ic, label]) => `<a href="${href}" class="py-3 flex items-center gap-2 text-gray-700 font-medium border-b border-gray-50 last:border-0">${ic ? icon(ic, 'w-4 h-4') : icon('info', 'w-4 h-4')}${label}</a>`).join('')}</div></nav></header>
<main id="main" class="flex-1">${body}</main>
<footer class="bg-gray-900 text-gray-300 mt-auto">
<div class="border-b border-gray-800"><div class="max-w-4xl mx-auto px-4 py-12 text-center"><h2 class="text-lg font-bold text-white">Sparen mit Schweizer Gutscheinen</h2><p class="mt-3 text-sm text-gray-400 leading-relaxed">SwissGutscheine ist Ihre vertrauenswürdige Quelle für aktuelle Rabattcodes und Angebote in der Schweiz. Wir prüfen täglich die Angebote von ${shopCount >= 20 ? `über ${Math.floor(shopCount / 10) * 10}` : 'zahlreichen'} Schweizer Onlineshops, um sicherzustellen, dass Sie beim Checkout immer den besten Preis erzielen. 100% Kostenlos. Täglich aktualisiert. Kein Account nötig.</p></div></div>
<div class="${container} py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
<div><a href="/" class="inline-block">${logoMarkDark()}</a><p class="mt-3 text-xs text-gray-400">Swiss Quality. Täglich aktualisiert.</p><div class="mt-4 flex items-center gap-3"><a href="https://www.youtube.com/@SwissGutscheine" rel="noopener" target="_blank" aria-label="YouTube" class="hover:text-white">${icon('youtube', 'w-5 h-5')}</a><a href="https://www.instagram.com/swissgutscheine" rel="noopener" target="_blank" aria-label="Instagram" class="hover:text-white">${icon('instagram', 'w-5 h-5')}</a><a href="https://share.google/wq4CvlXy3QK7WInco" rel="noopener" target="_blank" aria-label="Google" class="font-bold text-lg leading-none hover:text-white">G</a></div></div>
<div><h2 class="text-sm font-bold text-white uppercase tracking-wide">Beliebte Shops</h2><ul class="mt-4 space-y-2 text-sm">${footShops.map(([slug, name]) => `<li><a href="/shop/${slug}/" class="hover:text-white">${name}</a></li>`).join('')}</ul></div>
<div><h2 class="text-sm font-bold text-white uppercase tracking-wide">Unternehmen</h2><ul class="mt-4 space-y-2 text-sm"><li><a href="/faq/" class="hover:text-white">Hilfe &amp; FAQ</a></li><li><a href="/black-friday/" class="hover:text-white">Black Friday</a></li><li><a href="/ueber-uns/" class="hover:text-white">Über uns</a></li><li><a href="/impressum/" class="hover:text-white">Impressum</a></li><li><a href="/datenschutz/" class="hover:text-white">Datenschutz</a></li><li><a href="/alle-shops/" class="hover:text-white">Alle Shops A-Z</a></li></ul></div>
<div class="rounded-xl bg-gray-800 border border-gray-700 p-5"><h2 class="text-sm font-bold text-white uppercase tracking-wide">Der beste Deal-Newsletter der Schweiz</h2><p class="mt-2 text-xs text-gray-400">Keine Top-Deals verpassen. 100% Kostenlos.</p><form class="js-newsletter mt-4 space-y-2" data-source="footer" novalidate><label class="sr-only" for="nl-footer">E-Mail-Adresse für den Newsletter</label><input id="nl-footer" type="email" name="email" required autocomplete="email" placeholder="Ihre E-Mail-Adresse" class="w-full h-10 rounded-md bg-gray-900 border border-gray-700 px-3 text-sm text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-green-500"><button class="w-full h-10 rounded-md bg-green-600 hover:bg-green-700 text-white text-sm font-bold" type="submit">Jetzt anmelden</button></form><p class="js-msg mt-2 text-xs text-gray-400" aria-live="polite"></p></div>
</div>
<div class="${container} py-6 border-t border-gray-800 flex flex-col sm:flex-row gap-3 justify-between text-xs text-gray-500"><p>© ${now().getFullYear()} SwissGutscheine. Alle Rechte vorbehalten.</p><div class="flex gap-5"><a href="/impressum/" class="hover:text-white">Impressum</a><a href="/datenschutz/" class="hover:text-white">Datenschutz</a><button type="button" class="js-cookie-settings hover:text-white">Cookie-Einstellungen</button></div></div></footer>
<div id="cookie-banner" class="hidden fixed inset-x-0 bottom-0 z-50 bg-white border-t border-gray-200 shadow-2xl" role="dialog" aria-label="Datenschutz-Einstellungen"><div class="${container} py-4 flex flex-col md:flex-row md:items-center gap-4"><div class="flex-1"><h2 class="font-bold text-gray-900 flex items-center gap-2">${icon('shield-check', 'w-4 h-4 text-green-600')}Wir schätzen Ihre Privatsphäre</h2><p class="mt-1 text-sm text-gray-600">Wir verwenden Cookies und Analyse-Tools (Google Analytics 4), um unser Angebot zu verbessern und Ihnen relevante Deals anzuzeigen. Durch Klicken auf "Alle akzeptieren" stimmen Sie der Datennutzung zu. Sie können dies jederzeit in der <a href="/datenschutz/" class="underline text-green-700">Datenschutzerklärung</a> widerrufen.</p></div><div class="flex gap-2 shrink-0"><button type="button" data-consent="essential" class="h-10 px-4 rounded-md border border-gray-300 font-semibold text-gray-700 hover:bg-gray-50">Nur Essenzielle</button><button type="button" data-consent="all" class="h-10 px-4 rounded-md bg-green-600 font-semibold text-white hover:bg-green-700">Alle akzeptieren</button></div></div></div>
<div id="code-modal" class="hidden fixed inset-0 z-50 bg-black/50 items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="code-modal-title"><div class="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 text-center relative"><button type="button" class="js-modal-close absolute top-3 right-3 p-2 rounded-full text-gray-400 hover:bg-gray-100" aria-label="Schliessen">${icon('x', 'w-5 h-5')}</button><p class="js-modal-shop text-xs font-bold text-gray-500 uppercase tracking-wide"></p><h2 id="code-modal-title" class="js-modal-title mt-1 text-lg font-bold text-gray-900"></h2><p class="mt-5 text-xs font-semibold text-gray-500 uppercase tracking-wide">Gutscheincode</p><button type="button" class="js-modal-code mt-2 inline-flex items-center gap-2 px-6 py-3 border-2 border-dashed border-green-500 bg-green-50 rounded-lg text-2xl font-mono font-bold text-green-800 tracking-wider"></button><p class="js-modal-msg mt-2 text-xs text-gray-500" aria-live="polite">Klicken zum Kopieren</p><p class="mt-4 text-sm text-gray-600">Der Shop wurde in einem neuen Tab geöffnet. Fügen Sie den Code dort im Warenkorb ein.</p></div></div>
<script src="/app.js" defer></script></body></html>`;
}

// ---------- Seiten ----------

export function renderHome({ shops, categories, topDeals, latest = [], couponCount }) {
  const popular = [...shops].sort((a, b) => b.coupons.length - a.coupons.length).slice(0, 24);
  return {
    title: `Gutscheine & Rabattcodes Schweiz – ${monthYear()}`,
    description: `${couponCount} aktuelle Gutscheincodes & Deals für ${shops.length} Schweizer Onlineshops – täglich aktualisiert, kostenlos und ohne Anmeldung einlösbar.`,
    path: '/',
    jsonLd: [
      { '@context': 'https://schema.org', '@type': 'WebSite', '@id': `${SITE()}/#website`, name: 'SwissGutscheine', url: `${SITE()}/`, inLanguage: 'de-CH', potentialAction: { '@type': 'SearchAction', target: `${SITE()}/suche/?q={search_term_string}`, 'query-input': 'required name=search_term_string' } },
      { '@context': 'https://schema.org', '@type': 'Organization', name: 'SwissGutscheine', url: `${SITE()}/`, logo: `${SITE()}/favicon.svg`, sameAs: ['https://www.youtube.com/@SwissGutscheine', 'https://www.instagram.com/swissgutscheine'] }
    ],
    content: `<section class="bg-gradient-to-b from-green-50/60 to-white relative"><div class="max-w-4xl mx-auto px-4 pt-14 pb-12 text-center">
<div class="flex justify-center gap-3 mb-6"><span class="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-gray-700 bg-white border border-gray-200 rounded-full px-3 py-1 shadow-sm">${icon('shield-check', 'w-3.5 h-3.5 text-green-600')} Täglich aktualisiert</span><span class="inline-flex items-center text-[11px] font-bold uppercase tracking-wide text-red-600 bg-white border border-red-100 rounded-full px-3 py-1 shadow-sm">Swiss Quality</span></div>
<h1 class="text-4xl sm:text-5xl md:text-6xl font-black tracking-tight text-gray-900 leading-[1.05]">Beste Schweizer Gutscheine<br class="hidden sm:block"> &amp; Rabattcodes – <span class="text-green-600">${esc(monthYear())}</span></h1>
<p class="mt-6 text-gray-600 text-base md:text-lg max-w-2xl mx-auto">Gutscheincodes und Rabatte für Onlineshops mit Lieferung in die Schweiz. Kostenlos, ohne Anmeldung und mehrmals täglich aktualisiert.</p>
<form action="/suche/" method="get" role="search" class="mt-8 max-w-xl mx-auto relative"><label class="sr-only" for="q-hero">Gutscheine oder Shops suchen</label><span class="absolute left-5 top-1/2 -translate-y-1/2 text-gray-400">${icon('search', 'w-5 h-5')}</span><input id="q-hero" name="q" type="search" placeholder="Gutscheine oder Shops suchen..." class="w-full h-14 rounded-full bg-white border border-gray-200 shadow-lg pl-12 pr-32 text-base focus:outline-none focus:ring-2 focus:ring-green-500"><button type="submit" class="absolute right-2 top-2 h-10 px-6 rounded-full bg-green-600 text-white font-bold hover:bg-green-700">Suchen</button></form>
<ul class="mt-6 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-gray-500">${['100% Kostenlos', 'Täglich aktualisiert', 'Kein Account nötig'].map((t) => `<li class="flex items-center gap-1.5">${icon('circle-check', 'w-4 h-4 text-green-500')}${t}</li>`).join('')}</ul></div></section>
${bfBanner()}
<section class="border-b border-gray-100 bg-white"><div class="${container} py-8"><h2 class="sr-only">Kategorien</h2><div class="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-8 gap-x-2 gap-y-6">${categories.map((c) => `<a href="/kategorie/${esc(c.slug)}/" class="group flex flex-col items-center text-center gap-2"><span class="w-12 h-12 rounded-xl bg-gray-50 border border-gray-100 flex items-center justify-center text-gray-600 group-hover:bg-green-50 group-hover:text-green-600 group-hover:border-green-200 transition-colors">${icon(categoryIcon(c.icon), 'w-5 h-5')}</span><span class="text-xs font-medium text-gray-700 group-hover:text-green-700 leading-tight">${esc(c.name)}</span></a>`).join('')}</div></div></section>
<section class="bg-gray-50"><div class="${container} py-14"><div class="flex flex-wrap items-end justify-between gap-4 mb-8"><div><h2 class="${h2cls}">Unsere Top-Deals</h2><p class="mt-1 text-gray-500">Von uns handverlesen für maximale Ersparnis.</p></div><a href="/top-deals/" class="font-semibold text-green-600 hover:underline inline-flex items-center gap-1">Alle Top-Deals ansehen ${icon('trending-up', 'w-4 h-4')}</a></div>${couponGrid(topDeals)}</div></section>
${latest.length ? `<section class="bg-white border-b border-gray-100"><div class="${container} py-14"><div class="flex flex-wrap items-end justify-between gap-4 mb-8"><div><h2 class="${h2cls} flex items-center gap-2">${icon('sparkles', 'w-6 h-6 text-green-600')}Neu hinzugefügt</h2><p class="mt-1 text-gray-500">Die zuletzt erfassten Gutscheine und Aktionen.</p></div><a href="/neue-gutscheine/" class="font-semibold text-green-600 hover:underline inline-flex items-center gap-1">Alle neuen Gutscheine ${icon('arrow-right', 'w-4 h-4')}</a></div>${couponGrid(latest)}</div></section>` : ''}
${newsletterBox('home')}
<section class="bg-white"><div class="${container} py-14"><div class="flex items-end justify-between gap-4 mb-8"><h2 class="${h2cls}">Beliebte Shops in der Schweiz</h2><a href="/alle-shops/" class="font-semibold text-green-600 hover:underline inline-flex items-center gap-1">Alle Shops ${icon('arrow-right', 'w-4 h-4')}</a></div>${shopGrid(popular)}</div></section>
<section class="bg-gray-50 border-t border-gray-100"><div class="max-w-4xl mx-auto px-4 py-14"><p class="text-xs font-bold uppercase tracking-widest text-green-600">Redaktioneller Content</p><h2 class="mt-2 ${h2cls}">Wie Sie mit Gutscheinen in der Schweiz am besten sparen</h2>
<div class="mt-6 rounded-xl bg-white border border-gray-200 p-6"><h3 class="text-lg font-bold text-gray-900">Unsere 3 Top-Spartipps für Schweizer Online-Shopper</h3><ul class="mt-3 list-disc pl-5 space-y-2 text-gray-700"><li><strong>Kombinationen prüfen:</strong> Oft lassen sich Gutscheincodes auf bereits reduzierte Sale-Ware anwenden. Achten Sie auf Hinweise wie "Auch auf Sale" oder "Extra-Rabatt".</li><li><strong>Newsletter-Rabatte nutzen:</strong> Viele Shops (z. B. Import Parfumerie oder Coop City) bieten einen Willkommensrabatt für die Anmeldung zum Newsletter. Diese finden Sie fast immer bei uns gelistet.</li><li><strong>Saisonale Events beachten:</strong> An Tagen wie dem Black Friday, Cyber Monday oder Singles Day sind die Rabatte oft doppelt so hoch wie im restlichen Jahr.</li></ul></div>
<h2 class="mt-10 text-xl md:text-2xl font-bold text-gray-900">Wie die Angebote auf diese Seite kommen</h2><p class="mt-3 text-gray-700 leading-relaxed">Transparenz ist uns wichtig. Die meisten Gutscheincodes übernehmen wir automatisch aus den Partnernetzwerken Awin und Adtraction, kontrollieren sie stichprobenartig und wählen die Top-Deals von Hand aus. Ob ein Code im Einzelfall greift, sehen Sie aber immer erst im Warenkorb des Shops.</p><p class="mt-3 text-gray-700">Ausführlich erklären wir das, und womit wir Geld verdienen, auf der Seite <a href="/ueber-uns/" class="text-green-600 font-medium hover:underline">Über uns</a>.</p></div></section>`
  };
}

function couponListPage({ path, h1, intro, title, description, coupons, crumbs }) {
  return {
    title, description, path, jsonLd: [breadcrumbLd(crumbs), ...(coupons.length ? [offerListLd(h1, `${SITE()}${path}`, coupons)] : [])],
    content: `<div class="bg-gray-50"><div class="${container} py-10">${breadcrumbs(crumbs)}<h1 class="text-3xl md:text-4xl font-black tracking-tight text-gray-900">${esc(h1)}</h1><p class="mt-2 text-gray-600 max-w-3xl">${esc(intro)}</p>${bfLink()}<div class="mt-8" data-list>${sortBar(coupons.length, true)}${couponGrid(coupons)}</div></div></div>`
  };
}

export function renderTopDeals(coupons) {
  return couponListPage({ path: '/top-deals/', h1: 'Top-Deals', intro: 'Von uns handverlesen für maximale Ersparnis: die besten aktuellen Gutscheine und Aktionen aus Schweizer Onlineshops.', title: `Top-Deals Schweiz – ${monthYear()}`, description: `Die ${coupons.length} besten Gutscheine und Deals für Schweizer Onlineshops – handverlesen, täglich aktualisiert und kostenlos einlösbar.`, coupons, crumbs: [['Home', '/'], ['Top-Deals', '/top-deals/']] });
}
export function renderNewCoupons(coupons) {
  return couponListPage({ path: '/neue-gutscheine/', h1: 'Neue Gutscheine', intro: 'Die neuesten Gutscheincodes und Aktionen für Schweizer Onlineshops – mehrmals täglich aktualisiert.', title: `Neue Gutscheine & Rabattcodes – ${monthYear()}`, description: 'Die neuesten Gutscheincodes und Aktionen für Schweizer Onlineshops – mehrmals täglich aktualisiert, kostenlos und ohne Anmeldung.', coupons, crumbs: [['Home', '/'], ['Neue Gutscheine', '/neue-gutscheine/']] });
}

export function renderAllShops(shops) {
  const groups = new Map();
  for (const shop of [...shops].sort((a, b) => a.name.localeCompare(b.name, 'de-CH'))) {
    const first = shop.name.charAt(0).toUpperCase().normalize('NFD')[0];
    const letter = /[A-Z]/.test(first) ? first : '0-9';
    if (!groups.has(letter)) groups.set(letter, []);
    groups.get(letter).push(shop);
  }
  const letters = [...groups.keys()].sort((a, b) => (a === '0-9' ? -1 : b === '0-9' ? 1 : a.localeCompare(b)));
  const crumbs = [['Home', '/'], ['Shops', '/alle-shops/']];
  return {
    title: `Alle Shops A–Z: ${shops.length} Schweizer Onlineshops mit Gutscheinen`,
    description: `Alle ${shops.length} Schweizer Onlineshops mit aktuellen Gutscheinen und Rabattcodes von A bis Z – täglich aktualisiert.`,
    path: '/alle-shops/', jsonLd: [breadcrumbLd(crumbs)],
    content: `<div class="bg-gray-50"><div class="${container} py-10">${breadcrumbs(crumbs)}<h1 class="text-3xl md:text-4xl font-black tracking-tight text-gray-900">Alle Shops A–Z</h1><p class="mt-2 text-gray-600">${shops.length} Schweizer Onlineshops mit Gutscheinen und Aktionen.</p>
<div class="mt-6 flex flex-col md:flex-row gap-4 md:items-center"><label class="sr-only" for="shop-filter">Shops filtern</label><input id="shop-filter" type="search" placeholder="Shop filtern..." class="js-shop-filter h-11 w-full md:w-80 rounded-md border border-gray-300 px-4 focus:outline-none focus:ring-2 focus:ring-green-500"><nav aria-label="Buchstaben" class="flex flex-wrap gap-1">${letters.map((l) => `<a href="#${l}" class="min-w-[2rem] text-center px-2 py-1 rounded-md bg-white border border-gray-200 text-sm font-semibold text-gray-700 hover:border-green-500 hover:text-green-700">${l}</a>`).join('')}</nav></div>
${letters.map((l) => `<section id="${l}" class="js-letter mt-10 scroll-mt-24"><h2 class="text-2xl font-black text-gray-900 mb-4">${l}</h2><div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">${groups.get(l).map((s) => `<div class="js-shop" data-name="${esc(s.name.toLowerCase())}">${shopTile(s)}</div>`).join('')}</div></section>`).join('')}</div></div>`
  };
}

export function renderCategory(cat, categories) {
  const path = `/kategorie/${cat.slug}/`;
  const crumbs = [['Home', '/'], [cat.name, path]];
  const topShops = [...cat.shops].sort((a, b) => b.coupons.length - a.coupons.length).slice(0, 8);
  const names = topShops.slice(0, 3).map((s) => s.name).join(', ');
  const rank = (c) => (c.is_top_deal ? 4 : 0) + (c.highlight ? 2 : 0) + (isCode(c) ? 1 : 0);
  const coupons = [...cat.coupons].sort((a, b) => rank(b) - rank(a));
  return {
    title: `${cat.name} Gutscheine Schweiz – ${monthYear()}`,
    description: `${coupons.length} aktuelle ${cat.name} Gutscheine und Rabattcodes${names ? ` von ${names} und weiteren Schweizer Shops` : ''}. Täglich aktualisiert.`,
    path, jsonLd: [breadcrumbLd(crumbs), { '@context': 'https://schema.org', '@type': 'CollectionPage', name: `${cat.name} Gutscheine & Rabattcodes`, url: `${SITE()}${path}`, inLanguage: 'de-CH', ...(coupons.length ? { mainEntity: offerListLd(`Aktuelle ${cat.name} Gutscheine`, `${SITE()}${path}`, coupons) } : {}) }],
    content: `<div class="bg-gray-50"><div class="${container} py-10">${breadcrumbs(crumbs)}
<div class="flex items-start gap-4"><span class="hidden sm:flex w-14 h-14 rounded-xl bg-white border border-gray-200 items-center justify-center text-green-600 shrink-0">${icon(categoryIcon(cat.icon), 'w-6 h-6')}</span><div><h1 class="text-3xl md:text-4xl font-black tracking-tight text-gray-900">${esc(cat.name)} Gutscheine &amp; Rabattcodes</h1>${cat.intro_kurz ? `<p class="mt-2 text-gray-600 max-w-3xl">${esc(cat.intro_kurz)}</p>` : ''}${bfLink()}</div></div>
<div class="mt-8 grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-8"><div data-list>${sortBar(coupons.length, true)}<h2 class="text-xl font-bold text-gray-900 mb-4">Aktuelle ${esc(cat.name)} Gutscheine</h2>${couponGrid(coupons, 'sm:grid-cols-2 xl:grid-cols-3')}
${(content.categoryTips[cat.slug] || []).length ? `<section class="mt-10 bg-white rounded-xl p-6 border border-gray-200 shadow-sm"><h2 class="text-xl font-bold text-gray-900 flex items-center gap-2">${icon('sparkles', 'w-5 h-5 text-green-600')}Spartipps für ${esc(cat.name)}</h2><ul class="mt-4 space-y-3">${content.categoryTips[cat.slug].map((t) => `<li class="flex items-start gap-3 text-gray-700">${icon('circle-check', 'w-5 h-5 text-green-500 shrink-0 mt-0.5')}<span>${esc(t)}</span></li>`).join('')}</ul></section>` : ''}
${cat.text_lang ? `<section class="mt-12 rounded-xl bg-white border border-gray-200 p-6 md:p-8 prose-sg"><h2>${esc(cat.name)} Gutscheine: Das sollten Sie wissen</h2>${safeHtml(cat.text_lang)}</section>` : ''}
<section class="mt-12"><h2 class="text-xl font-bold text-gray-900 mb-4">Weitere Kategorien</h2><div class="flex flex-wrap gap-2">${categories.filter((c) => c.slug !== cat.slug).map((c) => `<a href="/kategorie/${esc(c.slug)}/" class="inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-white border border-gray-200 text-sm font-medium text-gray-700 hover:border-green-500 hover:text-green-700">${icon(categoryIcon(c.icon), 'w-4 h-4')}${esc(c.name)}</a>`).join('')}</div></section></div>
<aside class="space-y-6">${cat.intro_kurz ? `<div class="rounded-xl bg-white border border-gray-200 p-5"><h2 class="font-bold text-gray-900">Über ${esc(cat.name)}</h2><p class="mt-2 text-sm text-gray-600">${esc(cat.intro_kurz)}</p></div>` : ''}
<div class="rounded-xl bg-white border border-gray-200 p-5"><h2 class="font-bold text-gray-900 mb-3">Top Shops für ${esc(cat.name)}</h2><ul class="space-y-2">${topShops.map((s) => `<li><a href="/shop/${esc(s.slug)}/" class="flex items-center gap-3 rounded-lg p-2 hover:bg-gray-50"><span class="w-[72px] h-9 border border-gray-100 rounded-md p-1 bg-white shrink-0">${shopLogo(s)}</span><span class="flex-1 min-w-0"><span class="block text-sm font-semibold text-gray-900 truncate">${esc(s.name)}</span><span class="block text-xs text-gray-500">${s.coupons.length} Deals</span></span></a></li>`).join('')}</ul></div></aside></div></div></div>`
  };
}

const MIN_VOTES = 5;
const stars = (rating) => { const r = Math.round(Number(rating || 0)); return [1, 2, 3, 4, 5].map((i) => `<button type="button" data-rate="${i}" class="${i <= r ? 'text-yellow-400' : 'text-gray-300'} hover:scale-110 transition" aria-label="${i} von 5 Sternen">${icon('star', `w-5 h-5 ${i <= r ? 'fill-yellow-400' : ''}`)}</button>`).join(''); };

export function renderShop(shop, data) {
  const path = `/shop/${shop.slug}/`;
  const crumbs = [['Home', '/'], ['Shops', '/alle-shops/'], [shop.name, path]];
  const n = shop.coupons.length;
  const max = maxDiscount(shop.coupons);
  const lastUpdate = shop.coupons.reduce((m, c) => Math.max(m, Date.parse(c.updated_at || c.created_at || 0) || 0), Date.parse(shop.updated_at || 0) || 0) || Date.now();
  const votes = Number(shop.review_count || 0);
  const rating = votes >= MIN_VOTES ? Number(shop.rating || 0) : 0;
  const similar = data.shops.filter((s) => s.id !== shop.id && s.coupons.length && s.standard_kategorien.some((k) => shop.standard_kategorien.includes(k))).sort((a, b) => b.coupons.length - a.coupons.length).slice(0, 6);
  const advantage = shopAdvantage(shop.coupons);
  const description = `${shop.name} Gutscheine: ${n} aktuelle Angebote${advantage ? `, darunter ${advantage}` : ''}. Für die Schweiz aktualisiert, zuletzt am ${dateLong(lastUpdate)}.`;
  const jsonLd = [
    { '@context': 'https://schema.org', '@type': 'CollectionPage', '@id': `${SITE()}${path}#webpage`, url: `${SITE()}${path}`, name: `${shop.name} Gutscheine & Rabattcodes`, inLanguage: 'de-CH', isPartOf: { '@id': `${SITE()}/#website` }, dateModified: new Date(lastUpdate).toISOString(), ...(n ? { mainEntity: offerListLd(`Aktuelle ${shop.name} Gutscheine`, `${SITE()}${path}`, shop.coupons) } : {}) },
    breadcrumbLd(crumbs)
  ];
  if (shop.faq.length) jsonLd.push({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: shop.faq.map((f) => ({ '@type': 'Question', name: f.frage, acceptedAnswer: { '@type': 'Answer', text: stripTags(f.antwort) } })) });
  if (votes >= MIN_VOTES && rating) jsonLd.push({ '@context': 'https://schema.org', '@type': 'Organization', name: shop.name, url: shop.url || undefined, aggregateRating: { '@type': 'AggregateRating', ratingValue: rating.toFixed(1), reviewCount: votes, bestRating: 5, worstRating: 1 } });
  const cards = shop.coupons.map((c) => couponCard(c, { tall: false }));
  if (cards.length > 5) cards.splice(5, 0, `<div class="sm:col-span-2">${codeAlarm(shop)}</div>`);
  const tile = (bg, ic, big, small) => `<div class="rounded-xl ${bg} p-4 flex items-start gap-3">${ic}<div><p class="text-xl font-bold text-gray-900 leading-none">${big}</p><p class="mt-1 text-xs text-gray-500">${small}</p></div></div>`;
  return {
    title: `${shop.name} Gutschein ${monthYear()}: ${advantage || (n ? `${n} Angebote` : 'aktuelle Aktionen')}`,
    description, path, jsonLd, noindex: n === 0,
    content: `<div class="bg-gray-50"><div class="${container} py-8">${breadcrumbs(crumbs)}
<section class="rounded-2xl bg-white border border-gray-200 p-5 md:p-8 shadow-sm"><div class="flex flex-col sm:flex-row gap-5 sm:items-center"><div class="w-48 h-20 md:w-60 md:h-24 border border-gray-100 rounded-xl p-3 bg-white shadow-sm shrink-0">${shopLogo(shop, '', true)}</div><div class="min-w-0"><div class="flex flex-wrap items-center gap-3"><h1 class="text-2xl md:text-3xl font-black tracking-tight text-gray-900">${esc(shop.name)} Gutscheine &amp; Rabattcodes</h1><span class="inline-flex items-center gap-1 text-xs font-semibold text-green-700 bg-green-50 border border-green-200 rounded-full px-2 py-0.5">${icon('badge-check', 'w-3.5 h-3.5')} Aktualisiert</span></div>
<div class="js-rating mt-2 inline-flex items-center gap-2 bg-yellow-50 rounded-lg px-2 py-1" data-shop="${esc(shop.id)}"><div class="flex">${stars(rating)}</div><span class="js-rating-value font-bold text-gray-900">${rating ? rating.toFixed(1) : ''}</span><span class="js-rating-votes text-sm text-gray-500">${rating ? `(${votes} Stimmen)` : 'Noch keine Bewertung – jetzt bewerten'}</span></div><p class="js-rating-msg text-xs text-gray-500 mt-1" aria-live="polite"></p></div></div>
<div class="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-3">${tile('bg-green-50', icon('circle-check', 'w-5 h-5 text-green-600 mt-0.5'), n, 'aktive Angebote')}${tile('bg-orange-50', icon('sparkle', 'w-5 h-5 text-orange-500 mt-0.5'), max ? `${max}%` : '–', 'höchster Rabatt')}${tile('bg-gray-50', icon('calendar', 'w-5 h-5 text-gray-500 mt-0.5'), dateLong(lastUpdate), 'zuletzt aktualisiert')}${tile('bg-yellow-50', icon('star', 'w-5 h-5 text-yellow-500 mt-0.5'), rating ? rating.toFixed(1) : '–', rating ? `${votes} Stimmen` : 'noch zu wenige Stimmen')}</div>${bfLink()}</section>
<div class="mt-8 grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-8"><div>
<section data-list><h2 class="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">${icon('sparkles', 'w-5 h-5 text-green-600')}Aktuelle ${esc(shop.name)} Gutscheine</h2>${sortBar(n)}${n ? `<div class="coupon-grid grid grid-cols-1 sm:grid-cols-2 gap-5">${cards.join('')}</div>` : `<div class="p-6 rounded-xl bg-white border border-gray-200"><p class="font-semibold text-gray-900">Im Moment gibt es keine aktiven ${esc(shop.name)} Gutscheine.</p><p class="mt-1 text-gray-600">Aktivieren Sie den Code-Alarm, dann melden wir uns, sobald es neue Codes gibt.${similar.length ? ' Bis dahin finden Sie hier aktuelle Angebote ähnlicher Shops:' : ''}</p>${similar.length ? `<div class="mt-5 grid grid-cols-2 sm:grid-cols-3 gap-4">${similar.map((s) => shopTile(s)).join('')}</div>` : `<a href="/top-deals/" class="btn-primary mt-5">Zu den Top-Deals</a>`}</div>`}</section>
${shop.einloese_anleitung ? `<section class="mt-10 rounded-xl bg-white border border-gray-200 p-6 md:p-8 prose-sg"><h2>So lösen Sie einen ${esc(shop.name)} Gutschein ein</h2>${safeHtml(shop.einloese_anleitung)}</section>` : ''}
${shop.beschreibung_lang || shop.ratgeber_text ? `<section class="mt-8 rounded-xl bg-white border border-gray-200 p-6 md:p-8 prose-sg">${shop.beschreibung_lang ? `<h2>Über ${esc(shop.name)}</h2>${safeHtml(shop.beschreibung_lang)}` : ''}${shop.ratgeber_text ? safeHtml(shop.ratgeber_text) : ''}</section>` : ''}
</div><aside class="space-y-6">
${shop.beschreibung_kurz ? `<div class="rounded-xl bg-white border border-gray-200 p-5"><h2 class="font-bold text-gray-900">Kurzbeschreibung</h2><p class="mt-2 text-sm text-gray-600 leading-relaxed">${esc(shop.beschreibung_kurz)}</p></div>` : ''}
${codeAlarm(shop, true)}
${shop.wichtige_links.length ? `<div class="rounded-xl bg-white border border-gray-200 p-5"><h2 class="font-bold text-gray-900 mb-2">Wichtige Links</h2><ul class="space-y-1">${shop.wichtige_links.map((l) => `<li><a href="${esc(l.url)}" target="_blank" rel="nofollow sponsored noopener" class="flex items-center justify-between gap-2 text-sm text-gray-700 hover:text-green-700 py-1.5">${esc(l.label)}${icon('external-link', 'w-3.5 h-3.5 text-gray-400 shrink-0')}</a></li>`).join('')}</ul></div>` : ''}
${shop.faq.length ? `<div class="rounded-xl bg-white border border-gray-200 p-5"><h2 class="font-bold text-gray-900 mb-2">Häufige Fragen zu ${esc(shop.name)} Gutscheinen</h2>${shop.faq.map((f, i) => `<details class="border-b border-gray-100 last:border-0 py-2"${i === 0 ? ' open' : ''}><summary class="cursor-pointer text-sm font-semibold text-gray-900">${esc(f.frage)}</summary><p class="mt-2 text-sm text-gray-600">${esc(stripTags(f.antwort))}</p></details>`).join('')}</div>` : ''}
${isNovember() ? `<div class="rounded-xl bg-gray-900 text-gray-200 p-5"><h2 class="font-bold text-white">${esc(shop.name)} am Black Friday ${bfInfo().year}</h2><p class="mt-2 text-sm">${esc(shop.name)} führt aktuell ${n} aktive Angebote auf SwissGutscheine${max ? `, das höchste davon mit ${max}%` : ''}. Black Friday ist ${bfInfo().year} am ${esc(bfInfo().content.termine[2][1])}; die Black Week läuft ab dem ${bfInfo().weekStart}. November.</p><a href="/black-friday/" class="mt-3 inline-block text-sm font-semibold text-green-400 hover:underline">Alle Black-Friday-Termine und Angebote</a></div>` : ''}
${similar.length ? `<div class="rounded-xl bg-white border border-gray-200 p-5"><h2 class="text-xs font-bold uppercase tracking-wide text-gray-500 mb-3">Ähnliche Shops</h2><ul class="space-y-1">${similar.map((s) => `<li><a href="/shop/${esc(s.slug)}/" class="flex items-center gap-3 rounded-lg p-2 hover:bg-gray-50"><span class="w-[72px] h-9 border border-gray-100 rounded-md p-1 bg-white shrink-0">${shopLogo(s)}</span><span class="flex-1 text-sm font-semibold text-gray-900 truncate">${esc(s.name)}</span><span class="text-xs text-gray-500">${s.coupons.length} Deals</span></a></li>`).join('')}</ul></div>` : ''}
</aside></div></div></div>`
  };
}

export function renderDeal(c, data) {
  const shop = data.shops.find((s) => s.id === c.shop_id);
  const path = `/deal/${c.slug}/`;
  const crumbs = [['Home', '/'], ['Shops', '/alle-shops/'], [shop.name, `/shop/${shop.slug}/`], [c.titel, path]];
  const more = shop.coupons.filter((x) => x.id !== c.id).slice(0, 4);
  const cats = data.categories.filter((k) => (c.kategorien || []).includes(k.slug));
  const code = isCode(c);
  return {
    title: `${shop.name} ${code ? 'Gutscheincode' : 'Angebot'}: ${truncate(c.titel, 70)}`,
    description: truncate(`${c.titel} bei ${shop.name}. ${stripTags(c.beschreibung || '')}`, 158),
    path, noindex: true, jsonLd: [breadcrumbLd(crumbs), { "@context": "https://schema.org", ...offerLd(c, shop) }],
    content: `<div class="bg-gray-50"><div class="max-w-3xl mx-auto px-4 py-8">${breadcrumbs(crumbs)}
<article class="rounded-2xl bg-white border border-gray-200 shadow-sm p-6 md:p-10 text-center"><a href="/shop/${esc(shop.slug)}/" class="inline-block w-48 h-20 rounded-xl border border-gray-100 p-3 shadow-sm bg-white">${shopLogo(shop, '', true)}</a>
<h1 class="mt-4 text-2xl md:text-3xl font-black tracking-tight text-gray-900">${esc(c.titel)}</h1>${c.beschreibung ? `<p class="mt-3 text-gray-600 max-w-xl mx-auto">${esc(c.beschreibung)}</p>` : ''}
${code ? `<div class="mt-6 max-w-sm mx-auto rounded-xl bg-gray-50 border border-gray-200 p-5"><p class="text-xs font-semibold text-gray-500 uppercase tracking-wide">Gutscheincode</p><button type="button" data-copy="${esc(c.code)}" data-go="${esc(c.id)}" class="mt-2 inline-flex px-4 py-2 border-2 border-dashed border-green-500 bg-green-50 rounded-lg text-2xl font-mono font-bold text-green-800 tracking-wider">${esc(c.code)}</button><p class="js-copy-msg mt-2 text-[11px] text-gray-400" aria-live="polite">Klicken zum Kopieren &amp; Shop öffnen</p></div>
<button type="button" data-copy="${esc(c.code)}" data-go="${esc(c.id)}" class="mt-6 btn-primary h-12 px-8">Code kopieren und zu ${esc(shop.name)} ${icon('external-link', 'w-4 h-4')}</button>`
    : `<a href="/go/${esc(c.id)}" target="_blank" rel="nofollow sponsored noopener" class="mt-8 btn-primary h-12 px-8">Zum Angebot bei ${esc(shop.name)} ${icon('external-link', 'w-4 h-4')}</a>`}
<div class="mt-6 flex flex-wrap justify-center gap-x-5 gap-y-1 text-sm text-gray-500"><span class="inline-flex items-center gap-1">${icon('calendar', 'w-4 h-4')}Gültig bis: ${c.enddatum ? dateLong(c.enddatum) : 'auf Widerruf'}</span>${checked(c)}</div>
<a href="${esc(reportHref({ ...c, shop }))}" class="mt-4 inline-flex items-center gap-1 text-xs text-gray-400 hover:text-gray-600 hover:underline">${icon('flag', 'w-3 h-3')} Code nicht funktioniert? Melden Sie es uns.</a></article>
${more.length ? `<section class="mt-10"><div class="flex items-end justify-between mb-4"><h2 class="text-xl font-bold text-gray-900">Mehr von ${esc(shop.name)}</h2><a href="/shop/${esc(shop.slug)}/" class="text-sm font-semibold text-green-600 hover:underline">Alle anzeigen</a></div><div class="grid grid-cols-1 sm:grid-cols-2 gap-5">${more.map((x) => couponCard(x, { tall: false })).join('')}</div></section>` : ''}
${cats.length ? `<section class="mt-10"><h2 class="text-xl font-bold text-gray-900 mb-3">Mehr Gutscheine nach Kategorie</h2><div class="flex flex-wrap gap-2">${cats.map((k) => `<a href="/kategorie/${esc(k.slug)}/" class="px-3 py-2 rounded-full bg-white border border-gray-200 text-sm font-medium text-gray-700 hover:border-green-500 hover:text-green-700">Mehr ${esc(k.name)} Gutscheine</a>`).join('')}</div></section>` : ''}
</div></div>`
  };
}

export function renderSearch(query, shops, coupons, fuzzy = false) {
  return {
    title: query ? `Suche: ${query} | SwissGutscheine` : 'Gutscheine suchen | SwissGutscheine',
    description: 'Suche nach Schweizer Onlineshops und passenden Gutscheinen.', path: '/suche/', noindex: true,
    content: `<div class="bg-gray-50"><div class="${container} py-10"><h1 class="text-3xl font-black tracking-tight text-gray-900">${query ? `Ergebnisse für «${esc(query)}»` : 'Gutscheine suchen'}</h1>
<form action="/suche/" method="get" role="search" class="mt-5 max-w-xl flex gap-2"><label class="sr-only" for="q-page">Suchbegriff</label><input id="q-page" name="q" type="search" value="${esc(query)}" class="flex-1 h-11 rounded-full border border-gray-300 px-5 focus:outline-none focus:ring-2 focus:ring-green-500"><button class="h-11 px-6 rounded-full bg-green-600 text-white font-bold hover:bg-green-700">Suchen</button></form>
${fuzzy ? `<p class="mt-6 rounded-lg bg-yellow-50 border border-yellow-200 px-4 py-3 text-gray-700">Keine exakten Treffer für «${esc(query)}». Meinten Sie ${shops.slice(0, 3).map((s) => `<a class="font-semibold text-green-700 hover:underline" href="/shop/${esc(s.slug)}/">${esc(s.name)}</a>`).join(', ')}?</p>` : ''}
${query ? `<section class="mt-10"><h2 class="text-xl font-bold text-gray-900 mb-4">${shops.length} Shops</h2>${shops.length ? shopGrid(shops.slice(0, 24)) : '<p class="text-gray-500">Keine passenden Shops gefunden.</p>'}</section><section class="mt-10"><h2 class="text-xl font-bold text-gray-900 mb-4">${coupons.length} Angebote</h2>${couponGrid(coupons.slice(0, 40))}</section>` : ''}</div></div>`
  };
}

export function renderMerkliste() {
  return {
    title: 'Merkliste | SwissGutscheine', description: 'Ihre gemerkten Gutscheine und Angebote.', path: '/merkliste/', noindex: true,
    content: `<div class="bg-gray-50"><div class="${container} py-10">${breadcrumbs([['Home', '/'], ['Merkliste', '/merkliste/']])}<h1 class="text-3xl md:text-4xl font-black tracking-tight text-gray-900">Merkliste</h1><p class="mt-2 text-gray-600">Ihre gemerkten Gutscheine. Die Liste wird nur in diesem Browser gespeichert.</p><div class="js-merkliste mt-8"><p class="p-6 rounded-xl bg-white border border-gray-200 text-gray-500">Lade Merkliste…</p></div></div></div>`
  };
}

const staticShell = (crumbLabel, path, inner) => `<div class="bg-gray-50"><div class="max-w-4xl mx-auto px-4 py-10">${breadcrumbs([['Home', '/'], [crumbLabel, path]])}<div class="rounded-2xl bg-white border border-gray-200 p-6 md:p-10">${inner}</div></div></div>`;

export function renderFaq() {
  const faq = content.faq;
  return {
    title: 'Gutschein-FAQ: Codes einlösen & kombinieren',
    description: 'Warum funktioniert ein Code nicht, lassen sich Gutscheine kombinieren, sind die Rabatte kostenlos? Antworten auf die häufigsten Fragen.',
    path: '/faq/', jsonLd: [breadcrumbLd([['Home', '/'], ['FAQ', '/faq/']]), { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }],
    content: staticShell('FAQ', '/faq/', `<h1 class="text-3xl md:text-4xl font-black tracking-tight text-gray-900">Häufig gestellte Fragen</h1><p class="mt-2 text-gray-600">Alles was Sie über das Sparen mit Gutscheinen wissen müssen.</p>
<div class="mt-8 space-y-3">${faq.map(([q, a]) => `<details class="group rounded-xl border border-gray-200 p-4 open:bg-gray-50"><summary class="cursor-pointer font-semibold text-gray-900 flex items-center justify-between gap-4">${esc(q)}<span class="text-green-600 group-open:rotate-90 transition">${icon('chevron-right', 'w-4 h-4')}</span></summary><p class="mt-3 text-gray-600 leading-relaxed">${esc(a)}</p></details>`).join('')}</div>
<article class="mt-10 prose-sg"><h2>Wissenswertes über Gutscheinportale</h2><p>Gutscheinportale dienen als Vermittler zwischen Onlineshops und Konsumenten. Unser Ziel ist es, den Einkaufsprozess transparenter und günstiger zu gestalten. Durch Kooperationen mit Händlern erhalten wir Zugang zu Aktionen, die wir als Rabatte an unsere Nutzer weitergeben.</p><h3>Qualitätssicherung</h3><p>Ein Code ist nur dann gut, wenn er funktioniert. Die meisten Angebote übernehmen wir automatisch aus den Partnernetzwerken, kontrollieren sie stichprobenartig und wählen die Top-Deals von Hand aus. Ob ein Code im Einzelfall greift, sehen Sie aber immer erst im Warenkorb des Shops.</p><p>Wie die Angebote auf SwissGutscheine entstehen, erklären wir unter <a href="/ueber-uns/">Über uns</a>.</p></article>`)
  };
}

// R4: Redaktionsbox. Platzhalter-Angaben erscheinen nie auf einer indexierbaren (Live-)Website.
function redaktionBox() {
  const r = content.redaktion;
  if (!r || (r.platzhalter && process.env.ALLOW_INDEXING === 'true')) return '';
  return `<h2>Redaktion</h2></div><div class="mt-2 flex flex-col sm:flex-row gap-5 items-start rounded-xl border border-gray-200 bg-gray-50 p-5"><img src="${esc(r.bild)}" alt="${esc(r.name)}" width="96" height="96" class="w-24 h-24 rounded-full object-cover shrink-0" loading="lazy"><div><p class="text-lg font-bold text-gray-900">${esc(r.name)}</p><p class="text-sm font-semibold text-green-700">${esc(r.rolle)}</p>${r.text.map((t) => `<p class="mt-2 text-sm text-gray-700 leading-relaxed">${esc(t).replace('Impressum', '<a href="/impressum/" class="text-green-600 font-semibold hover:underline">Impressum</a>')}</p>`).join('')}</div></div><div class="prose-sg mt-6">`;
}

export function renderUeberUns(stats) {
  const r = content.redaktion;
  const person = r && !r.platzhalter ? [{ '@context': 'https://schema.org', '@type': 'Person', name: r.name, jobTitle: r.rolle, image: `${SITE()}${r.bild}`, worksFor: { '@type': 'Organization', name: 'SwissGutscheine', url: `${SITE()}/` } }] : [];
  return {
    title: 'Über SwissGutscheine: So entstehen unsere Angebote',
    description: 'So entstehen die Angebote auf SwissGutscheine: automatischer Import aus Partnernetzwerken, Stichproben, handverlesene Top-Deals – und unsere Finanzierung.',
    path: '/ueber-uns/', jsonLd: [breadcrumbLd([['Home', '/'], ['Über uns', '/ueber-uns/']]), ...person],
    content: staticShell('Über uns', '/ueber-uns/', `<h1 class="text-3xl md:text-4xl font-black tracking-tight text-gray-900">Über SwissGutscheine</h1><p class="mt-2 text-sm text-gray-500">Zuletzt aktualisiert am ${dateLong(Date.now())}</p><div class="mt-6 prose-sg">${content.ueberUns}
${redaktionBox()}<h2>Zahlen zur Website</h2></div><div class="grid grid-cols-3 gap-3 mt-2">${[[stats.shops, 'Onlineshops'], [stats.coupons, 'aktive Angebote'], [stats.codes, 'davon mit Gutscheincode']].map(([v, l]) => `<div class="rounded-xl bg-green-50 p-4 text-center"><p class="text-2xl md:text-3xl font-black text-green-700">${v}</p><p class="text-xs text-gray-600 mt-1">${l}</p></div>`).join('')}</div><div class="prose-sg mt-4"><p class="text-sm text-gray-500">Stand: ${dateLong(Date.now())}. Die Angebote werden mehrmals täglich abgeglichen.</p><p>Weiter geht es bei den <a href="/top-deals/">Top-Deals</a>, in der Übersicht <a href="/alle-shops/">aller Shops</a> oder in den <a href="/faq/">häufigen Fragen</a>.</p></div>`)
  };
}

export function renderLegal(kind) {
  const map = { impressum: ['Impressum', 'Impressum von SwissGutscheine.', content.impressum, 'Impressum | SwissGutscheine'], datenschutz: ['Datenschutzerklärung', 'Datenschutzerklärung von SwissGutscheine.', content.datenschutz, 'Datenschutzerklärung | SwissGutscheine'] };
  const [h1, description, html, title] = map[kind];
  return { title, description, path: `/${kind}/`, content: staticShell(kind === 'impressum' ? 'Impressum' : 'Datenschutz', `/${kind}/`, `<h1 class="text-3xl md:text-4xl font-black tracking-tight text-gray-900 mb-6">${h1}</h1><div class="prose-sg">${html}</div>`) };
}

export function renderBlackFriday(data) {
  const info = bfInfo();
  const bf = info.content;
  const year = info.year;
  const re = /black|cyber|singles day/i;
  const deals = data.coupons.filter((c) => re.test(`${c.titel} ${c.beschreibung || ''}`));
  const cyber = deals.filter((c) => /cyber|weekend|black week/i.test(c.titel)).slice(0, 5);
  const bySlug = new Map(data.shops.map((s) => [s.slug, s]));
  const popular = [...data.shops].sort((a, b) => b.coupons.length - a.coupons.length).slice(0, 12);
  const crumbs = [['Home', '/'], ['Black Friday', '/black-friday/']];
  const nowMs = Date.now();
  const daysLeft = Math.ceil((info.bfAt - nowMs) / DAY);
  const status = nowMs < info.weekAt ? `Noch ${daysLeft} ${daysLeft === 1 ? 'Tag' : 'Tage'} bis Black Friday` : nowMs < info.bfAt ? 'Black Week läuft' : nowMs < info.endAt ? 'Black Friday läuft' : 'Black Friday vorbei';
  return {
    title: `Black Friday Schweiz ${year}: Deals & Rabattcodes`,
    description: `Black Friday Schweiz ${year} am ${info.day}. Nov.: Black Week, Cyber Monday, Termine und aktuelle Rabattcodes nach Themen – Handy, TV, Haushalt, Möbel, Mode, Reisen.`,
    path: '/black-friday/',
    jsonLd: [breadcrumbLd(crumbs), { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: bf.faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }],
    content: `<div class="bg-gray-900 text-white"><div class="${container} py-12">${breadcrumbs(crumbs).replace('text-gray-500', 'text-gray-400').replace('text-gray-900 font-medium', 'text-white font-medium')}<h1 class="text-4xl md:text-5xl font-black tracking-tight">Black Friday Schweiz ${year}</h1><p class="mt-2 text-sm text-gray-400">Zuletzt aktualisiert am ${dateLong(Date.now())}</p><div class="mt-5 flex flex-wrap gap-3"><span class="inline-flex items-center gap-1.5 rounded-full bg-green-600 px-3 py-1 text-sm font-bold">${icon('timer', 'w-4 h-4')}${status}</span><span class="inline-flex items-center rounded-full bg-white/10 px-3 py-1 text-sm font-semibold">${deals.length} aktuelle Angebote</span></div></div></div>
<div class="bg-gray-50"><div class="${container} py-10 space-y-12">
<section class="max-w-2xl"><h2 class="${h2cls} mb-4">Die Termine ${year} im Überblick</h2><div class="rounded-xl bg-white border border-gray-200 overflow-hidden"><table class="w-full text-left text-sm"><thead class="bg-gray-50 text-gray-500"><tr><th scope="col" class="px-4 py-3 font-semibold">Aktionstag</th><th scope="col" class="px-4 py-3 font-semibold">Datum</th></tr></thead><tbody>${bf.termine.map(([t, d]) => `<tr class="border-t border-gray-100"><th scope="row" class="px-4 py-3 font-semibold text-gray-900">${esc(t)}</th><td class="px-4 py-3 text-gray-700">${esc(d)}</td></tr>`).join('')}</tbody></table></div></section>
<section data-list><h2 class="${h2cls} mb-4">Aktuelle Black-Friday-Angebote</h2>${sortBar(deals.length, true)}${couponGrid(deals)}</section>
<section class="max-w-4xl"><h2 class="${h2cls}">Angebote nach Themen</h2><p class="mt-3 text-gray-700">Damit Sie am Black Friday gezielt finden, was Sie suchen, haben wir die aktuellen Angebote Schweizer Shops nach Themen geordnet – von Handys über Fernseher und Haushaltsgeräte bis zu Möbeln, Mode, Reisen und Beauty.</p>
<div class="mt-6 grid md:grid-cols-2 gap-5">${bf.themen.map(([h, t, slugs]) => { const links = slugs.map((s) => bySlug.get(s)).filter(Boolean); return `<div class="rounded-xl bg-white border border-gray-200 p-5"><h3 class="font-bold text-gray-900">${esc(h)}</h3><p class="mt-2 text-sm text-gray-600 leading-relaxed">${esc(t)}</p>${links.length ? `<p class="mt-3 text-sm"><span class="text-gray-500">Angebote auf SwissGutscheine:</span> ${links.map((s) => `<a href="/shop/${esc(s.slug)}/" class="text-green-600 font-medium hover:underline">${esc(s.name)}</a>`).join(', ')}</p>` : ''}</div>`; }).join('')}</div></section>
<section><h2 class="${h2cls}">Cyber Monday Schweiz ${year}</h2><p class="mt-3 text-gray-700 max-w-4xl">${esc(bf.cyber)}</p>${cyber.length ? `<div class="mt-6">${couponGrid(cyber, 'sm:grid-cols-2 lg:grid-cols-5')}</div>` : ''}</section>
<section><h2 class="${h2cls} mb-6">Shops auf SwissGutscheine</h2>${shopGrid(popular)}</section>
<section class="max-w-4xl rounded-2xl bg-white border border-gray-200 p-6 md:p-10 prose-sg"><h2>Wann ist Black Friday ${year} in der Schweiz?</h2><p>${esc(bf.wann)}</p><h2>So bereiten Sie sich vor</h2><ol>${bf.vorbereiten.map((t) => `<li>${esc(t)}</li>`).join('')}</ol><h2>Rückgabe und Umtausch in der Schweiz</h2><p>${esc(bf.rueckgabe)}</p></section>
<section class="max-w-4xl"><h2 class="${h2cls} mb-4">Häufige Fragen zum Black Friday in der Schweiz</h2><div class="space-y-3">${bf.faq.map(([q, a]) => `<details class="group rounded-xl bg-white border border-gray-200 p-4"><summary class="cursor-pointer font-semibold text-gray-900 flex items-center justify-between gap-4">${esc(q)}<span class="text-green-600 group-open:rotate-90 transition">${icon('chevron-right', 'w-4 h-4')}</span></summary><p class="mt-3 text-gray-600">${esc(a)}</p></details>`).join('')}</div></section>
<p class="text-gray-700">Ausserhalb der Black-Friday-Woche lohnt sich ein Blick auf unsere <a href="/top-deals/" class="text-green-600 font-medium hover:underline">Top-Deals</a>, die <a href="/neue-gutscheine/" class="text-green-600 font-medium hover:underline">neuesten Gutscheine</a> und die Übersicht <a href="/alle-shops/" class="text-green-600 font-medium hover:underline">aller Schweizer Shops</a>.</p>
</div></div>`
  };
}

export function render404() {
  return { title: 'Seite nicht gefunden | SwissGutscheine', description: 'Die angeforderte Seite existiert nicht.', path: '/404/', noindex: true, content: `<div class="max-w-xl mx-auto px-4 py-24 text-center"><p class="text-sm font-bold text-green-600 uppercase tracking-widest">404</p><h1 class="mt-2 text-3xl md:text-4xl font-black text-gray-900">Diese Seite wurde nicht gefunden</h1><p class="mt-3 text-gray-600">Die angeforderte Seite existiert nicht oder das Angebot ist abgelaufen.</p><div class="mt-8 flex justify-center gap-3"><a class="btn-primary" href="/">Zur Startseite</a><a class="btn-outline" href="/alle-shops/">Alle Shops</a></div></div>` };
}
