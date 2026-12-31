// Faux serveur « messagerie + offres » utilisé quand USE_MOCK = true (Étudiant 5).
// Mêmes routes, règles et formats JSON que backend/messaging.js.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ApiError } from './api';
import { getMockUser } from './mockServer';
import { mockProductsApi } from './mockProducts';
import { DEMO_ACCEPT_RATIO, MESSAGES_KEY, MIN_OFFER_RATIO, getMockSoldIds, isDemoSeller } from './mockMarket';

const delay = (ms = 200) => new Promise((r) => setTimeout(r, ms));
const randomId = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
const formatDh = (n) => `${Number(n).toLocaleString('fr-FR')} DH`;
const MAX_MESSAGE_LENGTH = 2000;

const DEMO_REPLIES = [
  'Bonjour ! Oui, l’article est toujours disponible 😊',
  'Avec plaisir ! Il est en très bon état, comme sur les photos.',
  'Je peux l’envoyer dès demain. Vous pouvez aussi me faire une offre.',
  'Merci pour votre message ! N’hésitez pas si vous avez d’autres questions.',
];

async function loadDb() {
  const raw = await AsyncStorage.getItem(MESSAGES_KEY);
  const db = raw ? JSON.parse(raw) : {};
  return { conversations: db.conversations || [], messages: db.messages || [] };
}
const saveDb = (db) => AsyncStorage.setItem(MESSAGES_KEY, JSON.stringify(db));

const newMessage = (conversationId, senderId, fields) => ({
  id: `msg_${randomId()}`,
  conversationId,
  senderId,
  type: 'text',
  createdAt: new Date().toISOString(),
  ...fields,
});

async function resolve(db, c, meId, products, sold) {
  const product = products.find((p) => p.id === c.productId);
  const msgs = db.messages.filter((m) => m.conversationId === c.id).sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
  const lastRead = c.lastReadAt?.[meId] || 0;
  const myRole = meId === c.sellerId ? 'seller' : 'buyer';
  return {
    ...c,
    product: product
      ? {
          id: product.id,
          title: product.title,
          price: product.price,
          images: product.images || [],
          size: product.size,
          color: product.color,
          category: product.category,
          sellerId: product.sellerId,
          sellerName: product.sellerName,
          sold: sold.has(product.id),
        }
      : null,
    lastMessage: msgs.at(-1) || null,
    myRole,
    otherName: myRole === 'seller' ? c.buyerName || 'Acheteur' : product?.sellerName || c.sellerName || 'Vendeur',
    unreadCount: msgs.filter((m) => m.senderId !== meId && new Date(m.createdAt) > new Date(lastRead)).length,
  };
}

async function findConversation(db, id, userId) {
  const c = db.conversations.find((x) => x.id === id);
  if (!c) throw new ApiError('Conversation introuvable.', 404);
  if (c.buyerId !== userId && c.sellerId !== userId) throw new ApiError("Vous n'avez pas accès à cette conversation.", 403);
  return c;
}

function demoSellerReply(db, c, incoming, product) {
  if (!isDemoSeller(c.sellerId) || incoming.senderId !== c.buyerId) return;
  const at = new Date(new Date(incoming.createdAt).getTime() + 1000).toISOString();
  if (incoming.type === 'offer') {
    const accept = product && incoming.offer.amount >= product.price * DEMO_ACCEPT_RATIO;
    incoming.offer.status = accept ? 'accepted' : 'declined';
    incoming.offer.respondedAt = at;
    db.messages.push(
      newMessage(c.id, c.sellerId, {
        type: 'system',
        content: accept
          ? `Offre acceptée : ${formatDh(incoming.offer.amount)}. L’article est à ce prix dans votre panier.`
          : `Offre refusée. Je peux descendre jusqu’à ${formatDh(Math.ceil((product?.price || 0) * DEMO_ACCEPT_RATIO))}.`,
        createdAt: at,
      })
    );
  } else {
    const count = db.messages.filter((m) => m.conversationId === c.id && m.senderId === c.sellerId && m.type === 'text').length;
    db.messages.push(newMessage(c.id, c.sellerId, { content: DEMO_REPLIES[count % DEMO_REPLIES.length], createdAt: at }));
  }
  c.updatedAt = at;
}

