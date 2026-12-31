// Messagerie acheteur ↔ vendeur + offres de prix (Étudiant 5) et routes de l'assistant (chatbot.js).
//
//   GET    /api/conversations                                   -> [conversation]   (les plus récentes d'abord)
//   GET    /api/conversations/:id                               -> conversation      | 403 | 404
//   POST   /api/conversations                 { productId }     -> conversation      (201 créée, 200 si elle existait)
//   GET    /api/conversations/:id/messages                      -> [message]         (marque la conversation comme lue)
//   POST   /api/conversations/:id/messages    { content }       -> message (201)
//   POST   /api/conversations/:id/offers      { amount }        -> message (201)     (acheteur uniquement)
//   POST   /api/conversations/:id/offers/:messageId/respond { action: 'accept' | 'decline' } -> message (vendeur uniquement)
//
// conversation = { id, productId, buyerId, sellerId, buyer, seller, product, lastMessage, unreadCount,
//                  otherName, myRole: 'buyer' | 'seller', createdAt, updatedAt }
// message      = { id, conversationId, senderId, type: 'text' | 'offer' | 'system', content,
//                  offer?: { amount, status: 'pending' | 'accepted' | 'declined' | 'cancelled', respondedAt }, createdAt }
//
// Une offre acceptée fixe le prix de l'article pour cet acheteur dans le panier (voir marketplace.js / cartOrders.js).
// Les vendeurs de démo (u_seed1...) répondent automatiquement aux messages et aux offres.
const crypto = require('crypto');
const registerAssistantRoutes = require('./chatbot');
const { soldProductIds, isDemoSeller, MIN_OFFER_RATIO, DEMO_ACCEPT_RATIO, DEMO_REPLIES } = require('./marketplace');

const MAX_MESSAGE_LENGTH = 2000;

function ensureCollections(db) {
  if (!Array.isArray(db.conversations)) db.conversations = [];
  if (!Array.isArray(db.messages)) db.messages = [];
  return db;
}

function publicUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    firstName: user.firstName,
    lastName: user.lastName,
    avatarUrl: user.avatarUrl || '',
  };
}

const fullName = (u) => (u ? `${u.firstName || ''} ${u.lastName || ''}`.trim() : '');
const formatDh = (n) => `${Number(n).toLocaleString('fr-FR')} DH`;
const newMessage = (conversationId, senderId, fields) => ({
  id: 'msg_' + crypto.randomUUID(),
  conversationId,
  senderId,
  type: 'text',
  createdAt: new Date().toISOString(),
  ...fields,
});

function resolveConversation(db, conversation, meId) {
  const buyer = db.users.find((u) => u.id === conversation.buyerId);
  const seller = db.users.find((u) => u.id === conversation.sellerId);
  const product = (db.products || []).find((p) => p.id === conversation.productId);
  const conversationMessages = db.messages
    .filter((m) => m.conversationId === conversation.id)
    .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
  const lastMessage = conversationMessages.at(-1) || null;
  const lastRead = conversation.lastReadAt?.[meId] || 0;
  const myRole = meId === conversation.sellerId ? 'seller' : 'buyer';
  const sellerName = fullName(seller) || product?.sellerName || 'Vendeur';
  const buyerName = fullName(buyer) || 'Acheteur';

  return {
    ...conversation,
    buyer: publicUser(buyer),
    seller: publicUser(seller) || { id: conversation.sellerId, firstName: sellerName, lastName: '', avatarUrl: '' },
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
          sold: soldProductIds(db).has(product.id),
        }
      : null,
    lastMessage,
    myRole,
    otherName: myRole === 'seller' ? buyerName : sellerName,
    unreadCount: conversationMessages.filter((m) => m.senderId !== meId && new Date(m.createdAt) > new Date(lastRead)).length,
  };
}

