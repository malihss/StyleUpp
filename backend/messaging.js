const crypto = require('crypto');
const registerAssistantRoutes = require('./chatbot');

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

function resolveConversation(db, conversation) {
  const buyer = db.users.find((u) => u.id === conversation.buyerId);
  const seller = db.users.find((u) => u.id === conversation.sellerId);
  const product = (db.products || []).find((p) => p.id === conversation.productId);
  const conversationMessages = db.messages
    .filter((m) => m.conversationId === conversation.id)
    .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
  const lastMessage = conversationMessages.at(-1) || null;

  return {
    ...conversation,
    buyer: publicUser(buyer),
    seller: publicUser(seller),
    product: product
      ? {
          id: product.id,
          title: product.title,
          price: product.price,
          images: product.images || [],
          size: product.size,
          color: product.color,
          sellerId: product.sellerId,
          sellerName: product.sellerName,
        }
      : null,
    lastMessage,
  };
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
      .map((c) => resolveConversation(req.db, c))
      .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
    res.json(conversations);
  });

  app.get('/api/conversations/:id', requireAuth, (req, res) => {
    const conversation = findAuthorizedConversation(req, res);
    if (!conversation) return;
    res.json(resolveConversation(req.db, conversation));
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
        createdAt: now,
        updatedAt: now,
      };
      req.db.conversations.unshift(conversation);
      saveDb(req.db);
      created = true;
    }

    res.status(created ? 201 : 200).json(resolveConversation(req.db, conversation));
  });

  app.get('/api/conversations/:id/messages', requireAuth, (req, res) => {
    const conversation = findAuthorizedConversation(req, res);
    if (!conversation) return;
    const messages = req.db.messages
      .filter((m) => m.conversationId === conversation.id)
      .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    res.json(messages);
  });

  app.post('/api/conversations/:id/messages', requireAuth, (req, res) => {
    const conversation = findAuthorizedConversation(req, res);
    if (!conversation) return;

    const content = String(req.body?.content || '').trim();
    if (!content) {
      return res.status(400).json({ message: 'Le message ne peut pas être vide.' });
    }
    if (content.length > 2000) {
      return res.status(400).json({ message: 'Le message ne peut pas dépasser 2000 caractères.' });
    }

    const now = new Date().toISOString();
    const message = {
      id: 'msg_' + crypto.randomUUID(),
      conversationId: conversation.id,
      senderId: req.user.id,
      content,
      createdAt: now,
    };
    req.db.messages.push(message);
    conversation.updatedAt = now;
    saveDb(req.db);
    res.status(201).json(message);
  });

  registerAssistantRoutes(app, { loadDb, requireAuth });
};