export const mockMessagingApi = {
  async listConversations(token) {
    await delay();
    const user = await getMockUser(token);
    const db = await loadDb();
    const [products, sold] = await Promise.all([mockProductsApi.listAll(), getMockSoldIds()]);
    const mine = db.conversations.filter((c) => c.buyerId === user.id || c.sellerId === user.id);
    const list = await Promise.all(mine.map((c) => resolve(db, c, user.id, products, sold)));
    return list.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
  },

  async getConversation(token, id) {
    await delay(100);
    const user = await getMockUser(token);
    const db = await loadDb();
    const c = await findConversation(db, id, user.id);
    const [products, sold] = await Promise.all([mockProductsApi.listAll(), getMockSoldIds()]);
    return resolve(db, c, user.id, products, sold);
  },

  async startConversation(token, productId) {
    await delay();
    const user = await getMockUser(token);
    const products = await mockProductsApi.listAll();
    const product = products.find((p) => p.id === productId);
    if (!product) throw new ApiError('Annonce introuvable.', 404);
    if (product.sellerId === user.id) throw new ApiError('Vous ne pouvez pas démarrer une conversation avec vous-même.', 400);
    const db = await loadDb();
    let c = db.conversations.find((x) => x.productId === productId && x.buyerId === user.id);
    if (!c) {
      const now = new Date().toISOString();
      c = {
        id: `conv_${randomId()}`,
        productId,
        buyerId: user.id,
        buyerName: `${user.firstName} ${user.lastName}`.trim(),
        sellerId: product.sellerId,
        sellerName: product.sellerName,
        lastReadAt: {},
        createdAt: now,
        updatedAt: now,
      };
      db.conversations.unshift(c);
      await saveDb(db);
    }
    return resolve(db, c, user.id, products, await getMockSoldIds());
  },

  async listMessages(token, id) {
    await delay(150);
    const user = await getMockUser(token);
    const db = await loadDb();
    const c = await findConversation(db, id, user.id);
    c.lastReadAt = { ...(c.lastReadAt || {}), [user.id]: new Date().toISOString() };
    await saveDb(db);
    return db.messages.filter((m) => m.conversationId === id).sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
  },

  async sendMessage(token, id, content) {
    await delay(150);
    const user = await getMockUser(token);
    const text = String(content || '').trim();
    if (!text) throw new ApiError('Le message ne peut pas être vide.', 400);
    if (text.length > MAX_MESSAGE_LENGTH) throw new ApiError(`Le message ne peut pas dépasser ${MAX_MESSAGE_LENGTH} caractères.`, 400);
    const db = await loadDb();
    const c = await findConversation(db, id, user.id);
    const message = newMessage(id, user.id, { content: text });
    db.messages.push(message);
    c.updatedAt = message.createdAt;
    demoSellerReply(db, c, message, null);
    await saveDb(db);
    return message;
  },

  async makeOffer(token, id, amountRaw) {
    await delay(200);
    const user = await getMockUser(token);
    const db = await loadDb();
    const c = await findConversation(db, id, user.id);
    if (c.buyerId !== user.id) throw new ApiError('Seul l’acheteur peut faire une offre.', 403);
    const product = (await mockProductsApi.listAll()).find((p) => p.id === c.productId);
    if (!product) throw new ApiError('Annonce introuvable.', 404);
    if ((await getMockSoldIds()).has(product.id)) throw new ApiError('Cet article a déjà été vendu.', 409);
    const amount = Math.round(Number(amountRaw));
    if (!Number.isFinite(amount) || amount <= 0) throw new ApiError('Montant de l’offre invalide.', 400);
    if (amount >= product.price) throw new ApiError(`Votre offre doit être inférieure au prix (${formatDh(product.price)}).`, 400);
    const min = Math.ceil(product.price * MIN_OFFER_RATIO);
    if (amount < min) throw new ApiError(`Offre trop basse : minimum ${formatDh(min)}.`, 400);

    db.messages
      .filter((m) => m.conversationId === id && m.type === 'offer' && m.offer?.status === 'pending')
      .forEach((m) => (m.offer.status = 'cancelled'));
    const message = newMessage(id, user.id, { type: 'offer', content: `Offre : ${formatDh(amount)}`, offer: { amount, status: 'pending', respondedAt: null } });
    db.messages.push(message);
    c.updatedAt = message.createdAt;
    demoSellerReply(db, c, message, product);
    await saveDb(db);
    return message;
  },

  async respondToOffer(token, id, messageId, action) {
    await delay(200);
    const user = await getMockUser(token);
    const db = await loadDb();
    const c = await findConversation(db, id, user.id);
    if (c.sellerId !== user.id) throw new ApiError('Seul le vendeur peut répondre à une offre.', 403);
    if (!['accept', 'decline'].includes(action)) throw new ApiError('Action invalide (accept ou decline).', 400);
    const message = db.messages.find((m) => m.id === messageId && m.conversationId === id && m.type === 'offer');
    if (!message) throw new ApiError('Offre introuvable.', 404);
    if (message.offer.status !== 'pending') throw new ApiError('Cette offre a déjà reçu une réponse.', 409);
    if (action === 'accept' && (await getMockSoldIds()).has(c.productId)) throw new ApiError('Cet article a déjà été vendu.', 409);
    const now = new Date().toISOString();
    message.offer.status = action === 'accept' ? 'accepted' : 'declined';
    message.offer.respondedAt = now;
    db.messages.push(
      newMessage(id, user.id, {
        type: 'system',
        content: action === 'accept' ? `Offre acceptée : ${formatDh(message.offer.amount)}. L’article est à ce prix dans votre panier.` : `Offre de ${formatDh(message.offer.amount)} refusée.`,
        createdAt: now,
      })
    );
    c.updatedAt = now;
    await saveDb(db);
    return message;
  },
};
