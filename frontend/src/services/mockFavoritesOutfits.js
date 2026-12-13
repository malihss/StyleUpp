// Faux serveur local "favoris & tenues" utilisé quand USE_MOCK = true (Étudiant 3).
// Reproduit exactement les routes, validations et formats JSON de backend/favoritesOutfits.js.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ApiError } from './api';
import { getMockUser } from './mockServer';
import { mockProductsApi } from './mockProducts';
import { validateOutfit } from '../utils/outfitValidation';

const DB_KEY = '@styleup/mock-favorites-outfits-v1';
const delay = (ms = 260) => new Promise((r) => setTimeout(r, ms));
const randomId = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
const uniqueStrings = (arr) => [...new Set((Array.isArray(arr) ? arr : []).map((x) => String(x || '').trim()).filter(Boolean))];

async function loadDb() {
  const raw = await AsyncStorage.getItem(DB_KEY);
  if (raw) {
    const parsed = JSON.parse(raw);
    return {
      favorites: parsed.favorites && typeof parsed.favorites === 'object' ? parsed.favorites : {},
      outfits: Array.isArray(parsed.outfits) ? parsed.outfits : [],
    };
  }
  const db = { favorites: {}, outfits: [] };
  await AsyncStorage.setItem(DB_KEY, JSON.stringify(db));
  return db;
}

const saveDb = (db) => AsyncStorage.setItem(DB_KEY, JSON.stringify(db));

async function resolveFavorites(db, userId) {
  const allProducts = await mockProductsApi.list({});
  const productMap = new Map(allProducts.map((p) => [p.id, p]));
  const ids = uniqueStrings(db.favorites[userId]);
  const items = ids.map((id) => productMap.get(id)).filter(Boolean);
  return {
    productIds: items.map((p) => p.id),
    items,
  };
}

function hydrateOutfit(outfit, productMap) {
  const products = uniqueStrings(outfit.productIds).map((id) => productMap.get(id)).filter(Boolean);
  const totalPrice = Math.round(products.reduce((sum, p) => sum + Number(p.price || 0), 0) * 100) / 100;
  return { ...outfit, products, totalPrice };
}

export const mockFavoritesOutfitsApi = {
  async getFavorites(token) {
    await delay(200);
    const user = await getMockUser(token);
    const db = await loadDb();
    return resolveFavorites(db, user.id);
  },

  async addFavorite(token, productId) {
    await delay(200);
    const user = await getMockUser(token);
    const id = String(productId || '').trim();
    if (!id) throw new ApiError('Identifiant du vêtement manquant.', 400);

    const product = await mockProductsApi.getById(id); // lève 404 si introuvable
    const db = await loadDb();
    const current = uniqueStrings(db.favorites[user.id]);
    const alreadyAdded = current.includes(id);
    db.favorites[user.id] = alreadyAdded ? current : [id, ...current];
    await saveDb(db);

    const resolved = await resolveFavorites(db, user.id);
    return {
      message: alreadyAdded ? 'Ce vêtement est déjà dans vos favoris.' : 'Vêtement ajouté aux favoris.',
      product,
      ...resolved,
    };
  },

  async removeFavorite(token, productId) {
    await delay(200);
    const user = await getMockUser(token);
    const id = String(productId || '').trim();
    const db = await loadDb();
    db.favorites[user.id] = uniqueStrings(db.favorites[user.id]).filter((x) => x !== id);
    await saveDb(db);

    const resolved = await resolveFavorites(db, user.id);
    return {
      message: 'Vêtement retiré des favoris.',
      ...resolved,
    };
  },

  async listOutfits(token) {
    await delay(250);
    const user = await getMockUser(token);
    const db = await loadDb();
    const allProducts = await mockProductsApi.list({});
    const productMap = new Map(allProducts.map((p) => [p.id, p]));
    return db.outfits
      .filter((o) => o.userId === user.id)
      .sort((a, b) => new Date(b.updatedAt || b.createdAt) - new Date(a.updatedAt || a.createdAt))
      .map((o) => hydrateOutfit(o, productMap));
  },

  async getOutfitById(token, id) {
    await delay(200);
    const user = await getMockUser(token);
    const db = await loadDb();
    const outfit = db.outfits.find((o) => o.id === id);
    if (!outfit) throw new ApiError('Tenue introuvable.', 404);
    if (outfit.userId !== user.id) throw new ApiError("Vous n'avez pas accès à cette tenue.", 403);

    const allProducts = await mockProductsApi.list({});
    const productMap = new Map(allProducts.map((p) => [p.id, p]));
    return hydrateOutfit(outfit, productMap);
  },

  async createOutfit(token, body) {
    await delay(300);
    const user = await getMockUser(token);
    const { valid, errors } = validateOutfit(body || {});
    if (!valid) {
      throw new ApiError(errors.products || errors.name || errors.description || 'Données invalides.', 400);
    }

    const allProducts = await mockProductsApi.list({});
    const productMap = new Map(allProducts.map((p) => [p.id, p]));
    const productIds = uniqueStrings(body.productIds);
    if (productIds.some((pid) => !productMap.has(pid))) {
      throw new ApiError('Un ou plusieurs vêtements sélectionnés sont introuvables.', 400);
    }

    const db = await loadDb();
    const now = new Date().toISOString();
    const outfit = {
      id: `o_${randomId()}`,
      userId: user.id,
      name: String(body.name).trim(),
      description: String(body.description || '').trim(),
      productIds,
      createdAt: now,
      updatedAt: now,
    };
    db.outfits.unshift(outfit);
    await saveDb(db);
    return hydrateOutfit(outfit, productMap);
  },

  async updateOutfit(token, id, body) {
    await delay(300);
    const user = await getMockUser(token);
    const db = await loadDb();
    const outfit = db.outfits.find((o) => o.id === id);
    if (!outfit) throw new ApiError('Tenue introuvable.', 404);
    if (outfit.userId !== user.id) throw new ApiError("Vous n'avez pas accès à cette tenue.", 403);

    const merged = {
      ...outfit,
      ...(body?.name !== undefined ? { name: body.name } : {}),
      ...(body?.description !== undefined ? { description: body.description } : {}),
      ...(body?.productIds !== undefined ? { productIds: body.productIds } : {}),
    };
    const { valid, errors } = validateOutfit(merged);
    if (!valid) {
      throw new ApiError(errors.products || errors.name || errors.description || 'Données invalides.', 400);
    }

    const allProducts = await mockProductsApi.list({});
    const productMap = new Map(allProducts.map((p) => [p.id, p]));
    const productIds = uniqueStrings(merged.productIds);
    if (productIds.some((pid) => !productMap.has(pid))) {
      throw new ApiError('Un ou plusieurs vêtements sélectionnés sont introuvables.', 400);
    }

    outfit.name = String(merged.name).trim();
    outfit.description = String(merged.description || '').trim();
    outfit.productIds = productIds;
    outfit.updatedAt = new Date().toISOString();
    await saveDb(db);
    return hydrateOutfit(outfit, productMap);
  },

  async removeOutfit(token, id) {
    await delay(250);
    const user = await getMockUser(token);
    const db = await loadDb();
    const outfit = db.outfits.find((o) => o.id === id);
    if (!outfit) throw new ApiError('Tenue introuvable.', 404);
    if (outfit.userId !== user.id) throw new ApiError("Vous n'avez pas accès à cette tenue.", 403);

    db.outfits = db.outfits.filter((o) => o.id !== id);
    await saveDb(db);
    return { message: 'Tenue supprimée.' };
  },
};
