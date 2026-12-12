// Faux serveur "produits" utilisé quand USE_MOCK = true (Étudiant 2).
// Mêmes routes, filtres et formats JSON que le backend Express.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ApiError } from './api';
import { getMockUser } from './mockServer';
import { CATEGORIES } from '../utils/catalog';

const DB_KEY = '@styleup/mock-products-v1';
const delay = (ms = 450) => new Promise((r) => setTimeout(r, ms));
const randomId = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
const daysAgo = (n) => new Date(Date.now() - n * 86400000).toISOString();

// Annonces de démonstration (sans photo : une illustration s'affiche à la place).
// Les annonces de "Sara Demo" (u_demo) permettent de tester Modifier / Supprimer avec le compte démo.
const SEED = [
  ['Trench coat beige', 'vestes', 'M', 'beige', 'tres-bon', 690, 'u_demo', 'Sara Demo', 'Trench classique ceinturé, parfait pour la mi-saison.', 1],
  ['Robe longue satinée', 'robes', 'S', 'bordeaux', 'neuf', 450, 'u_seed1', 'Leila Amrani', 'Robe de soirée fluide, portée une seule fois.', 2],
  ['Blazer business', 'vestes', 'L', 'marron', 'tres-bon', 520, 'u_seed2', 'Yasmine Bennani', 'Blazer coupe ajustée, tissu de qualité.', 3],
  ['Chemise blanche oversize', 'hauts', 'M', 'blanc', 'bon', 120, 'u_demo', 'Sara Demo', 'Chemise en coton, coupe ample.', 4],
  ['Jean wide leg', 'pantalons', '38', 'bleu', 'tres-bon', 180, 'u_seed1', 'Leila Amrani', 'Jean taille haute jambe large.', 5],
  ['Escarpins vernis', 'chaussures', '38', 'noir', 'bon', 250, 'u_seed2', 'Yasmine Bennani', 'Talon 8 cm, très confortables.', 6],
  ['Pull en maille', 'hauts', 'S', 'rose', 'neuf', 160, 'u_seed1', 'Leila Amrani', 'Pull doux et chaud, jamais porté.', 7],
  ['Pantalon tailleur', 'pantalons', 'M', 'noir', 'tres-bon', 210, 'u_seed2', 'Yasmine Bennani', 'Pantalon droit à pinces.', 8],
  ['Sac à main cuir', 'accessoires', 'Unique', 'marron', 'bon', 380, 'u_demo', 'Sara Demo', 'Sac en cuir véritable, quelques marques d’usage.', 9],
  ['Robe d’été fleurie', 'robes', 'M', 'vert', 'bon', 140, 'u_seed2', 'Yasmine Bennani', 'Robe légère, idéale pour l’été.', 10],
  ['Baskets blanches', 'chaussures', '40', 'blanc', 'tres-bon', 300, 'u_seed1', 'Leila Amrani', 'Baskets en cuir, très peu portées.', 11],
  ['Lunettes de soleil', 'accessoires', 'Unique', 'noir', 'neuf', 95, 'u_seed2', 'Yasmine Bennani', 'Monture oversize, protection UV400.', 12],
].map(([title, category, size, color, condition, price, sellerId, sellerName, description, age], i) => ({
  id: `p_seed_${i + 1}`,
  title,
  description,
  price,
  category,
  size,
  color,
  condition,
  images: [],
  sellerId,
  sellerName,
  createdAt: daysAgo(age),
  updatedAt: daysAgo(age),
}));

async function loadDb() {
  const raw = await AsyncStorage.getItem(DB_KEY);
  if (raw) return JSON.parse(raw);
  const db = { products: SEED };
  await AsyncStorage.setItem(DB_KEY, JSON.stringify(db));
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
  async getCategories() {
    await delay(150);
    return CATEGORIES.map(({ id, label }) => ({ id, label }));
  },

  async list(filters) {
    await delay();
    const db = await loadDb();
    return applyFilters(db.products, filters);
  },

  async getById(id) {
    await delay(300);
    const db = await loadDb();
    const product = db.products.find((p) => p.id === id);
    if (!product) throw new ApiError('Annonce introuvable.', 404);
    return product;
  },

  async listMine(token) {
    await delay();
    const user = await getMockUser(token);
    const db = await loadDb();
    return applyFilters(db.products.filter((p) => p.sellerId === user.id), { sort: 'recent' });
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
