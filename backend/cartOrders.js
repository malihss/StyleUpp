// Routes REST du panier et des commandes (Étudiant 4).
//
//   GET    /api/cart                  -> cart
//   POST   /api/cart                  { productId }            -> cart (201, ou 200 si déjà présent)
//   DELETE /api/cart/:productId       -> cart
//   DELETE /api/cart                  -> cart (vidé)
//   POST   /api/orders                { shipping, payment }    -> order (201)  | 400 | 409 { unavailable: [...] }
//   GET    /api/orders                -> [order]  (les plus récentes d'abord)
//   GET    /api/orders/:id            -> order    | 403 | 404
//   PATCH  /api/orders/:id/cancel     -> order    | 409 si déjà expédiée
//   POST   /api/orders/:id/advance    -> order    (SIMULATION : passe au statut suivant)
//   GET    /api/users/me/sales        -> { sales: [sale], count, revenue }  (articles que j'ai vendus)
//
// Une offre acceptée dans la messagerie fixe le prix de l'article pour l'acheteur (line.originalPrice = ancien prix).
//
// cart  = { items: [line], itemCount, unavailableCount, subtotal, shipping, total, missingForFreeShipping }
// line  = { productId, title, price, image, size, color, category, sellerName, addedAt, available, reason, message }
// order = { id, orderNumber, userId, items: [orderLine], itemCount, subtotal, shipping, total, status,
//           shippingAddress, payment, history: [{ status, at }], createdAt, updatedAt }
//
// Un article est "indisponible" s'il a été supprimé par son vendeur (reason "deleted"),
// déjà acheté dans une commande non annulée (reason "sold") ou s'il appartient à l'acheteur (reason "own").
// Les commandes annulées libèrent leurs articles.
const crypto = require('crypto');
const { soldProductIds, acceptedOfferAmount } = require('./marketplace');

const SHIPPING_FEE = 30;
const FREE_SHIPPING_THRESHOLD = 500;
const STATUS_FLOW = ['pending', 'confirmed', 'shipped', 'delivered'];
const CANCELLABLE = ['pending', 'confirmed'];
const PAYMENT_METHODS = ['card', 'cash'];
const MAX_CART_ITEMS = 30;

const REASON_MESSAGES = {
  deleted: 'Cette annonce a été supprimée par le vendeur.',
  sold: 'Cet article a déjà été vendu.',
  own: "C'est votre propre annonce.",
};

const round2 = (n) => Math.round(Number(n || 0) * 100) / 100;
const shippingFor = (subtotal) => (subtotal <= 0 || subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FEE);

function ensureCollections(db) {
  if (!db.carts || typeof db.carts !== 'object' || Array.isArray(db.carts)) db.carts = {};
  if (!Array.isArray(db.orders)) db.orders = [];
  if (!Array.isArray(db.products)) db.products = [];
  return db;
}

// Raison d'indisponibilité (ou null si l'article peut être acheté par cet utilisateur).
function unavailableReason(product, userId, sold) {
  if (!product) return 'deleted';
  if (product.sellerId === userId) return 'own';
  if (sold.has(product.id)) return 'sold';
  return null;
}

function computeTotals(lines) {
  const valid = lines.filter((l) => l.available);
  const subtotal = round2(valid.reduce((s, l) => s + Number(l.price || 0), 0));
  const shipping = shippingFor(subtotal);
  return {
    itemCount: valid.length,
    unavailableCount: lines.length - valid.length,
    subtotal,
    shipping,
    total: round2(subtotal + shipping),
    missingForFreeShipping: subtotal > 0 && subtotal < FREE_SHIPPING_THRESHOLD ? round2(FREE_SHIPPING_THRESHOLD - subtotal) : 0,
  };
}

function resolveCart(db, userId) {
  ensureCollections(db);
  const sold = soldProductIds(db);
  const productMap = new Map(db.products.map((p) => [p.id, p]));
  const items = (db.carts[userId] || []).map((entry) => {
    const product = productMap.get(entry.productId);
    const reason = unavailableReason(product, userId, sold);
    const offer = product ? acceptedOfferAmount(db, userId, product.id) : null;
    const listPrice = product ? product.price : entry.price;
    return {
      productId: entry.productId,
      title: product ? product.title : entry.title,
      price: offer != null && offer < listPrice ? offer : listPrice,
      originalPrice: offer != null && offer < listPrice ? listPrice : null,
      sellerId: product ? product.sellerId : entry.sellerId || null,
      image: product ? product.images?.[0] || null : entry.image || null,
      size: product ? product.size : entry.size,
      color: product ? product.color : entry.color,
      category: product ? product.category : entry.category,
      sellerName: product ? product.sellerName : entry.sellerName,
      addedAt: entry.addedAt,
      available: !reason,
      reason,
      message: reason ? REASON_MESSAGES[reason] : null,
    };
  });
  return { items, ...computeTotals(items) };
}

