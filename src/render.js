const SITE = () => (process.env.SITE_URL || 'https://swissgutscheine.ch').replace(/\/$/, '');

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
const truncate = (text, max) => (text.length > max ? `${text.slice(0, max - 1).replace(/\s+\S*$/, '')} …` : text);
const year = () => new Date().getFullYear();
const monthYear = () => new Date().toLocaleDateString('de-CH', { month: 'long', year: 'numeric' });
const formatDate = (iso) => new Date(iso).toLocaleDateString('de-CH', { day: '2-digit', month: '2-digit', year: 'numeric' });

const logo = (shop, size = 56) => shop.logo
  ? `<img class="logo" src="${esc(shop.logo)}" alt="${esc(shop.name)} Logo" width="${size}" height="${size}" loading="lazy" decoding="async">`
  : `<span class="logo logo--text" style="width:${size}px;height:${size}px" aria-hidden="true">${esc(shop.name.slice(0, 2).toUpperCase())}</span>`;

const badge = (coupon) => {
  if (coupon.discount_amount) return esc(coupon.discount_amount);
  if (coupon.rabatt_art === 'free_shipping') return 'Gratis Versand';
  return coupon.typ === 'code' ? 'Code' : 'Deal';
};

function couponCard(coupon, { showShop = false } = {}) {
  const link = coupon.affiliate_link || '#';
  const isCode = coupon.typ === 'code' && coupon.code;
  const action = isCode
    ? `<button class="button reveal" type="button" data-code="${esc(coupon.code)}" data-href="${esc(link)}">Code anzeigen</button>`
    : `<a class="button" href="${esc(link)}" target="_blank" rel="sponsored noopener">Zum Angebot</a>`;
  const meta = [
    coupon.typ === 'code' ? 'Gutscheincode' : coupon.typ === 'offer' ? 'Angebot' : 'Aktion',
    coupon.enddatum ? `gültig bis ${formatDate(coupon.enddatum)}` : 'unbefristet',
    coupon.erfolgsrate ? `${coupon.erfolgsrate} % Erfolgsrate` : ''
  ].filter(Boolean).join(' · ');
  return `<article class="coupon${coupon.is_top_deal ? ' coupon--top' : ''}">
<div class="coupon__badge">${badge(coupon)}</div>
<div class="coupon__body">${showShop && coupon.shop ? `<a class="coupon__shop" href="/shop/${esc(coupon.shop.slug)}">${esc(coupon.shop.name)}</a>` : ''}<h3>${esc(coupon.titel)}</h3>${coupon.beschreibung ? `<p>${esc(truncate(coupon.beschreibung, 220))}</p>` : ''}<p class="coupon__meta">${esc(meta)}</p></div>
<div class="coupon__action">${action}</div></article>`;
}

const shopCard = (shop) => `<article class="shop-card"><a class="shop-card__link" href="/shop/${esc(shop.slug)}">${logo(shop, 48)}<span><strong>${esc(shop.name)}</strong><small>${shop.coupons.length} ${shop.coupons.length === 1 ? 'Angebot' : 'Angebote'}</small></span></a><button class="favorite" type="button" data-favorite="${esc(shop.slug)}" aria-label="${esc(shop.name)} merken" aria-pressed="false">♡</button></article>`;
const shopGrid = (shops) => (shops.length ? `<div class="shop-grid">${shops.map(shopCard).join('')}</div>` : '<p class="empty">Keine passenden Shops gefunden.</p>');
const categoryChips = (cats) => `<div class="chips">${cats.map((c) => `<a class="chip" href="/kategorie/${esc(c.slug)}">${esc(c.name)} <small>${c.shops.length}</small></a>`).join('')}</div>`;
const breadcrumbs = (items) => `<nav class="crumbs" aria-label="Brotkrumen">${items.map(([label, href], i) => (i < items.length - 1 ? `<a href="${href}">${esc(label)}</a> <span aria-hidden="true">›</span> ` : `<span aria-current="page">${esc(label)}</span>`)).join('')}</nav>`;
const breadcrumbLd = (items) => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: items.map(([name, href], i) => ({ '@type': 'ListItem', position: i + 1, name, item: `${SITE()}${href}` })) });

