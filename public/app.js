(() => {
  const body = document.body;
  const SB = body.dataset.sb;
  const SBK = body.dataset.sbk;
  const GA = body.dataset.ga;
  const store = {
    get(key, fallback) { try { const v = localStorage.getItem(key); return v === null ? fallback : JSON.parse(v); } catch { return fallback; } },
    set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch {} }
  };
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const track = (name, params) => { if (window.gtag) window.gtag('event', name, params); };

  // ---------- Cookie-Banner & GA4 (lädt nur nach "Alle akzeptieren") ----------
  const banner = document.getElementById('cookie-banner');
  const loadGa = () => {
    if (!GA || window.gtag) return;
    const s = document.createElement('script');
    s.async = true; s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA)}`;
    document.head.appendChild(s);
    window.dataLayer = window.dataLayer || [];
    window.gtag = function gtag() { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', GA, { anonymize_ip: true });
  };
  const consent = store.get('sg:consent', null);
  if (consent === 'all') loadGa();
  if (!consent && banner) banner.classList.remove('hidden');
  $$('[data-consent]').forEach((b) => b.addEventListener('click', () => {
    store.set('sg:consent', b.dataset.consent);
    banner.classList.add('hidden');
    if (b.dataset.consent === 'all') loadGa();
  }));
  $$('.js-cookie-settings').forEach((b) => b.addEventListener('click', () => banner.classList.remove('hidden')));

  // ---------- Header: Suche & Mobilmenü ----------
  const toggle = (btn, id) => btn && btn.addEventListener('click', () => {
    const el = document.getElementById(id);
    const open = el.classList.toggle('hidden') === false;
    btn.setAttribute('aria-expanded', String(open));
    if (open) { const input = el.querySelector('input'); if (input) input.focus(); }
  });
  toggle(document.querySelector('.js-search-toggle'), 'search-panel');
  toggle(document.querySelector('.js-menu-toggle'), 'mobile-menu');

  // ---------- Code anzeigen (Modal, Kopieren, Shop im neuen Tab) ----------
  const modal = document.getElementById('code-modal');
  const copy = async (text) => { try { await navigator.clipboard.writeText(text); return true; } catch { return false; } };
  const closeModal = () => { modal.classList.add('hidden'); modal.classList.remove('flex'); };
  const openModal = (btn) => {
    modal.querySelector('.js-modal-shop').textContent = btn.dataset.shop || '';
    modal.querySelector('.js-modal-title').textContent = btn.dataset.title || '';
    const codeBtn = modal.querySelector('.js-modal-code');
    codeBtn.textContent = btn.dataset.code;
    const msg = modal.querySelector('.js-modal-msg');
    copy(btn.dataset.code).then((ok) => { msg.textContent = ok ? 'Code kopiert!' : 'Klicken zum Kopieren'; });
    codeBtn.onclick = () => copy(btn.dataset.code).then((ok) => { msg.textContent = ok ? 'Code kopiert!' : 'Bitte Code manuell markieren und kopieren.'; });
    modal.classList.remove('hidden'); modal.classList.add('flex');
    modal.querySelector('.js-modal-close').focus();
  };
  if (modal) {
    modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });
    modal.querySelector('.js-modal-close').addEventListener('click', closeModal);
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); });
  }
  document.addEventListener('click', (e) => {
    const reveal = e.target.closest('[data-reveal]');
    if (reveal) {
      window.open(`/go/${encodeURIComponent(reveal.dataset.reveal)}`, '_blank', 'noopener');
      openModal(reveal);
      track('coupon_reveal', { coupon_id: reveal.dataset.reveal, shop: reveal.dataset.shop });
      return;
    }
    const copyBtn = e.target.closest('[data-copy]');
    if (copyBtn) {
      copy(copyBtn.dataset.copy).then((ok) => { $$('.js-copy-msg').forEach((m) => { m.textContent = ok ? 'Code kopiert! Der Shop wurde in einem neuen Tab geöffnet.' : 'Bitte Code manuell kopieren.'; }); });
      window.open(`/go/${encodeURIComponent(copyBtn.dataset.go)}`, '_blank', 'noopener');
      track('coupon_copy', { coupon_id: copyBtn.dataset.go });
      return;
    }
    const deal = e.target.closest('[data-click]');
    if (deal) track('coupon_click', { coupon_id: deal.dataset.click });
  });

  // ---------- Merkliste ----------
  const BM = 'sg:bookmarks';
  let marks = store.get(BM, []);
  if (!Array.isArray(marks)) marks = [];
  const paintMarks = () => {
    $$('[data-bookmark]').forEach((b) => {
      const on = marks.includes(b.dataset.bookmark);
      b.setAttribute('aria-pressed', String(on));
      b.classList.toggle('bg-green-600', on); b.classList.toggle('text-white', on); b.classList.toggle('border-green-600', on);
      b.classList.toggle('bg-white', !on); b.classList.toggle('text-gray-400', !on);
      const svg = b.querySelector('svg'); if (svg) svg.style.fill = on ? 'currentColor' : 'none';
    });
    $$('.js-bm-count').forEach((el) => { el.textContent = String(marks.length); el.classList.toggle('hidden', !marks.length); });
  };
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-bookmark]');
    if (!b) return;
    const id = b.dataset.bookmark;
    marks = marks.includes(id) ? marks.filter((x) => x !== id) : [...marks, id];
    store.set(BM, marks);
    paintMarks();
    const list = document.querySelector('.js-merkliste');
    if (list && !marks.includes(id)) { const card = b.closest('.coupon'); if (card) card.remove(); if (!marks.length) loadMerkliste(); }
  });
  const loadMerkliste = async () => {
    const list = document.querySelector('.js-merkliste');
    if (!list) return;
    const empty = '<div class="p-8 rounded-xl bg-white border border-gray-200 text-center"><p class="font-semibold text-gray-900">Ihre Merkliste ist noch leer.</p><p class="mt-1 text-gray-500">Klicken Sie bei einem Gutschein auf das Lesezeichen, um ihn hier zu speichern.</p><a href="/top-deals/" class="btn-primary mt-5">Top-Deals ansehen</a></div>';
    if (!marks.length) { list.innerHTML = empty; return; }
    try {
      const res = await fetch(`/api/coupons?ids=${encodeURIComponent(marks.join(','))}`);
      const data = await res.json();
      const valid = data.ids.map(String);
      if (valid.length !== marks.length) { marks = marks.filter((m) => valid.includes(m)); store.set(BM, marks); }
      list.innerHTML = data.html ? `<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">${data.html}</div>` : empty;
      paintMarks();
    } catch { list.innerHTML = '<p class="p-6 rounded-xl bg-white border border-gray-200 text-gray-500">Die Merkliste konnte nicht geladen werden.</p>'; }
  };
  paintMarks();
  loadMerkliste();

  // ---------- Supabase-Aufrufe ----------
  const sb = (path, payload) => fetch(`${SB}${path}`, {
    method: 'POST',
    headers: { apikey: SBK, Authorization: `Bearer ${SBK}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  const validEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
  const formHandler = (sel, send, okText) => $$(sel).forEach((form) => form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const msg = form.parentElement.querySelector('.js-msg');
    const input = form.querySelector('input[type=email]');
    const btn = form.querySelector('button');
    const email = input.value.trim();
    if (!validEmail(email)) { msg.textContent = 'Bitte geben Sie eine gültige E-Mail-Adresse ein.'; input.focus(); return; }
    if (!SB || !SBK) { msg.textContent = 'Anmeldung ist im Moment nicht möglich.'; return; }
    btn.disabled = true;
    try {
      const res = await send(form, email);
      if (!res.ok) throw new Error(String(res.status));
      msg.textContent = okText;
      form.reset();
    } catch { msg.textContent = 'Das hat leider nicht geklappt. Bitte versuchen Sie es später erneut.'; }
    btn.disabled = false;
  }));
  formHandler('.js-newsletter', (form, email) => sb('/functions/v1/newsletter-subscribe', { email, source: form.dataset.source || 'website' }), 'Danke! Bitte bestätigen Sie Ihre Anmeldung über den Link in der E-Mail.');
  formHandler('.js-alarm', (form, email) => sb('/functions/v1/shop-alert', { action: 'subscribe', shop_id: form.dataset.shop, email, source: 'shop-page' }), 'Danke! Bitte bestätigen Sie den Code-Alarm über den Link in der E-Mail.');

  // ---------- Shop-Bewertung ----------
  const rating = document.querySelector('.js-rating');
  if (rating && SB && SBK) {
    let token = store.get('sg:voter', '');
    if (typeof token !== 'string' || token.length < 16) {
      token = (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`).replace(/[^a-z0-9-]/gi, '');
      store.set('sg:voter', token);
    }
    const msg = document.querySelector('.js-rating-msg');
    const paintStars = (value) => $$('[data-rate]', rating).forEach((b) => {
      const on = Number(b.dataset.rate) <= value;
      b.classList.toggle('text-yellow-400', on); b.classList.toggle('text-gray-300', !on);
      const svg = b.querySelector('svg'); if (svg) svg.style.fill = on ? 'currentColor' : 'none';
    });
    $$('[data-rate]', rating).forEach((b) => b.addEventListener('click', async () => {
      const value = Number(b.dataset.rate);
      try {
        const res = await sb('/rest/v1/rpc/submit_shop_rating', { p_shop_id: rating.dataset.shop, p_voter_token: token, p_bewertung: value });
        if (!res.ok) throw new Error(String(res.status));
        const data = await res.json().catch(() => null);
        const row = Array.isArray(data) ? data[0] : data;
        if (row && typeof row === 'object') {
          const avg = Number(row.rating ?? row.avg ?? row.durchschnitt);
          const count = Number(row.review_count ?? row.count ?? row.anzahl);
          // Durchschnitt erst ab 5 Stimmen zeigen (wie serverseitig).
          if (avg && count >= 5) {
            rating.querySelector('.js-rating-value').textContent = avg.toFixed(1);
            rating.querySelector('.js-rating-votes').textContent = `(${count} Stimmen)`;
          }
        }
        paintStars(value);
        msg.textContent = `Danke für Ihre Bewertung (${value} von 5).`;
      } catch { msg.textContent = 'Bewertung konnte nicht gespeichert werden.'; }
    }));
  }

  // ---------- Sortieren & Filtern von Gutscheinlisten ----------
  $$('[data-list]').forEach((wrap) => {
    const grid = wrap.querySelector('.coupon-grid');
    if (!grid) return;
    const extras = $$(':scope > :not(.coupon)', grid);
    const cards = $$(':scope > .coupon', grid);
    const original = cards.slice();
    const count = wrap.querySelector('.js-count');
    const sorters = {
      empfohlen: () => original,
      rabatt: () => cards.slice().sort((a, b) => Number(b.dataset.pct) - Number(a.dataset.pct)),
      neu: () => cards.slice().sort((a, b) => (b.dataset.created || '').localeCompare(a.dataset.created || '')),
      ende: () => cards.slice().sort((a, b) => (a.dataset.end || '').localeCompare(b.dataset.end || ''))
    };
    $$('[data-sort]', wrap).forEach((btn) => btn.addEventListener('click', () => {
      $$('[data-sort]', wrap).forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      const sorted = sorters[btn.dataset.sort]();
      sorted.forEach((c) => grid.appendChild(c));
      if (btn.dataset.sort === 'empfohlen' && extras.length && sorted.length > 5) grid.insertBefore(extras[0], sorted[5]);
    }));
    $$('[data-filter]', wrap).forEach((btn) => btn.addEventListener('click', () => {
      $$('[data-filter]', wrap).forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      const onlyCodes = btn.dataset.filter === 'code';
      let visible = 0;
      cards.forEach((c) => { const show = !onlyCodes || c.dataset.code === '1'; c.classList.toggle('hidden', !show); if (show) visible += 1; });
      if (count) count.textContent = String(visible);
    }));
  });

  // ---------- Shop-Filter auf "Alle Shops" ----------
  const shopFilter = document.querySelector('.js-shop-filter');
  if (shopFilter) shopFilter.addEventListener('input', () => {
    const q = shopFilter.value.trim().toLowerCase();
    $$('.js-shop').forEach((el) => el.classList.toggle('hidden', !!q && !el.dataset.name.includes(q)));
    $$('.js-letter').forEach((sec) => sec.classList.toggle('hidden', !sec.querySelector('.js-shop:not(.hidden)')));
  });
})();
