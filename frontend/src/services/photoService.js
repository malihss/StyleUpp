// Vraies photos de vêtements via l'API Channel3 (https://docs.trychannel3.com).
//
// Channel3 est une API de recherche de produits : on envoie une recherche
// (ex. « beige trench coat ») et elle renvoie de vrais articles de boutiques en ligne
// avec leurs photos. On utilise ces photos pour illustrer le catalogue StyleUp.
//
// La clé est lue dans frontend/.env :  EXPO_PUBLIC_CHANNEL3_API_KEY=xxxx
// (fichier ignoré par Git : la clé ne part pas sur GitHub).
//
// Les résultats sont mis en cache dans AsyncStorage : chaque recherche n'est faite qu'une fois.
// Si l'API ne répond pas (pas de clé, pas de réseau...), on renvoie [] et l'app affiche
// les illustrations à la place : rien ne casse.
import AsyncStorage from '@react-native-async-storage/async-storage';

const API_URL = process.env.EXPO_PUBLIC_CHANNEL3_API_URL || 'https://api.trychannel3.com/v1/search';
const API_KEY = (process.env.EXPO_PUBLIC_CHANNEL3_API_KEY || '').trim();
const CACHE_KEY = '@styleup/channel3-cache-v1';
const TIMEOUT_MS = 10000;

let cache = null;
let disabled = false; // passe à true si la clé est refusée (évite de spammer l'API)

async function loadCache() {
  if (cache) return cache;
  try {
    cache = JSON.parse((await AsyncStorage.getItem(CACHE_KEY)) || '{}');
  } catch {
    cache = {};
  }
  return cache;
}

// Extrait les URL de photos d'un produit Channel3 (photo principale en premier).
export function imagesOfChannel3Product(product, max = 3) {
  const imgs = [...(product.images || [])].sort((a, b) => Number(!!b.is_main_image) - Number(!!a.is_main_image));
  return imgs.map((i) => i.url).filter(Boolean).slice(0, max);
}

// Appel brut à POST /v1/search. Renvoie la liste `products` de Channel3.
export async function channel3Search(query, { limit = 3, gender = 'female' } = {}) {
  if (!API_KEY || disabled) return [];
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(API_URL, {
      method: 'POST',
      headers: { 'x-api-key': API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ query, limit, ...(gender ? { filters: { gender } } : {}) }),
      signal: controller.signal,
    });
    if (res.status === 401 || res.status === 403) {
      disabled = true;
      console.warn('[Channel3] Clé API refusée. Vérifiez EXPO_PUBLIC_CHANNEL3_API_KEY dans frontend/.env');
      return [];
    }
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    return data.products || [];
  } finally {
    clearTimeout(timer);
  }
}

export const isPhotoApiConfigured = () => !!API_KEY;

// Renvoie jusqu'à `count` URL de photos pour une recherche (depuis le cache si possible).
// Prend les photos du premier article trouvé ; complète avec les suivants si besoin.
export async function searchPhotos(query, count = 3) {
  const c = await loadCache();
  const key = `${query}|${count}`;
  if (c[key]) return c[key];
  try {
    const products = await channel3Search(query, { limit: 3 });
    const urls = [];
    for (const p of products) {
      for (const u of imagesOfChannel3Product(p, count)) if (urls.length < count && !urls.includes(u)) urls.push(u);
      if (urls.length >= count) break;
    }
    if (urls.length) {
      c[key] = urls;
      await AsyncStorage.setItem(CACHE_KEY, JSON.stringify(c));
    }
    return urls;
  } catch (e) {
    console.warn(`[Channel3] Échec pour « ${query} »`, e.message);
    return [];
  }
}

// Plusieurs recherches, par petits groupes pour rester raisonnable avec l'API.
export async function searchMany(queries, count = 3, concurrency = 6) {
  const results = {};
  const list = [...new Set(queries)];
  for (let i = 0; i < list.length; i += concurrency) {
    const batch = list.slice(i, i + concurrency);
    const found = await Promise.all(batch.map((q) => searchPhotos(q, count)));
    batch.forEach((q, j) => (results[q] = found[j]));
  }
  return results;
}
