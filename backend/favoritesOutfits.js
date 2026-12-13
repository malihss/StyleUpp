// Routes REST des favoris et des tenues (Étudiant 3).
const crypto = require('crypto');

const MAX_OUTFIT_NAME = 60;
const MIN_OUTFIT_NAME = 2;
const MAX_OUTFIT_DESCRIPTION = 300;
const MAX_OUTFIT_ITEMS = 20;

const uniqueStrings = (arr) => [...new Set((Array.isArray(arr) ? arr : []).map((x) => String(x || '').trim()).filter(Boolean))];

function ensureCollections(db) {
  if (!db.favorites || typeof db.favorites !== 'object' || Array.isArray(db.favorites)) db.favorites = {};
  if (!Array.isArray(db.outfits)) db.outfits = [];
  if (!Array.isArray(db.products)) db.products = [];
  return db;
}

function resolveFavorites(db, userId) {
  ensureCollections(db);
  const rawIds = uniqueStrings(db.favorites[userId]);
  const productMap = new Map(db.products.map((p) => [p.id, p]));
  const items = rawIds.map((id) => productMap.get(id)).filter(Boolean);
  return {
    productIds: items.map((p) => p.id),
    items,
  };
}

function resolveOutfit(db, outfit) {
  ensureCollections(db);
  const productMap = new Map(db.products.map((p) => [p.id, p]));
  const products = uniqueStrings(outfit.productIds).map((id) => productMap.get(id)).filter(Boolean);
  const totalPrice = Math.round(products.reduce((sum, p) => sum + Number(p.price || 0), 0) * 100) / 100;
  return {
    ...outfit,
    products,
    totalPrice,
  };
}

function validateOutfit(body, products) {
  const name = String(body?.name || '').trim();
  const description = String(body?.description || '').trim();
  const productIds = uniqueStrings(body?.productIds);

  if (name.length < MIN_OUTFIT_NAME || name.length > MAX_OUTFIT_NAME) {
    return `Le nom de la tenue doit contenir entre ${MIN_OUTFIT_NAME} et ${MAX_OUTFIT_NAME} caractères.`;
  }
  if (description.length > MAX_OUTFIT_DESCRIPTION) {
    return `La description ne doit pas dépasser ${MAX_OUTFIT_DESCRIPTION} caractères.`;
  }
  if (!productIds.length) {
    return 'Sélectionnez au moins un vêtement pour enregistrer une tenue.';
  }
  if (productIds.length > MAX_OUTFIT_ITEMS) {
    return `Une tenue peut contenir au maximum ${MAX_OUTFIT_ITEMS} vêtements.`;
  }
  const existingIds = new Set((products || []).map((p) => p.id));
  const missing = productIds.filter((id) => !existingIds.has(id));
  if (missing.length) {
    return 'Un ou plusieurs vêtements sélectionnés sont introuvables.';
  }
  return null;
}