// ---------- Validation ----------
function validateShipping(s) {
  const errors = {};
  const fullName = String(s?.fullName || '').trim();
  const phone = String(s?.phone || '').replace(/[\s.\-()]/g, '');
  if (fullName.length < 3) errors.fullName = 'Indiquez votre nom complet.';
  if (!/^\+?\d{9,15}$/.test(phone)) errors.phone = 'Numéro de téléphone invalide (9 à 15 chiffres).';
  if (String(s?.address || '').trim().length < 5) errors.address = 'Indiquez votre adresse de livraison.';
  if (String(s?.city || '').trim().length < 2) errors.city = 'Indiquez votre ville.';
  return errors;
}

function validatePayment(p) {
  if (!p || !PAYMENT_METHODS.includes(p.method)) return 'Choisissez un mode de paiement (card ou cash).';
  if (p.method === 'card' && !/^\d{4}$/.test(String(p.last4 || ''))) return 'Paiement par carte refusé : carte non renseignée.';
  return null;
}

const orderNumber = () => {
  const d = new Date();
  const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  return `SU-${ymd}-${crypto.randomInt(1000, 10000)}`;
};

module.exports = function registerCartOrdersRoutes(app, { loadDb, saveDb, requireAuth }) {
  saveDb(ensureCollections(loadDb()));

  const findOwnedOrder = (req, res) => {
    ensureCollections(req.db);
    const order = req.db.orders.find((o) => o.id === req.params.id);
    if (!order) {
      res.status(404).json({ message: 'Commande introuvable.' });
      return null;
    }
    if (order.userId !== req.user.id) {
      res.status(403).json({ message: "Vous n'avez pas accès à cette commande." });
      return null;
    }
    return order;
  };

  // ---------- PANIER ----------
  app.get('/api/cart', requireAuth, (req, res) => res.json(resolveCart(req.db, req.user.id)));

  app.post('/api/cart', requireAuth, (req, res) => {
    ensureCollections(req.db);
    const productId = String(req.body?.productId || '').trim();
    if (!productId) return res.status(400).json({ message: "Identifiant de l'article manquant." });

    const product = req.db.products.find((p) => p.id === productId);
    if (!product) return res.status(404).json({ message: 'Annonce introuvable : elle a peut-être été supprimée.' });
    if (product.sellerId === req.user.id) {
      return res.status(400).json({ message: 'Vous ne pouvez pas acheter votre propre annonce.' });
    }
    if (soldProductIds(req.db).has(productId)) {
      return res.status(409).json({ message: REASON_MESSAGES.sold });
    }

    const current = req.db.carts[req.user.id] || [];
    const already = current.some((l) => l.productId === productId);
    if (!already && current.length >= MAX_CART_ITEMS) {
      return res.status(400).json({ message: `Votre panier ne peut pas contenir plus de ${MAX_CART_ITEMS} articles.` });
    }
    if (!already) {
      current.unshift({
        productId,
        title: product.title,
        price: product.price,
        image: product.images?.[0] || null,
        size: product.size,
        color: product.color,
        category: product.category,
        sellerName: product.sellerName,
        addedAt: new Date().toISOString(),
      });
      req.db.carts[req.user.id] = current;
      saveDb(req.db);
    }
    res.status(already ? 200 : 201).json({
      message: already ? 'Cet article est déjà dans votre panier.' : 'Article ajouté au panier.',
      ...resolveCart(req.db, req.user.id),
    });
  });

  app.delete('/api/cart/:productId', requireAuth, (req, res) => {
    ensureCollections(req.db);
    req.db.carts[req.user.id] = (req.db.carts[req.user.id] || []).filter((l) => l.productId !== req.params.productId);
    saveDb(req.db);
    res.json({ message: 'Article retiré du panier.', ...resolveCart(req.db, req.user.id) });
  });

  app.delete('/api/cart', requireAuth, (req, res) => {
    ensureCollections(req.db);
    req.db.carts[req.user.id] = [];
    saveDb(req.db);
    res.json({ message: 'Panier vidé.', ...resolveCart(req.db, req.user.id) });
  });

  // ---------- COMMANDES ----------
  app.post('/api/orders', requireAuth, (req, res) => {
    ensureCollections(req.db);
    const shippingErrors = validateShipping(req.body?.shipping);
    if (Object.keys(shippingErrors).length) {
      return res.status(400).json({ message: Object.values(shippingErrors)[0], errors: shippingErrors });
    }
    const paymentError = validatePayment(req.body?.payment);
    if (paymentError) return res.status(400).json({ message: paymentError });

    const cart = resolveCart(req.db, req.user.id);
    if (!cart.items.length) return res.status(400).json({ message: 'Votre panier est vide.' });

    const unavailable = cart.items.filter((l) => !l.available);
    if (unavailable.length) {
      return res.status(409).json({
        message:
          unavailable.length === 1
            ? `« ${unavailable[0].title} » n'est plus disponible. Retirez-le de votre panier pour continuer.`
            : `${unavailable.length} articles ne sont plus disponibles. Retirez-les de votre panier pour continuer.`,
        unavailable: unavailable.map(({ productId, title, reason, message }) => ({ productId, title, reason, message })),
      });
    }

    const now = new Date().toISOString();
    const pay = req.body.payment;
    const ship = req.body.shipping;
    const order = {
      id: 'ord_' + crypto.randomUUID(),
      orderNumber: orderNumber(),
      userId: req.user.id,
      items: cart.items.map(({ productId, title, price, originalPrice, image, size, color, category, sellerId, sellerName }) => ({
        productId, title, price, originalPrice, image, size, color, category, sellerId, sellerName,
      })),
      itemCount: cart.itemCount,
      subtotal: cart.subtotal,
      shipping: cart.shipping,
      total: cart.total,
      status: 'pending',
      shippingAddress: {
        fullName: String(ship.fullName).trim(),
        phone: String(ship.phone).trim(),
        address: String(ship.address).trim(),
        city: String(ship.city).trim(),
      },
      // Paiement SIMULÉ : aucun service de paiement réel, aucune donnée de carte reçue ni stockée (seulement les 4 derniers chiffres).
      payment:
        pay.method === 'card'
          ? { method: 'card', status: 'paid', last4: String(pay.last4), reference: 'SIM-' + crypto.randomBytes(4).toString('hex').toUpperCase(), simulated: true }
          : { method: 'cash', status: 'pending', simulated: true },
      history: [{ status: 'pending', at: now }],
      createdAt: now,
      updatedAt: now,
    };
    req.db.orders.unshift(order);
    req.db.carts[req.user.id] = []; // le panier est vidé une fois la commande enregistrée
    saveDb(req.db);
    res.status(201).json(order);
  });

  app.get('/api/orders', requireAuth, (req, res) => {
    ensureCollections(req.db);
    res.json(
      req.db.orders
        .filter((o) => o.userId === req.user.id)
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    );
  });

  app.get('/api/orders/:id', requireAuth, (req, res) => {
    const order = findOwnedOrder(req, res);
    if (order) res.json(order);
  });

  app.patch('/api/orders/:id/cancel', requireAuth, (req, res) => {
    const order = findOwnedOrder(req, res);
    if (!order) return;
    if (!CANCELLABLE.includes(order.status)) {
      return res.status(409).json({
        message: order.status === 'cancelled' ? 'Cette commande est déjà annulée.' : "Cette commande ne peut plus être annulée (déjà expédiée ou livrée).",
      });
    }
    const now = new Date().toISOString();
    order.status = 'cancelled';
    order.updatedAt = now;
    order.history.push({ status: 'cancelled', at: now });
    if (order.payment.method === 'card') order.payment.status = 'refunded';
    saveDb(req.db);
    res.json(order);
  });

  // Mes ventes : lignes de commandes (non annulées) dont je suis le vendeur
  app.get('/api/users/me/sales', requireAuth, (req, res) => {
    ensureCollections(req.db);
    const productSeller = new Map(req.db.products.map((p) => [p.id, p.sellerId]));
    const sales = [];
    for (const o of req.db.orders) {
      if (o.status === 'cancelled') continue;
      for (const l of o.items) {
        const sellerId = l.sellerId || productSeller.get(l.productId);
        if (sellerId !== req.user.id) continue;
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
      }
    }
    sales.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    res.json({ sales, count: sales.length, revenue: round2(sales.reduce((sum, x) => sum + Number(x.price || 0), 0)) });
  });

  // SIMULATION : fait avancer la commande (en production, ce serait le vendeur / le transporteur).
  app.post('/api/orders/:id/advance', requireAuth, (req, res) => {
    const order = findOwnedOrder(req, res);
    if (!order) return;
    const i = STATUS_FLOW.indexOf(order.status);
    if (i < 0 || i === STATUS_FLOW.length - 1) {
      return res.status(409).json({ message: 'Cette commande ne peut plus changer de statut.' });
    }
    const now = new Date().toISOString();
    order.status = STATUS_FLOW[i + 1];
    order.updatedAt = now;
    order.history.push({ status: order.status, at: now });
    if (order.status === 'delivered' && order.payment.method === 'cash') order.payment.status = 'paid';
    saveDb(req.db);
    res.json(order);
  });
};
