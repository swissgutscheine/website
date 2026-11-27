// A1: PNG-Logos aus Supabase Storage in WebP umwandeln (Supabase-Bildtransformation ist im Tarif nicht freigeschaltet).
// Ergebnis bleibt pro Logo-URL im Speicher; bei einem Fehler liefert der Server das Original aus.
let sharpPromise;
const loadSharp = () => (sharpPromise ||= import('sharp').then((m) => m.default).catch(() => null));
const cache = new Map();
const MAX_ENTRIES = 500;

export async function logoWebp(url) {
  if (cache.has(url)) return cache.get(url);
  const job = (async () => {
    const sharp = await loadSharp();
    if (!sharp) return null;
    const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) return null;
    const input = Buffer.from(await res.arrayBuffer());
    return sharp(input).resize({ width: 300, height: 100, fit: 'inside', withoutEnlargement: true }).webp({ quality: 82, alphaQuality: 90 }).toBuffer();
  })().catch(() => null);
  cache.set(url, job);
  const out = await job;
  if (!out) cache.delete(url);
  else if (cache.size > MAX_ENTRIES) cache.delete(cache.keys().next().value);
  return out;
}