module.exports = function registerFavoritesOutfitsRoutes(app, { loadDb, saveDb, requireAuth }) {
  // Initialise les collections "favorites" et "outfits" dans db.json si absentes
  const db0 = ensureCollections(loadDb());
  saveDb(db0);

  const findOwnedOutfit = (req, res) => {
    ensureCollections(req.db);
    const outfit = req.db.outfits.find((o) => o.id === req.params.id);
    if (!outfit) {
      res.status(404).json({ message: 'Tenue introuvable.' });
      return null;
    }
    if (outfit.userId !== req.user.id) {
      res.status(403).json({ message: "Vous n'avez pas accès à cette tenue." });
      return null;
    }
    return outfit;
  };

  // ---------- FAVORIS ----------

  // GET /api/favorites -> { productIds: [string], items: [product] }
  app.get('/api/favorites', requireAuth, (req, res) => {
    res.json(resolveFavorites(req.db, req.user.id));
  });

  // POST /api/favorites  body { productId }
  const handleAddFavorite = (req, res) => {
    ensureCollections(req.db);
    const productId = String(req.params.productId || req.body?.productId || '').trim();
    if (!productId) return res.status(400).json({ message: 'Identifiant du vêtement manquant.' });

    const product = req.db.products.find((p) => p.id === productId);
    if (!product) return res.status(404).json({ message: 'Vêtement introuvable.' });

    const current = uniqueStrings(req.db.favorites[req.user.id]);
    const alreadyAdded = current.includes(productId);
    req.db.favorites[req.user.id] = alreadyAdded ? current : [productId, ...current];
    saveDb(req.db);

    res.status(alreadyAdded ? 200 : 201).json({
      message: alreadyAdded ? 'Ce vêtement est déjà dans vos favoris.' : 'Vêtement ajouté aux favoris.',
      product,
      ...resolveFavorites(req.db, req.user.id),
    });
  };

  app.post('/api/favorites', requireAuth, handleAddFavorite);
  app.post('/api/favorites/:productId', requireAuth, handleAddFavorite);

  // DELETE /api/favorites/:productId
  app.delete('/api/favorites/:productId', requireAuth, (req, res) => {
    ensureCollections(req.db);
    const productId = String(req.params.productId || '').trim();
    const current = uniqueStrings(req.db.favorites[req.user.id]);
    req.db.favorites[req.user.id] = current.filter((id) => id !== productId);
    saveDb(req.db);

    res.json({
      message: 'Vêtement retiré des favoris.',
      ...resolveFavorites(req.db, req.user.id),
    });
  });

  // ---------- TENUES (OUTFITS) ----------

  // GET /api/outfits -> [outfit]
  app.get('/api/outfits', requireAuth, (req, res) => {
    ensureCollections(req.db);
    const mine = req.db.outfits
      .filter((o) => o.userId === req.user.id)
      .sort((a, b) => new Date(b.updatedAt || b.createdAt) - new Date(a.updatedAt || a.createdAt))
      .map((o) => resolveOutfit(req.db, o));
    res.json(mine);
  });

  // GET /api/outfits/:id -> outfit
  app.get('/api/outfits/:id', requireAuth, (req, res) => {
    const outfit = findOwnedOutfit(req, res);
    if (!outfit) return;
    res.json(resolveOutfit(req.db, outfit));
  });

  // POST /api/outfits  body { name, description?, productIds }
  app.post('/api/outfits', requireAuth, (req, res) => {
    ensureCollections(req.db);
    const error = validateOutfit(req.body || {}, req.db.products);
    if (error) return res.status(400).json({ message: error });

    const now = new Date().toISOString();
    const outfit = {
      id: 'o_' + crypto.randomUUID(),
      userId: req.user.id,
      name: String(req.body.name).trim(),
      description: String(req.body.description || '').trim(),
      productIds: uniqueStrings(req.body.productIds),
      createdAt: now,
      updatedAt: now,
    };
    req.db.outfits.unshift(outfit);
    saveDb(req.db);

    res.status(201).json(resolveOutfit(req.db, outfit));
  });

  // PUT /api/outfits/:id  body { name?, description?, productIds? }
  app.put('/api/outfits/:id', requireAuth, (req, res) => {
    const outfit = findOwnedOutfit(req, res);
    if (!outfit) return;

    const merged = {
      ...outfit,
      ...(req.body?.name !== undefined ? { name: req.body.name } : {}),
      ...(req.body?.description !== undefined ? { description: req.body.description } : {}),
      ...(req.body?.productIds !== undefined ? { productIds: req.body.productIds } : {}),
    };
    const error = validateOutfit(merged, req.db.products);
    if (error) return res.status(400).json({ message: error });

    outfit.name = String(merged.name).trim();
    outfit.description = String(merged.description || '').trim();
    outfit.productIds = uniqueStrings(merged.productIds);
    outfit.updatedAt = new Date().toISOString();
    saveDb(req.db);

    res.json(resolveOutfit(req.db, outfit));
  });

  // DELETE /api/outfits/:id
  app.delete('/api/outfits/:id', requireAuth, (req, res) => {
    const outfit = findOwnedOutfit(req, res);
    if (!outfit) return;
    req.db.outfits = req.db.outfits.filter((o) => o.id !== outfit.id);
    saveDb(req.db);
    res.json({ message: 'Tenue supprimée.' });
  });
};
