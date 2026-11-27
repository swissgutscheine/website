(() => {
  const KEY = 'swissgutscheine:favorites';
  let saved = [];
  try { saved = JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { saved = []; }
  const paint = (button) => { const on = saved.includes(button.dataset.favorite); button.textContent = on ? '♥' : '♡'; button.setAttribute('aria-pressed', String(on)); };
  document.querySelectorAll('[data-favorite]').forEach((button) => {
    paint(button);
    button.addEventListener('click', () => {
      const slug = button.dataset.favorite; const i = saved.indexOf(slug);
      if (i === -1) saved.push(slug); else saved.splice(i, 1);
      try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch {}
      document.querySelectorAll(`[data-favorite="${CSS.escape(slug)}"]`).forEach(paint);
    });
  });
  // Code anzeigen: Code einblenden, kopieren und Shop im neuen Tab öffnen.
  document.querySelectorAll('.reveal').forEach((button) => {
    button.addEventListener('click', () => {
      const code = button.dataset.code; const href = button.dataset.href;
      const box = document.createElement('span'); box.className = 'code'; box.textContent = code; box.title = 'Code kopiert';
      button.replaceWith(box);
      if (navigator.clipboard) navigator.clipboard.writeText(code).then(() => box.classList.add('code--copied')).catch(() => {});
      if (href && href !== '#') window.open(href, '_blank', 'noopener');
      if (window.gtag) window.gtag('event', 'coupon_reveal', { code });
    });
  });
})();
