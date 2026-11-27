const fallbackShops = [
  { slug: 'fust-ch', name: 'Fust', category: 'Elektronik', description: 'Gutscheine und Angebote für Haushalt, Elektronik und Technik.', coupons: [] },
  { slug: 'galaxus-ch', name: 'Galaxus', category: 'Shopping', description: 'Aktuelle Angebote und Gutscheine für viele Produktkategorien.', coupons: [] },
  { slug: 'nettoshop-ch', name: 'Nettoshop', category: 'Haushalt', description: 'Rabatte und Aktionen für Haushalt und Alltag.', coupons: [] }
];

const normalize = (value) => String(value || '').toLocaleLowerCase('de-CH').normalize('NFD').replace(/[\u0300-\u036f]/g, '');

async function remoteShops() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  const response = await fetch(`${url.replace(/\/$/, '')}/rest/v1/shops?select=*`, { headers: { apikey: key, Authorization: `Bearer ${key}` } });
  if (!response.ok) throw new Error(`Supabase request failed: ${response.status}`);
  const rows = await response.json();
  return Array.isArray(rows) && rows.length ? rows : null;
}

export async function getShops() {
  try { return (await remoteShops()) || fallbackShops; } catch (error) { console.warn(error.message); return fallbackShops; }
}
export async function getShop(slug) { return (await getShops()).find((shop) => shop.slug === slug); }
export async function searchShops(query) {
  const needle = normalize(query);
  if (!needle) return getShops();
  return (await getShops()).filter((shop) => normalize(`${shop.name} ${shop.category} ${shop.description}`).includes(needle));
}
