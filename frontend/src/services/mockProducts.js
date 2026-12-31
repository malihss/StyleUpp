// Faux serveur "produits" utilisé quand USE_MOCK = true (Étudiant 2).
// Mêmes routes, filtres et formats JSON que le backend Express.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ApiError } from './api';
import { getMockUser } from './mockServer';
import { CATEGORIES } from '../utils/catalog';

import { SEED_PRODUCTS, CATEGORY_PHOTO_QUERIES, BANNER_PHOTO_QUERY } from '../data/seedProducts';
import { isPhotoApiConfigured, searchMany, searchPhotos } from './photoService';
import { getMockSoldIds } from './mockMarket';

const DB_KEY = '@styleup/mock-products-v3'; // v3 : annonces de démo avec photos intégrées
const delay = (ms = 450) => new Promise((r) => setTimeout(r, ms));
const randomId = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
const daysAgo = (n) => new Date(Date.now() - n * 86400000).toISOString();

// 30 annonces de démonstration (voir src/data/seedProducts.js), avec leurs photos (Unsplash).
// Channel3 ne sert plus que pour les annonces sans photo.
const SEED = SEED_PRODUCTS.map(({ ageDays, ...p }) => ({
  ...p,
  images: p.images || [],
  createdAt: daysAgo(ageDays),
  updatedAt: daysAgo(ageDays),
}));

let enriching = null;

// Ajoute de vraies photos (Channel3) aux annonces de démo qui n'en ont pas encore.
async function enrichWithPhotos(db) {
  if (!isPhotoApiConfigured()) return db;
  const missing = db.products.filter((p) => p.photoQuery && !p.images.length);
  if (!missing.length) return db;
  if (!enriching) {
    enriching = (async () => {
      const found = await searchMany(missing.map((p) => p.photoQuery), 3);
      missing.forEach((p) => {
        if (found[p.photoQuery]?.length) p.images = found[p.photoQuery];
      });
      await saveDb(db);
      return db;
    })().finally(() => (enriching = null));
  }
  return enriching;
}

let photosTriedThisSession = false;

async function loadDb() {
  const raw = await AsyncStorage.getItem(DB_KEY);
  let db = raw ? JSON.parse(raw) : null;
  if (!db) {
    db = { products: SEED };
    await AsyncStorage.setItem(DB_KEY, JSON.stringify(db));
  }
  // Une tentative par lancement de l'app (si l'API échoue, on réessaiera au prochain lancement)
  if (!photosTriedThisSession) {
    photosTriedThisSession = true;
    db = await enrichWithPhotos(db);
  }
  return db;
}
const saveDb = (db) => AsyncStorage.setItem(DB_KEY, JSON.stringify(db));

const normalize = (s) =>
  String(s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');

// Même logique de filtre que GET /api/products côté backend
export function applyFilters(products, { search, category, sizes, colors, minPrice, maxPrice, sort } = {}) {
  let list = [...products];
  if (search?.trim()) {
    const q = normalize(search.trim());
    list = list.filter((p) => normalize(`${p.title} ${p.description}`).includes(q));
  }
  if (category) list = list.filter((p) => p.category === category);
  if (sizes?.length) list = list.filter((p) => sizes.includes(p.size));
  if (colors?.length) list = list.filter((p) => colors.includes(p.color));
  if (minPrice !== '' && minPrice != null) list = list.filter((p) => p.price >= Number(minPrice));
  if (maxPrice !== '' && maxPrice != null) list = list.filter((p) => p.price <= Number(maxPrice));

  if (sort === 'price-asc') list.sort((a, b) => a.price - b.price);
  else if (sort === 'price-desc') list.sort((a, b) => b.price - a.price);
  else list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  return list;
}

const pickFields = (body) => ({
  title: String(body.title).trim(),
  description: String(body.description || '').trim(),
  price: Number(body.price),
  category: body.category,
  size: body.size,
  color: body.color,
  condition: body.condition,
  images: body.images || [],
});

async function getOwned(db, id, token) {
  const user = await getMockUser(token);
  const product = db.products.find((p) => p.id === id);
  if (!product) throw new ApiError('Annonce introuvable.', 404);
  if (product.sellerId !== user.id) throw new ApiError("Vous n'êtes pas le vendeur de cette annonce.", 403);
  return product;
}

export const mockProductsApi = {
  // Photos de la section « Le dressing » de l'accueil : { banner: url|null, categories: { robes: url, ... } }
  async getShowcase() {
    const ids = Object.keys(CATEGORY_PHOTO_QUERIES);
    const [banner, ...cats] = await Promise.all([
      searchPhotos(BANNER_PHOTO_QUERY, 1),
      ...ids.map((id) => searchPhotos(CATEGORY_PHOTO_QUERIES[id], 1)),
    ]);
    // Sans Channel3 : on prend la 1re photo d'une annonce de démo de chaque catégorie
    const firstPhoto = (category) => SEED.find((p) => (!category || p.category === category) && p.images.length)?.images[0] ?? null;
    const categories = {};
    ids.forEach((id, i) => (categories[id] = cats[i][0] ?? firstPhoto(id)));
    return { banner: banner[0] ?? firstPhoto('vestes'), categories };
  },

  async getCategories() {
    await delay(150);
    return CATEGORIES.map(({ id, label }) => ({ id, label }));
  },

  // Catalogue public : les articles vendus n'y apparaissent plus
  async list(filters) {
    await delay();
    const db = await loadDb();
    const sold = await getMockSoldIds();
    return applyFilters(db.products.filter((p) => !sold.has(p.id)), filters);
  },

  // Tous les articles, vendus compris (usage interne des faux serveurs panier / messagerie)
  async listAll() {
    return (await loadDb()).products;
  },

  async getById(id) {
    await delay(300);
    const db = await loadDb();
    const product = db.products.find((p) => p.id === id);
    if (!product) throw new ApiError('Annonce introuvable.', 404);
    return { ...product, sold: (await getMockSoldIds()).has(id) };
  },

  async listMine(token) {
    await delay();
    const user = await getMockUser(token);
    const db = await loadDb();
    const sold = await getMockSoldIds();
    const mine = db.products.filter((p) => p.sellerId === user.id).map((p) => ({ ...p, sold: sold.has(p.id) }));
    return applyFilters(mine, { sort: 'recent' });
  },

  async create(token, body) {
    await delay(700);
    const user = await getMockUser(token);
    const db = await loadDb();
    const now = new Date().toISOString();
    const product = {
      id: `p_${randomId()}`,
      ...pickFields(body),
      sellerId: user.id,
      sellerName: `${user.firstName} ${user.lastName}`.trim(),
      createdAt: now,
      updatedAt: now,
    };
    db.products.unshift(product);
    await saveDb(db);
    return product;
  },

  async update(token, id, body) {
    await delay(600);
    const db = await loadDb();
    const product = await getOwned(db, id, token);
    Object.assign(product, pickFields({ ...product, ...body }), { updatedAt: new Date().toISOString() });
    await saveDb(db);
    return product;
  },

  async remove(token, id) {
    await delay(400);
    const db = await loadDb();
    await getOwned(db, id, token);
    db.products = db.products.filter((p) => p.id !== id);
    await saveDb(db);
    return { message: 'Annonce supprimée.' };
  },
};