// Réponses automatiques des vendeurs de démo (pour tester seul)
function demoSellerReply(db, conversation, incoming) {
  if (!isDemoSeller(conversation.sellerId) || incoming.senderId !== conversation.buyerId) return;
  const at = new Date(new Date(incoming.createdAt).getTime() + 1000).toISOString();
  if (incoming.type === 'offer') {
    const product = (db.products || []).find((p) => p.id === conversation.productId);
    const accept = product && incoming.offer.amount >= product.price * DEMO_ACCEPT_RATIO;
    incoming.offer.status = accept ? 'accepted' : 'declined';
    incoming.offer.respondedAt = at;
    db.messages.push(
      newMessage(conversation.id, conversation.sellerId, {
        type: 'system',
        content: accept
          ? `Offre acceptée : ${formatDh(incoming.offer.amount)}. L’article est à ce prix dans votre panier.`
          : `Offre refusée. Je peux descendre jusqu’à ${formatDh(Math.ceil((product?.price || 0) * DEMO_ACCEPT_RATIO))}.`,
        createdAt: at,
      })
    );
  } else {
    const count = db.messages.filter((m) => m.conversationId === conversation.id && m.senderId === conversation.sellerId && m.type === 'text').length;
    db.messages.push(newMessage(conversation.id, conversation.sellerId, { content: DEMO_REPLIES[count % DEMO_REPLIES.length], createdAt: at }));
  }
  conversation.updatedAt = at;
}

