// Service Panier & Commandes (Étudiant 4).
// Contrat des endpoints REST (détail dans backend/cartOrders.js) :
//
//   GET    /api/cart                  (Bearer) -> cart
//   POST   /api/cart                  (Bearer) { productId } -> cart (201) | 404 | 409 déjà vendu | 400 propre annonce
//   DELETE /api/cart/:productId       (Bearer) -> cart
//   DELETE /api/cart                  (Bearer) -> cart vidé
//
//   POST   /api/orders                (Bearer) { shipping: { fullName, phone, address, city }, payment: { method: 'card'|'cash', last4? } }
//                                     -> order (201) | 400 panier vide / champ invalide | 409 { unavailable: [...] }
//   GET    /api/orders                (Bearer) -> [order]
//   GET    /api/orders/:id            (Bearer) -> order | 403 | 404
//   PATCH  /api/orders/:id/cancel     (Bearer) -> order | 409 si déjà expédiée
//   POST   /api/orders/:id/advance    (Bearer) -> order   (SIMULATION du changement de statut)
//   GET    /api/users/me/sales        (Bearer) -> { sales: [{ orderNumber, status, buyerName, city, title, price, originalPrice, image, size, createdAt }], count, revenue }
//
//   Une offre acceptée dans la messagerie fixe le prix pour l'acheteur : line.price = prix négocié, line.originalPrice = ancien prix.
//
//   cart  = { items: [{ productId, title, price, image, size, color, category, sellerName, addedAt, available, reason, message }],
//             itemCount, unavailableCount, subtotal, shipping, total, missingForFreeShipping }
//   order = { id, orderNumber, items, itemCount, subtotal, shipping, total, status, shippingAddress, payment, history, createdAt, updatedAt }
//   status : pending | confirmed | shipped | delivered | cancelled
import { apiRequest } from './api';
import { mockCartOrdersApi } from './mockCartOrders';
import { USE_MOCK } from './config';
import { getSession } from '../utils/storage';
import { DECLINED_TEST_CARD, digitsOnly, last4 } from '../utils/orderUtils';

const token = async () => (await getSession())?.token;
const enc = encodeURIComponent;

export const cartOrdersService = {
  getCart: async () => (USE_MOCK ? mockCartOrdersApi.getCart(await token()) : apiRequest('/cart')),

  addToCart: async (productId) =>
    USE_MOCK ? mockCartOrdersApi.addToCart(await token(), productId) : apiRequest('/cart', { method: 'POST', body: { productId } }),

  removeFromCart: async (productId) =>
    USE_MOCK
      ? mockCartOrdersApi.removeFromCart(await token(), productId)
      : apiRequest(`/cart/${enc(productId)}`, { method: 'DELETE' }),

  clearCart: async () => (USE_MOCK ? mockCartOrdersApi.clearCart(await token()) : apiRequest('/cart', { method: 'DELETE' })),

  createOrder: async (payload) =>
    USE_MOCK ? mockCartOrdersApi.createOrder(await token(), payload) : apiRequest('/orders', { method: 'POST', body: payload }),

  listOrders: async () => (USE_MOCK ? mockCartOrdersApi.listOrders(await token()) : apiRequest('/orders')),

  getOrder: async (id) => (USE_MOCK ? mockCartOrdersApi.getOrder(await token(), id) : apiRequest(`/orders/${enc(id)}`)),

  cancelOrder: async (id) =>
    USE_MOCK ? mockCartOrdersApi.cancelOrder(await token(), id) : apiRequest(`/orders/${enc(id)}/cancel`, { method: 'PATCH' }),

  listSales: async () => (USE_MOCK ? mockCartOrdersApi.listSales(await token()) : apiRequest('/users/me/sales')),

  advanceOrder: async (id) =>
    USE_MOCK ? mockCartOrdersApi.advanceOrder(await token(), id) : apiRequest(`/orders/${enc(id)}/advance`, { method: 'POST' }),
};

// ---------- Paiement SIMULÉ ----------
// Aucun service de paiement n'est prévu : on simule une banque. Les données de carte restent sur le téléphone ;
// seuls le mode de paiement et les 4 derniers chiffres sont envoyés à l'API.
// La carte 4000 0000 0000 0002 est refusée volontairement (pour tester l'erreur de paiement).
export async function simulatePayment({ method, card }) {
  await new Promise((r) => setTimeout(r, 1400)); // « traitement bancaire »
  if (method === 'cash') return { method: 'cash' };
  if (digitsOnly(card?.number) === DECLINED_TEST_CARD) {
    const err = new Error('Paiement refusé par la banque (carte de test). Essayez une autre carte ou le paiement à la livraison.');
    err.name = 'PaymentDeclined';
    throw err;
  }
  return { method: 'card', last4: last4(card.number) };
}
