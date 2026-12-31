// Faux serveur "panier & commandes" utilisé quand USE_MOCK = true (Étudiant 4).
// Reproduit les routes, règles de gestion et formats JSON de backend/cartOrders.js.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ApiError } from './api';
import { getMockUser } from './mockServer';
import { mockProductsApi } from './mockProducts';
import { getMockAcceptedOffer } from './mockMarket';
import {
  CANCELLED_STATUS, UNAVAILABLE_REASONS, canCancel, computeTotals, nextStatus,
  validateShipping,
} from '../utils/orderUtils';

import { CART_ORDERS_KEY } from './mockMarket';

const DB_KEY = CART_ORDERS_KEY;
const delay = (ms = 250) => new Promise((r) => setTimeout(r, ms));
const randomHex = (n) => Array.from({ length: n }, () => Math.floor(Math.random() * 16).toString(16)).join('').toUpperCase();
const MAX_CART_ITEMS = 30;

async function loadDb() {
  const raw = await AsyncStorage.getItem(DB_KEY);
  if (raw) {
    const parsed = JSON.parse(raw);
    return { carts: parsed.carts || {}, orders: Array.isArray(parsed.orders) ? parsed.orders : [] };
  }
  return { carts: {}, orders: [] };
}
const saveDb = (db) => AsyncStorage.setItem(DB_KEY, JSON.stringify(db));

const soldProductIds = (db) => {
  const sold = new Set();
  db.orders.forEach((o) => {
    if (o.status !== 'cancelled') o.items.forEach((l) => sold.add(l.productId));
  });
  return sold;
};

async function productMap() {
  const all = await mockProductsApi.listAll(); // vendus compris, pour afficher « déjà vendu » dans le panier
  return new Map(all.map((p) => [p.id, p]));
}

function reasonFor(product, userId, sold) {
  if (!product) return 'deleted';
  if (product.sellerId === userId) return 'own';
  if (sold.has(product.id)) return 'sold';
  return null;
}

async function resolveCart(db, userId) {
  const map = await productMap();
  const sold = soldProductIds(db);
  const entries = db.carts[userId] || [];
  const offers = await Promise.all(entries.map((e) => getMockAcceptedOffer(userId, e.productId)));
  const items = entries.map((entry, i) => {
    const product = map.get(entry.productId);
    const reason = reasonFor(product, userId, sold);
    const listPrice = product ? product.price : entry.price;
    const offer = offers[i] != null && offers[i] < listPrice ? offers[i] : null; // prix négocié dans la messagerie
    return {
      productId: entry.productId,
      title: product ? product.title : entry.title,
      price: offer ?? listPrice,
      originalPrice: offer != null ? listPrice : null,
      sellerId: product ? product.sellerId : entry.sellerId || null,
      image: product ? product.images?.[0] || null : entry.image || null,
      size: product ? product.size : entry.size,
      color: product ? product.color : entry.color,
      category: product ? product.category : entry.category,
      sellerName: product ? product.sellerName : entry.sellerName,
      addedAt: entry.addedAt,
      available: !reason,
      reason,
      message: reason ? UNAVAILABLE_REASONS[reason] : null,
    };
  });
  return { items, ...computeTotals(items) };
}

