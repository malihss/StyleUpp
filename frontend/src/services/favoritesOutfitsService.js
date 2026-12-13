// Service Favoris & Tenues (Étudiant 3).
// Contrat des endpoints REST :
//
//   GET    /api/favorites                 (Bearer) -> { productIds: [string], items: [product] }
//   POST   /api/favorites                 (Bearer) { productId } -> { message, product, productIds, items }
//   DELETE /api/favorites/:productId      (Bearer) -> { message, productIds, items }
//
//   GET    /api/outfits                   (Bearer) -> [outfit]
//   GET    /api/outfits/:id               (Bearer) -> outfit
//   POST   /api/outfits                   (Bearer) { name, description?, productIds } -> outfit (201)
//   PUT    /api/outfits/:id               (Bearer) { name?, description?, productIds? } -> outfit
//   DELETE /api/outfits/:id               (Bearer) -> { message }
//
//   outfit = { id, userId, name, description, productIds, products, totalPrice, createdAt, updatedAt }
import { apiRequest } from './api';
import { mockFavoritesOutfitsApi } from './mockFavoritesOutfits';
import { USE_MOCK } from './config';
import { getSession } from '../utils/storage';

const token = async () => (await getSession())?.token;

export const favoritesOutfitsService = {
  getFavorites: async () =>
    USE_MOCK ? mockFavoritesOutfitsApi.getFavorites(await token()) : apiRequest('/favorites'),

  addFavorite: async (productId) =>
    USE_MOCK
      ? mockFavoritesOutfitsApi.addFavorite(await token(), productId)
      : apiRequest('/favorites', { method: 'POST', body: { productId } }),

  removeFavorite: async (productId) =>
    USE_MOCK
      ? mockFavoritesOutfitsApi.removeFavorite(await token(), productId)
      : apiRequest(`/favorites/${encodeURIComponent(productId)}`, { method: 'DELETE' }),

  listOutfits: async () =>
    USE_MOCK ? mockFavoritesOutfitsApi.listOutfits(await token()) : apiRequest('/outfits'),

  getOutfitById: async (id) =>
    USE_MOCK
      ? mockFavoritesOutfitsApi.getOutfitById(await token(), id)
      : apiRequest(`/outfits/${encodeURIComponent(id)}`),

  createOutfit: async (payload) =>
    USE_MOCK
      ? mockFavoritesOutfitsApi.createOutfit(await token(), payload)
      : apiRequest('/outfits', { method: 'POST', body: payload }),

  updateOutfit: async (id, payload) =>
    USE_MOCK
      ? mockFavoritesOutfitsApi.updateOutfit(await token(), id, payload)
      : apiRequest(`/outfits/${encodeURIComponent(id)}`, { method: 'PUT', body: payload }),

  removeOutfit: async (id) =>
    USE_MOCK
      ? mockFavoritesOutfitsApi.removeOutfit(await token(), id)
      : apiRequest(`/outfits/${encodeURIComponent(id)}`, { method: 'DELETE' }),
};
