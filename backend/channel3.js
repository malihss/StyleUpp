// Photos de vêtements via l'API Channel3 (côté backend).
// La clé est lue dans backend/.env :  CHANNEL3_API_KEY=xxxx
const API_URL = process.env.CHANNEL3_API_URL || 'https://api.trychannel3.com/v1/search';

const apiKey = () => (process.env.CHANNEL3_API_KEY || '').trim();
let disabled = false;

function imagesOf(product, max = 3) {
  const imgs = [...(product.images || [])].sort((a, b) => Number(!!b.is_main_image) - Number(!!a.is_main_image));
  return imgs.map((i) => i.url).filter(Boolean).slice(0, max);
}

// Renvoie jusqu'à `count` URL de photos pour une recherche ([] en cas d'échec).
async function searchPhotos(query, count = 3) {
  if (!apiKey() || disabled) return [];
  try {
    const res = await fetch(API_URL, {
      method: 'POST',
      headers: { 'x-api-key': apiKey(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ query, limit: 3, filters: { gender: 'female' } }),
      signal: AbortSignal.timeout(10000),
    });
    if (res.status === 401 || res.status === 403) {
      disabled = true;
      console.warn('⚠️  Channel3 : clé API refusée (CHANNEL3_API_KEY dans backend/.env).');
      return [];
    }
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const { products = [] } = await res.json();
    const urls = [];
    for (const p of products) {
      for (const u of imagesOf(p, count)) if (urls.length < count && !urls.includes(u)) urls.push(u);
      if (urls.length >= count) break;
    }
    return urls;
  } catch (e) {
    console.warn(`⚠️  Channel3 : échec pour « ${query} » (${e.message})`);
    return [];
  }
}

async function searchMany(queries, count = 3, concurrency = 6) {
  const out = {};
  const list = [...new Set(queries)];
  for (let i = 0; i < list.length; i += concurrency) {
    const batch = list.slice(i, i + concurrency);
    const found = await Promise.all(batch.map((q) => searchPhotos(q, count)));
    batch.forEach((q, j) => (out[q] = found[j]));
  }
  return out;
}

module.exports = { searchPhotos, searchMany, isConfigured: () => !!apiKey(), imagesOf };