export function renderLayout({ title, description, path, content, jsonLd = [], noindex = false }) {
  const site = SITE();
  const canonical = `${site}${path === '/' ? '/' : path}`;
  const ga = process.env.GA4_ID;
  const ld = jsonLd.map((obj) => `<script type="application/ld+json">${JSON.stringify(obj).replace(/</g, '\\u003c')}</script>`).join('');
  return `<!doctype html><html lang="de-CH"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(description)}"><link rel="canonical" href="${esc(canonical)}">${noindex ? '<meta name="robots" content="noindex,follow">' : ''}
<meta property="og:type" content="website"><meta property="og:site_name" content="SwissGutscheine"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta property="og:url" content="${esc(canonical)}"><meta property="og:image" content="${site}/og-default.png"><meta property="og:locale" content="de_CH"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="stylesheet" href="/styles.css">${ld}
${ga ? `<script async src="https://www.googletagmanager.com/gtag/js?id=${esc(ga)}"></script><script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${esc(ga)}',{anonymize_ip:true});</script>` : ''}
</head><body><a class="skip" href="#inhalt">Zum Inhalt springen</a>
<header class="site-header"><a class="brand" href="/" aria-label="SwissGutscheine Startseite">Swiss<span>Gutscheine</span></a><nav aria-label="Hauptnavigation"><a href="/"${path === '/' ? ' aria-current="page"' : ''}>Startseite</a><a href="/alle-shops"${path === '/alle-shops' ? ' aria-current="page"' : ''}>Alle Shops</a><a href="/kategorien"${path.startsWith('/kategorie') ? ' aria-current="page"' : ''}>Kategorien</a></nav>
<form class="search" action="/suche" method="get" role="search"><label class="sr-only" for="q">Shops suchen</label><input id="q" name="q" type="search" placeholder="Shop suchen" autocomplete="off"><button type="submit">Suchen</button></form></header>
<main id="inhalt">${content}</main>
<footer class="site-footer"><div><a class="brand" href="/">Swiss<span>Gutscheine</span></a><p>Aktuelle Gutscheine, Rabattcodes und Aktionen für Schweizer Online-Shops. Kostenlos und ohne Anmeldung.</p></div><nav aria-label="Fusszeile"><a href="/alle-shops">Alle Shops</a><a href="/kategorien">Kategorien</a><a href="/impressum">Impressum</a><a href="/datenschutz">Datenschutz</a></nav><p class="footnote">SwissGutscheine finanziert sich über Partnerlinks. Kaufst du über einen Link ein, erhalten wir eventuell eine Provision. Für dich bleibt der Preis gleich. © ${year()} SwissGutscheine</p></footer>
<script src="/app.js" defer></script></body></html>`;
}

export function renderHome({ shops, categories, topDeals }) {
  const popular = [...shops].sort((a, b) => b.coupons.length - a.coupons.length).slice(0, 12);
  const couponCount = shops.reduce((sum, s) => sum + s.coupons.length, 0);
  return {
    title: `Gutscheine & Rabattcodes Schweiz ${monthYear()} | SwissGutscheine`,
    description: `Aktuelle Gutscheincodes und Rabatte für ${shops.length} Schweizer Online-Shops: ${couponCount} geprüfte Angebote, kostenlos und ohne Anmeldung.`,
    path: '/',
    jsonLd: [
      { '@context': 'https://schema.org', '@type': 'WebSite', name: 'SwissGutscheine', url: `${SITE()}/`, inLanguage: 'de-CH', potentialAction: { '@type': 'SearchAction', target: `${SITE()}/suche?q={search_term_string}`, 'query-input': 'required name=search_term_string' } },
      { '@context': 'https://schema.org', '@type': 'Organization', name: 'SwissGutscheine', url: `${SITE()}/`, logo: `${SITE()}/favicon.svg` }
    ],
    content: `<section class="hero"><p class="eyebrow">Sparen in der Schweiz</p><h1>Gutscheine und Rabattcodes für Schweizer Shops</h1><p>${couponCount} aktuelle Angebote von ${shops.length} Shops, laufend geprüft. Kostenlos und ohne Anmeldung.</p><form class="hero-search" action="/suche" method="get" role="search"><label class="sr-only" for="hq">Nach Shop oder Kategorie suchen</label><input id="hq" name="q" type="search" placeholder="z. B. Fust, Manor, Reisen"><button class="button" type="submit">Gutschein finden</button></form></section>
<section class="section"><div class="section-heading"><div><p class="eyebrow">Top-Deals</p><h2>Die besten Angebote heute</h2></div></div><div class="coupon-list">${topDeals.map((c) => couponCard(c, { showShop: true })).join('')}</div></section>
<section class="section"><div class="section-heading"><div><p class="eyebrow">Beliebte Shops</p><h2>Shops mit den meisten Angeboten</h2></div><a href="/alle-shops">Alle ${shops.length} Shops</a></div>${shopGrid(popular)}</section>
<section class="section"><div class="section-heading"><div><p class="eyebrow">Kategorien</p><h2>Gutscheine nach Thema</h2></div><a href="/kategorien">Alle Kategorien</a></div>${categoryChips(categories)}</section>`
  };
}

export function renderAllShops(shops) {
  const groups = new Map();
  for (const shop of shops) {
    const first = shop.name.charAt(0).toUpperCase();
    const letter = /[A-ZÄÖÜ]/.test(first) ? first.normalize('NFD')[0] : '0-9';
    if (!groups.has(letter)) groups.set(letter, []);
    groups.get(letter).push(shop);
  }
  const letters = [...groups.keys()].sort((a, b) => (a === '0-9' ? -1 : b === '0-9' ? 1 : a.localeCompare(b)));
  const crumbs = [['Startseite', '/'], ['Alle Shops', '/alle-shops']];
  return {
    title: `Alle Shops von A bis Z: ${shops.length} Shops mit Gutscheinen | SwissGutscheine`,
    description: `Alle ${shops.length} Schweizer Online-Shops mit aktuellen Gutscheinen und Rabattcodes, alphabetisch sortiert.`,
    path: '/alle-shops',
    jsonLd: [breadcrumbLd(crumbs)],
    content: `<section class="page-heading">${breadcrumbs(crumbs)}<h1>Alle Shops von A bis Z</h1><p>${shops.length} Schweizer Online-Shops mit Gutscheinen und Aktionen.</p><nav class="az" aria-label="Buchstaben">${letters.map((l) => `<a href="#${l}">${l}</a>`).join('')}</nav></section>
${letters.map((l) => `<section class="section section--tight" id="${l}"><h2 class="letter">${l}</h2>${shopGrid(groups.get(l))}</section>`).join('')}`
  };
}

export function renderCategories(categories) {
  const crumbs = [['Startseite', '/'], ['Kategorien', '/kategorien']];
  return {
    title: 'Gutschein-Kategorien | SwissGutscheine',
    description: 'Gutscheine und Rabattcodes nach Kategorie: Mode, Technik, Haushalt, Reisen, Beauty und mehr.',
    path: '/kategorien',
    jsonLd: [breadcrumbLd(crumbs)],
    content: `<section class="page-heading">${breadcrumbs(crumbs)}<h1>Gutscheine nach Kategorie</h1></section><section class="section"><div class="cat-grid">${categories.map((c) => `<a class="cat-card" href="/kategorie/${esc(c.slug)}"><strong>${esc(c.name)}</strong><span>${esc(c.intro_kurz || '')}</span><small>${c.shops.length} Shops</small></a>`).join('')}</div></section>`
  };
}

export function renderCategory(cat) {
  const path = `/kategorie/${cat.slug}`;
  const crumbs = [['Startseite', '/'], ['Kategorien', '/kategorien'], [cat.name, path]];
  const coupons = cat.shops.flatMap((s) => s.coupons.slice(0, 2)).sort((a, b) => (b.is_top_deal - a.is_top_deal)).slice(0, 12);
  return {
    title: `${cat.name} Gutscheine & Rabattcodes ${monthYear()} | SwissGutscheine`,
    description: truncate(cat.intro_kurz || `Aktuelle ${cat.name} Gutscheine und Rabattcodes für Schweizer Shops.`, 158),
    path,
    jsonLd: [breadcrumbLd(crumbs)],
    content: `<section class="page-heading">${breadcrumbs(crumbs)}<h1>${esc(cat.name)} Gutscheine</h1>${cat.intro_kurz ? `<p>${esc(cat.intro_kurz)}</p>` : ''}</section>
<section class="section"><h2>Shops in ${esc(cat.name)}</h2>${shopGrid(cat.shops)}</section>
${coupons.length ? `<section class="section"><h2>Aktuelle Angebote in ${esc(cat.name)}</h2><div class="coupon-list">${coupons.map((c) => couponCard(c, { showShop: true })).join('')}</div></section>` : ''}
${cat.text_lang ? `<section class="section prose">${safeHtml(cat.text_lang)}</section>` : ''}`
  };
}

export function renderShop(shop, categories) {
  const path = `/shop/${shop.slug}`;
  const cats = categories.filter((c) => shop.standard_kategorien.includes(c.slug));
  const crumbs = [['Startseite', '/'], ...(cats[0] ? [[cats[0].name, `/kategorie/${cats[0].slug}`]] : []), [shop.name, path]];
  const n = shop.coupons.length;
  const best = shop.coupons.find((c) => c.discount_amount);
  const description = n
    ? `${n} aktuelle ${shop.name} Gutscheine und Rabattcodes${best ? ` – bis ${best.discount_amount}` : ''}. Geprüft im ${monthYear()}, kostenlos und ohne Anmeldung.`
    : truncate(stripTags(shop.beschreibung_kurz) || `${shop.name} Gutscheine und Aktionen für die Schweiz.`, 158);
  const jsonLd = [breadcrumbLd(crumbs)];
  if (shop.faq.length) jsonLd.push({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: shop.faq.map((f) => ({ '@type': 'Question', name: f.frage, acceptedAnswer: { '@type': 'Answer', text: stripTags(f.antwort) } })) });
  if (n) jsonLd.push({ '@context': 'https://schema.org', '@type': 'ItemList', name: `${shop.name} Gutscheine`, itemListElement: shop.coupons.slice(0, 20).map((c, i) => ({ '@type': 'ListItem', position: i + 1, item: { '@type': 'Offer', name: c.titel, url: `${SITE()}${path}`, ...(c.enddatum ? { validThrough: c.enddatum } : {}), seller: { '@type': 'Organization', name: shop.name } } })) });
  const main = shop.tracking_url || shop.url;
  return {
    title: `${shop.name} Gutschein ${monthYear()}: ${n ? `${n} Rabattcodes & Aktionen` : 'Aktionen & Spartipps'} | SwissGutscheine`,
    description,
    path,
    jsonLd,
    content: `<section class="page-heading shop-head">${breadcrumbs(crumbs)}<div class="shop-head__row">${logo(shop, 88)}<div><h1>${esc(shop.name)} Gutscheine &amp; Rabattcodes</h1><p class="shop-head__meta">${n} ${n === 1 ? 'Angebot' : 'Angebote'} · zuletzt geprüft ${formatDate(shop.updated_at || Date.now())}${shop.rating ? ` · ★ ${Number(shop.rating).toFixed(1)}` : ''}</p></div><button class="favorite favorite--big" type="button" data-favorite="${esc(shop.slug)}" aria-label="${esc(shop.name)} merken" aria-pressed="false">♡</button></div>${shop.beschreibung_kurz ? `<p>${esc(shop.beschreibung_kurz)}</p>` : ''}${main ? `<a class="button button--ghost" href="${esc(main)}" target="_blank" rel="sponsored noopener">Zum Shop ${esc(shop.name)}</a>` : ''}</section>
<div class="shop-layout"><div>
<section class="section section--tight"><h2>Aktuelle ${esc(shop.name)} Gutscheine</h2>${n ? `<div class="coupon-list">${shop.coupons.map((c) => couponCard(c)).join('')}</div>` : '<p class="empty">Im Moment gibt es keine aktiven Gutscheine. Schau bald wieder vorbei.</p>'}</section>
${shop.einloese_anleitung ? `<section class="section section--tight prose"><h2>So löst du einen ${esc(shop.name)} Gutschein ein</h2>${safeHtml(shop.einloese_anleitung)}</section>` : ''}
${shop.beschreibung_lang ? `<section class="section section--tight prose"><h2>Über ${esc(shop.name)}</h2>${safeHtml(shop.beschreibung_lang)}</section>` : ''}
${shop.ratgeber_text ? `<section class="section section--tight prose">${safeHtml(shop.ratgeber_text)}</section>` : ''}
${shop.faq.length ? `<section class="section section--tight"><h2>Häufige Fragen zu ${esc(shop.name)}</h2><div class="faq">${shop.faq.map((f) => `<details><summary>${esc(f.frage)}</summary><p>${esc(stripTags(f.antwort))}</p></details>`).join('')}</div></section>` : ''}
</div><aside class="sidebar">
${shop.wichtige_links.length ? `<section class="box"><h2>Wichtige Links</h2><ul>${shop.wichtige_links.map((l) => `<li><a href="${esc(l.url)}" target="_blank" rel="sponsored noopener">${esc(l.label)}</a></li>`).join('')}</ul></section>` : ''}
${cats.length ? `<section class="box"><h2>Kategorien</h2>${categoryChips(cats)}</section>` : ''}
</aside></div>`
  };
}

export function renderSearch(query, shops) {
  return {
    title: query ? `Suche: ${query} | SwissGutscheine` : 'Gutscheine suchen | SwissGutscheine',
    description: 'Suche nach Schweizer Online-Shops und passenden Gutscheinen.',
    path: '/suche',
    noindex: true,
    content: `<section class="page-heading"><h1>${query ? `Ergebnisse für «${esc(query)}»` : 'Gutscheine suchen'}</h1><p>${shops.length} passende Shops gefunden.</p></section><section class="section">${shopGrid(shops)}</section>`
  };
}

export function renderStatic(kind) {
  const pages = {
    impressum: { title: 'Impressum', body: '<p>Angaben zum Betreiber folgen. Kontakt: <a href="mailto:info@swissgutscheine.ch">info@swissgutscheine.ch</a></p>' },
    datenschutz: { title: 'Datenschutz', body: '<p>Diese Website verwendet Google Analytics mit anonymisierter IP-Adresse sowie Partnerlinks von Affiliate-Netzwerken. Die vollständige Datenschutzerklärung folgt.</p>' }
  };
  const page = pages[kind];
  return { title: `${page.title} | SwissGutscheine`, description: `${page.title} von SwissGutscheine.`, path: `/${kind}`, content: `<section class="page-heading prose"><h1>${page.title}</h1>${page.body}</section>` };
}

export function render404() {
  return { title: 'Seite nicht gefunden | SwissGutscheine', description: 'Die angeforderte Seite existiert nicht.', path: '/404', noindex: true, content: '<section class="empty-page"><p class="eyebrow">404</p><h1>Diese Seite wurde nicht gefunden</h1><p>Die angeforderte Seite existiert nicht oder wurde verschoben.</p><a class="button" href="/">Zur Startseite</a> <a class="button button--ghost" href="/alle-shops">Alle Shops</a></section>' };
}

export function renderCouponPage(kind, coupons) {
  const cfg = kind === 'top'
    ? { path: '/top-deals', h1: 'Top-Deals', title: `Top-Deals ${monthYear()}: die besten Gutscheine der Schweiz | SwissGutscheine`, description: 'Die besten aktuellen Gutscheine und Aktionen aus Schweizer Online-Shops, ein Top-Angebot pro Shop.' }
    : { path: '/neue-gutscheine', h1: 'Neue Gutscheine', title: `Neue Gutscheine & Rabattcodes ${monthYear()} | SwissGutscheine`, description: 'Die neuesten Gutscheincodes und Aktionen für Schweizer Online-Shops.' };
  const crumbs = [['Startseite', '/'], [cfg.h1, cfg.path]];
  return { ...cfg, jsonLd: [breadcrumbLd(crumbs)], content: `<section class="page-heading">${breadcrumbs(crumbs)}<h1>${cfg.h1}</h1><p>${esc(cfg.description)}</p></section><section class="section"><div class="coupon-list">${coupons.map((c) => couponCard(c, { showShop: true })).join('')}</div></section>` };
}
