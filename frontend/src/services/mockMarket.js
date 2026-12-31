// Règles partagées du mode démo (USE_MOCK = true), mêmes que backend/marketplace.js.
// Ce fichier lit directement AsyncStorage pour éviter les imports circulaires entre les faux serveurs.
import AsyncStorage from '@react-native-async-storage/async-storage';

export const CART_ORDERS_KEY = '@styleup/mock-cart-orders-v1';
export const MESSAGES_KEY = '@styleup/mock-messages-v1';

export const MIN_OFFER_RATIO = 0.4; // offre minimale : 40 % du prix
export const DEMO_ACCEPT_RATIO = 0.8; // les vendeurs de démo acceptent à partir de 80 %
export const isDemoSeller = (id) => /^u_seed\d+$/.test(String(id || ''));

const readJson = async (key, fallback) => {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

// Articles vendus = présents dans une commande non annulée
export async function getMockSoldIds() {
  const db = await readJson(CART_ORDERS_KEY, { orders: [] });
  const sold = new Set();
  (db.orders || []).forEach((o) => {
    if (o.status !== 'cancelled') (o.items || []).forEach((l) => sold.add(l.productId));
  });
  return sold;
}

// Dernière offre acceptée pour cet acheteur et cet article (ou null)
export async function getMockAcceptedOffer(buyerId, productId) {
  const db = await readJson(MESSAGES_KEY, { conversations: [], messages: [] });
  const conv = (db.conversations || []).find((c) => c.productId === productId && c.buyerId === buyerId);
  if (!conv) return null;
  const accepted = (db.messages || [])
    .filter((m) => m.conversationId === conv.id && m.type === 'offer' && m.offer?.status === 'accepted')
    .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
    .at(-1);
  return accepted ? accepted.offer.amount : null;
}