export const mockCartOrdersApi = {
  // ---------- PANIER ----------
  async getCart(token) {
    await delay();
    const user = await getMockUser(token);
    return resolveCart(await loadDb(), user.id);
  },

  async addToCart(token, productId) {
    await delay();
    const user = await getMockUser(token);
    const id = String(productId || '').trim();
    if (!id) throw new ApiError("Identifiant de l'article manquant.", 400);

    const db = await loadDb();
    const product = (await productMap()).get(id);
    if (!product) throw new ApiError('Annonce introuvable : elle a peut-être été supprimée.', 404);
    if (product.sellerId === user.id) throw new ApiError('Vous ne pouvez pas acheter votre propre annonce.', 400);
    if (soldProductIds(db).has(id)) throw new ApiError(UNAVAILABLE_REASONS.sold, 409);

    const current = db.carts[user.id] || [];
    const already = current.some((l) => l.productId === id);
    if (!already && current.length >= MAX_CART_ITEMS) {
      throw new ApiError(`Votre panier ne peut pas contenir plus de ${MAX_CART_ITEMS} articles.`, 400);
    }
    if (!already) {
      current.unshift({
        productId: id,
        title: product.title,
        price: product.price,
        image: product.images?.[0] || null,
        size: product.size,
        color: product.color,
        category: product.category,
        sellerName: product.sellerName,
        addedAt: new Date().toISOString(),
      });
      db.carts[user.id] = current;
      await saveDb(db);
    }
    return {
      message: already ? 'Cet article est déjà dans votre panier.' : 'Article ajouté au panier.',
      ...(await resolveCart(db, user.id)),
    };
  },

  async removeFromCart(token, productId) {
    await delay(200);
    const user = await getMockUser(token);
    const db = await loadDb();
    db.carts[user.id] = (db.carts[user.id] || []).filter((l) => l.productId !== productId);
    await saveDb(db);
    return { message: 'Article retiré du panier.', ...(await resolveCart(db, user.id)) };
  },

  async clearCart(token) {
    await delay(200);
    const user = await getMockUser(token);
    const db = await loadDb();
    db.carts[user.id] = [];
    await saveDb(db);
    return { message: 'Panier vidé.', ...(await resolveCart(db, user.id)) };
  },

  // ---------- COMMANDES ----------
  async createOrder(token, body) {
    await delay(500);
    const user = await getMockUser(token);

    const ship = validateShipping(body?.shipping);
    if (!ship.valid) throw new ApiError(Object.values(ship.errors)[0], 400, { errors: ship.errors });
    const pay = body?.payment;
    if (!pay || !['card', 'cash'].includes(pay.method)) throw new ApiError('Choisissez un mode de paiement (card ou cash).', 400);
    if (pay.method === 'card' && !/^\d{4}$/.test(String(pay.last4 || ''))) {
      throw new ApiError('Paiement par carte refusé : carte non renseignée.', 400);
    }

    const db = await loadDb();
    const cart = await resolveCart(db, user.id);
    if (!cart.items.length) throw new ApiError('Votre panier est vide.', 400);

    const unavailable = cart.items.filter((l) => !l.available);
    if (unavailable.length) {
      throw new ApiError(
        unavailable.length === 1
          ? `« ${unavailable[0].title} » n'est plus disponible. Retirez-le de votre panier pour continuer.`
          : `${unavailable.length} articles ne sont plus disponibles. Retirez-les de votre panier pour continuer.`,
        409,
        { unavailable: unavailable.map(({ productId, title, reason, message }) => ({ productId, title, reason, message })) }
      );
    }

    const now = new Date();
    const ymd = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
    const iso = now.toISOString();
    const s = body.shipping;
    const order = {
      id: `ord_${randomHex(12)}`,
      orderNumber: `SU-${ymd}-${1000 + Math.floor(Math.random() * 9000)}`,
      userId: user.id,
      items: cart.items.map(({ productId, title, price, originalPrice, image, size, color, category, sellerId, sellerName }) => ({
        productId, title, price, originalPrice, image, size, color, category, sellerId, sellerName,
      })),
      itemCount: cart.itemCount,
      subtotal: cart.subtotal,
      shipping: cart.shipping,
      total: cart.total,
      status: 'pending',
      shippingAddress: {
        fullName: String(s.fullName).trim(),
        phone: String(s.phone).trim(),
        address: String(s.address).trim(),
        city: String(s.city).trim(),
      },
      payment:
        pay.method === 'card'
          ? { method: 'card', status: 'paid', last4: String(pay.last4), reference: `SIM-${randomHex(8)}`, simulated: true }
          : { method: 'cash', status: 'pending', simulated: true },
      history: [{ status: 'pending', at: iso }],
      createdAt: iso,
      updatedAt: iso,
    };
    db.orders.unshift(order);
    db.carts[user.id] = [];
    await saveDb(db);
    return order;
  },

  async listOrders(token) {
    await delay();
    const user = await getMockUser(token);
    const db = await loadDb();
    return db.orders.filter((o) => o.userId === user.id).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  },

  async getOrder(token, id) {
    await delay(200);
    const user = await getMockUser(token);
    const db = await loadDb();
    const order = db.orders.find((o) => o.id === id);
    if (!order) throw new ApiError('Commande introuvable.', 404);
    if (order.userId !== user.id) throw new ApiError("Vous n'avez pas accès à cette commande.", 403);
    return order;
  },

  async cancelOrder(token, id) {
    await delay(300);
    const user = await getMockUser(token);
    const db = await loadDb();
    const order = db.orders.find((o) => o.id === id);
    if (!order) throw new ApiError('Commande introuvable.', 404);
    if (order.userId !== user.id) throw new ApiError("Vous n'avez pas accès à cette commande.", 403);
    if (!canCancel(order.status)) {
      throw new ApiError(
        order.status === 'cancelled' ? 'Cette commande est déjà annulée.' : 'Cette commande ne peut plus être annulée (déjà expédiée ou livrée).',
        409
      );
    }
    const iso = new Date().toISOString();
    order.status = CANCELLED_STATUS.id;
    order.updatedAt = iso;
    order.history.push({ status: 'cancelled', at: iso });
    if (order.payment.method === 'card') order.payment.status = 'refunded';
    await saveDb(db);
    return order;
  },

  // Mes ventes : lignes de commandes non annulées dont je suis le vendeur
  async listSales(token) {
    await delay();
    const user = await getMockUser(token);
    const db = await loadDb();
    const sellerOf = new Map((await mockProductsApi.listAll()).map((p) => [p.id, p.sellerId]));
    const sales = [];
    db.orders.forEach((o) => {
      if (o.status === 'cancelled') return;
      o.items.forEach((l) => {
        if ((l.sellerId || sellerOf.get(l.productId)) !== user.id) return;
        sales.push({
          orderId: o.id,
          orderNumber: o.orderNumber,
          status: o.status,
          createdAt: o.createdAt,
          buyerName: o.shippingAddress?.fullName || 'Acheteur',
          city: o.shippingAddress?.city || '',
          productId: l.productId,
          title: l.title,
          price: l.price,
          originalPrice: l.originalPrice || null,
          image: l.image || null,
          size: l.size,
        });
      });
    });
    sales.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    return { sales, count: sales.length, revenue: Math.round(sales.reduce((sum, x) => sum + Number(x.price || 0), 0) * 100) / 100 };
  },

  // SIMULATION : fait avancer la commande au statut suivant.
  async advanceOrder(token, id) {
    await delay(250);
    const user = await getMockUser(token);
    const db = await loadDb();
    const order = db.orders.find((o) => o.id === id);
    if (!order) throw new ApiError('Commande introuvable.', 404);
    if (order.userId !== user.id) throw new ApiError("Vous n'avez pas accès à cette commande.", 403);
    const next = nextStatus(order.status);
    if (!next) throw new ApiError('Cette commande ne peut plus changer de statut.', 409);
    const iso = new Date().toISOString();
    order.status = next;
    order.updatedAt = iso;
    order.history.push({ status: next, at: iso });
    if (next === 'delivered' && order.payment.method === 'cash') order.payment.status = 'paid';
    await saveDb(db);
    return order;
  },
};