module.exports = function registerMessagingRoutes(app, { loadDb, saveDb, requireAuth }) {
  const initialDb = ensureCollections(loadDb());
  saveDb(initialDb);

  const findAuthorizedConversation = (req, res) => {
    ensureCollections(req.db);
    const conversation = req.db.conversations.find((c) => c.id === req.params.id);
    if (!conversation) {
      res.status(404).json({ message: 'Conversation introuvable.' });
      return null;
    }
    if (conversation.buyerId !== req.user.id && conversation.sellerId !== req.user.id) {
      res.status(403).json({ message: "Vous n'avez pas accès à cette conversation." });
      return null;
    }
    return conversation;
  };

  app.get('/api/conversations', requireAuth, (req, res) => {
    ensureCollections(req.db);
    const conversations = req.db.conversations
      .filter((c) => c.buyerId === req.user.id || c.sellerId === req.user.id)
      .map((c) => resolveConversation(req.db, c, req.user.id))
      .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
    res.json(conversations);
  });

  app.get('/api/conversations/:id', requireAuth, (req, res) => {
    const conversation = findAuthorizedConversation(req, res);
    if (!conversation) return;
    res.json(resolveConversation(req.db, conversation, req.user.id));
  });

  app.post('/api/conversations', requireAuth, (req, res) => {
    ensureCollections(req.db);
    const productId = String(req.body?.productId || '').trim();
    if (!productId) {
      return res.status(400).json({ message: 'Identifiant du vêtement obligatoire.' });
    }

    const product = (req.db.products || []).find((p) => p.id === productId);
    if (!product) {
      return res.status(404).json({ message: 'Annonce introuvable.' });
    }
    if (product.sellerId === req.user.id) {
      return res.status(400).json({ message: 'Vous ne pouvez pas démarrer une conversation avec vous-même.' });
    }

    let conversation = req.db.conversations.find(
      (c) => c.productId === productId && c.buyerId === req.user.id && c.sellerId === product.sellerId
    );
    let created = false;
    const now = new Date().toISOString();

    if (!conversation) {
      conversation = {
        id: 'conv_' + crypto.randomUUID(),
        productId,
        buyerId: req.user.id,
        sellerId: product.sellerId,
        lastReadAt: {},
        createdAt: now,
        updatedAt: now,
      };
      req.db.conversations.unshift(conversation);
      saveDb(req.db);
      created = true;
    }

    res.status(created ? 201 : 200).json(resolveConversation(req.db, conversation, req.user.id));
  });

  app.get('/api/conversations/:id/messages', requireAuth, (req, res) => {
    const conversation = findAuthorizedConversation(req, res);
    if (!conversation) return;
    const messages = req.db.messages
      .filter((m) => m.conversationId === conversation.id)
      .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    conversation.lastReadAt = { ...(conversation.lastReadAt || {}), [req.user.id]: new Date().toISOString() };
    saveDb(req.db);
    res.json(messages.map((m) => ({ type: 'text', ...m })));
  });

  app.post('/api/conversations/:id/messages', requireAuth, (req, res) => {
    const conversation = findAuthorizedConversation(req, res);
    if (!conversation) return;

    const content = String(req.body?.content || '').trim();
    if (!content) {
      return res.status(400).json({ message: 'Le message ne peut pas être vide.' });
    }
    if (content.length > MAX_MESSAGE_LENGTH) {
      return res.status(400).json({ message: `Le message ne peut pas dépasser ${MAX_MESSAGE_LENGTH} caractères.` });
    }

    const message = newMessage(conversation.id, req.user.id, { content });
    req.db.messages.push(message);
    conversation.updatedAt = message.createdAt;
    demoSellerReply(req.db, conversation, message);
    saveDb(req.db);
    res.status(201).json(message);
  });

  // ---------- Offres de prix ----------
  app.post('/api/conversations/:id/offers', requireAuth, (req, res) => {
    const conversation = findAuthorizedConversation(req, res);
    if (!conversation) return;
    if (conversation.buyerId !== req.user.id) {
      return res.status(403).json({ message: 'Seul l’acheteur peut faire une offre.' });
    }
    const product = (req.db.products || []).find((p) => p.id === conversation.productId);
    if (!product) return res.status(404).json({ message: 'Annonce introuvable.' });
    if (soldProductIds(req.db).has(product.id)) return res.status(409).json({ message: 'Cet article a déjà été vendu.' });

    const amount = Math.round(Number(req.body?.amount));
    if (!Number.isFinite(amount) || amount <= 0) return res.status(400).json({ message: 'Montant de l’offre invalide.' });
    if (amount >= product.price) return res.status(400).json({ message: `Votre offre doit être inférieure au prix (${formatDh(product.price)}).` });
    const min = Math.ceil(product.price * MIN_OFFER_RATIO);
    if (amount < min) return res.status(400).json({ message: `Offre trop basse : minimum ${formatDh(min)}.` });

    // Une seule offre en attente à la fois : la précédente est annulée
    req.db.messages
      .filter((m) => m.conversationId === conversation.id && m.type === 'offer' && m.offer?.status === 'pending')
      .forEach((m) => (m.offer.status = 'cancelled'));

    const message = newMessage(conversation.id, req.user.id, {
      type: 'offer',
      content: `Offre : ${formatDh(amount)}`,
      offer: { amount, status: 'pending', respondedAt: null },
    });
    req.db.messages.push(message);
    conversation.updatedAt = message.createdAt;
    demoSellerReply(req.db, conversation, message);
    saveDb(req.db);
    res.status(201).json(message);
  });

  app.post('/api/conversations/:id/offers/:messageId/respond', requireAuth, (req, res) => {
    const conversation = findAuthorizedConversation(req, res);
    if (!conversation) return;
    if (conversation.sellerId !== req.user.id) {
      return res.status(403).json({ message: 'Seul le vendeur peut répondre à une offre.' });
    }
    const action = req.body?.action;
    if (!['accept', 'decline'].includes(action)) return res.status(400).json({ message: 'Action invalide (accept ou decline).' });
    const message = req.db.messages.find((m) => m.id === req.params.messageId && m.conversationId === conversation.id && m.type === 'offer');
    if (!message) return res.status(404).json({ message: 'Offre introuvable.' });
    if (message.offer.status !== 'pending') return res.status(409).json({ message: 'Cette offre a déjà reçu une réponse.' });
    if (action === 'accept' && soldProductIds(req.db).has(conversation.productId)) {
      return res.status(409).json({ message: 'Cet article a déjà été vendu.' });
    }

    const now = new Date().toISOString();
    message.offer.status = action === 'accept' ? 'accepted' : 'declined';
    message.offer.respondedAt = now;
    req.db.messages.push(
      newMessage(conversation.id, req.user.id, {
        type: 'system',
        content:
          action === 'accept'
            ? `Offre acceptée : ${formatDh(message.offer.amount)}. L’article est à ce prix dans votre panier.`
            : `Offre de ${formatDh(message.offer.amount)} refusée.`,
        createdAt: now,
      })
    );
    conversation.updatedAt = now;
    saveDb(req.db);
    res.json(message);
  });

  registerAssistantRoutes(app, { loadDb, requireAuth });
};
