// Routes REST du catalogue et des annonces (Étudiant 2).
const crypto = require('crypto');
const channel3 = require('./channel3');
const { soldProductIds } = require('./marketplace');
const fs = require('fs');
const path = require('path');

const CATEGORIES = [
  { id: 'robes', label: 'Robes' },
  { id: 'hauts', label: 'Hauts' },
  { id: 'pantalons', label: 'Pantalons' },
  { id: 'vestes', label: 'Vestes' },
  { id: 'chaussures', label: 'Chaussures' },
  { id: 'accessoires', label: 'Accessoires' },
];
const SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL', '36', '37', '38', '39', '40', '41', '42', 'Unique'];
const COLORS = ['noir', 'blanc', 'beige', 'marron', 'bordeaux', 'rouge', 'rose', 'bleu', 'vert', 'gris'];
const CONDITIONS = ['neuf', 'tres-bon', 'bon', 'correct'];
const MAX_PHOTOS = 4;

const UPLOAD_DIR = path.join(__dirname, 'uploads');
const daysAgo = (n) => new Date(Date.now() - n * 86400000).toISOString();

// 30 annonces de démonstration (identiques au mode mock de l'app), avec leurs photos (Unsplash).
// Channel3 ne sert plus que pour les annonces sans photo.
const SEED = require('./data/seedProducts.json');
function seedProducts(demoUserId) {
  return SEED.map(({ ageDays, ...p }) => ({
    ...p,
    sellerId: p.sellerId === 'u_demo' ? demoUserId : p.sellerId,
    images: p.images || [],
    createdAt: daysAgo(ageDays),
    updatedAt: daysAgo(ageDays),
  }));
}

const CATEGORY_PHOTO_QUERIES = {
  robes: 'dresses on hangers',
  hauts: 'folded sweaters shelf',
  pantalons: 'jeans stack',
  vestes: 'coats on clothing rack',
  chaussures: 'women shoes collection',
  accessoires: 'handbags and accessories',
};
const BANNER_PHOTO_QUERY = 'wardrobe clothing rack boutique';

const normalize = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const csv = (v) => (v ? String(v).split(',').map((x) => x.trim()).filter(Boolean) : []);

function applyFilters(products, q) {
  let list = [...products];
  if (q.search) {
    const s = normalize(q.search);
    list = list.filter((p) => normalize(`${p.title} ${p.description}`).includes(s));
  }
  if (q.category) list = list.filter((p) => p.category === q.category);
  const sizes = csv(q.sizes);
  if (sizes.length) list = list.filter((p) => sizes.includes(p.size));
  const colors = csv(q.colors);
  if (colors.length) list = list.filter((p) => colors.includes(p.color));
  if (q.minPrice) list = list.filter((p) => p.price >= Number(q.minPrice));
  if (q.maxPrice) list = list.filter((p) => p.price <= Number(q.maxPrice));

  if (q.sort === 'price-asc') list.sort((a, b) => a.price - b.price);
  else if (q.sort === 'price-desc') list.sort((a, b) => b.price - a.price);
  else list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  return list;
}

// Vérifie les champs d'une annonce. Retourne un message d'erreur ou null.
function validate(body) {
  const title = String(body.title || '').trim();
  const price = Number(body.price);
  if (title.length < 3 || title.length > 60) return 'Le titre doit contenir entre 3 et 60 caractères.';
  if (String(body.description || '').length > 500) return 'Description trop longue (500 caractères max).';
  if (!Number.isFinite(price) || price <= 0 || price > 100000) return 'Prix invalide.';
  if (!CATEGORIES.some((c) => c.id === body.category)) return 'Catégorie invalide.';
  if (!SIZES.includes(body.size)) return 'Taille invalide.';
  if (!COLORS.includes(body.color)) return 'Couleur invalide.';
  if (!CONDITIONS.includes(body.condition)) return 'État invalide.';
  if (!Array.isArray(body.images) || body.images.length < 1 || body.images.length > MAX_PHOTOS)
    return `Ajoutez entre 1 et ${MAX_PHOTOS} photos.`;
  return null;
}

const pick = (b) => ({
  title: String(b.title).trim(),
  description: String(b.description || '').trim(),
  price: Math.round(Number(b.price) * 100) / 100,
  category: b.category,
  size: b.size,
  color: b.color,
  condition: b.condition,
  images: b.images.map(String),
});

module.exports = function registerProductRoutes(app, { loadDb, saveDb, requireAuth }) {
  if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR);

  // S'assure que la base contient la collection "products"
  const db0 = loadDb();
  if (!db0.products) {
    const demo = db0.users.find((u) => u.email === 'demo@styleup.com');
    db0.products = seedProducts(demo ? demo.id : 'u_demo');
    saveDb(db0);
  }

  const findOwned = (req, res) => {
    const product = req.db.products.find((p) => p.id === req.params.id);
    if (!product) {
      res.status(404).json({ message: 'Annonce introuvable.' });
      return null;
    }
    if (product.sellerId !== req.user.id) {
      res.status(403).json({ message: "Vous n'êtes pas le vendeur de cette annonce." });
      return null;
    }
    return product;
  };

  // Ancienne base (annonces de démo sans photo) : on ajoute les photos intégrées
  {
    const db = loadDb();
    let n = 0;
    for (const p of db.products || []) {
      const seed = SEED.find((s) => s.id === p.id);
      if (seed?.images?.length && !p.images?.length) {
        Object.assign(p, { title: seed.title, description: seed.description, color: seed.color, images: seed.images });
        n++;
      }
    }
    if (n) {
      saveDb(db);
      console.log(`📸 ${n} annonces de démo mises à jour avec leurs photos.`);
    }
  }

  // Photos réelles (Channel3) pour les annonces de démo qui n'en ont pas encore. Lancé au démarrage, en arrière-plan.
  (async () => {
    if (!channel3.isConfigured()) {
      console.log('ℹ️  Pas de CHANNEL3_API_KEY : les annonces de démo gardent leurs illustrations.');
      return;
    }
    const db = loadDb();
    const missing = db.products.filter((p) => p.photoQuery && !p.images.length);
    if (!missing.length) return;
    console.log(`📸 Channel3 : recherche de photos pour ${missing.length} annonces…`);
    const found = await channel3.searchMany(missing.map((p) => p.photoQuery));
    const fresh = loadDb(); // relire : la base a pu changer pendant la recherche
    let n = 0;
    for (const p of fresh.products) {
      if (p.photoQuery && !p.images.length && found[p.photoQuery]?.length) {
        p.images = found[p.photoQuery];
        n++;
      }
    }
    saveDb(fresh);
    console.log(`📸 Channel3 : ${n} annonces illustrées.`);
  })();

  // GET /api/showcase  -> photos de la bannière et des catégories (mises en cache dans db.json)
  app.get('/api/showcase', async (_req, res) => {
    const db = loadDb();
    if (db.showcase?.banner) return res.json(db.showcase);
    const ids = Object.keys(CATEGORY_PHOTO_QUERIES);
    const found = await channel3.searchMany([BANNER_PHOTO_QUERY, ...ids.map((id) => CATEGORY_PHOTO_QUERIES[id])], 1);
    // Sans Channel3 : 1re photo d'une annonce de démo de chaque catégorie
    const firstPhoto = (category) => SEED.find((p) => (!category || p.category === category) && p.images?.length)?.images[0] ?? null;
    const showcase = { banner: found[BANNER_PHOTO_QUERY]?.[0] ?? null, categories: {} };
    ids.forEach((id) => (showcase.categories[id] = found[CATEGORY_PHOTO_QUERIES[id]]?.[0] ?? firstPhoto(id)));
    if (!showcase.banner) return res.json({ ...showcase, banner: firstPhoto('vestes') }); // pas mis en cache : Channel3 sera retenté
    if (showcase.banner) {
      const latest = loadDb();
      latest.showcase = showcase;
      saveDb(latest);
    }
    res.json(showcase);
  });

  // GET /api/categories
  app.get('/api/categories', (_req, res) => res.json(CATEGORIES));

  // GET /api/products?search=&category=&sizes=&colors=&minPrice=&maxPrice=&sort=
  // Les articles vendus disparaissent du catalogue (mais restent visibles dans « Mes annonces » et par lien direct)
  app.get('/api/products', (req, res) => {
    const db = loadDb();
    const sold = soldProductIds(db);
    res.json(applyFilters(db.products.filter((p) => !sold.has(p.id)), req.query));
  });

  // GET /api/products/:id
  app.get('/api/products/:id', (req, res) => {
    const db = loadDb();
    const product = db.products.find((p) => p.id === req.params.id);
    if (!product) return res.status(404).json({ message: 'Annonce introuvable.' });
    res.json({ ...product, sold: soldProductIds(db).has(product.id) });
  });

  // GET /api/users/me/products  (mes annonces, avec sold: true pour celles déjà vendues)
  app.get('/api/users/me/products', requireAuth, (req, res) => {
    const sold = soldProductIds(req.db);
    const mine = req.db.products.filter((p) => p.sellerId === req.user.id).map((p) => ({ ...p, sold: sold.has(p.id) }));
    res.json(applyFilters(mine, {}));
  });

  // POST /api/products
  app.post('/api/products', requireAuth, (req, res) => {
    const error = validate(req.body || {});
    if (error) return res.status(400).json({ message: error });
    const now = new Date().toISOString();
    const product = {
      id: 'p_' + crypto.randomUUID(),
      ...pick(req.body),
      sellerId: req.user.id,
      sellerName: `${req.user.firstName} ${req.user.lastName}`.trim(),
      createdAt: now,
      updatedAt: now,
    };
    req.db.products.unshift(product);
    saveDb(req.db);
    res.status(201).json(product);
  });

  // PUT /api/products/:id
  app.put('/api/products/:id', requireAuth, (req, res) => {
    const product = findOwned(req, res);
    if (!product) return;
    const merged = { ...product, ...req.body };
    const error = validate(merged);
    if (error) return res.status(400).json({ message: error });
    Object.assign(product, pick(merged), { updatedAt: new Date().toISOString() });
    saveDb(req.db);
    res.json(product);
  });

  // DELETE /api/products/:id
  app.delete('/api/products/:id', requireAuth, (req, res) => {
    const product = findOwned(req, res);
    if (!product) return;
    req.db.products = req.db.products.filter((p) => p.id !== product.id);
    saveDb(req.db);
    res.json({ message: 'Annonce supprimée.' });
  });

  // POST /api/uploads  body { base64, mimeType }  -> { url }
  app.post('/api/uploads', requireAuth, (req, res) => {
    const { base64, mimeType = 'image/jpeg' } = req.body || {};
    const ext = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }[mimeType];
    if (!base64 || !ext) return res.status(400).json({ message: 'Image invalide (JPEG, PNG ou WebP).' });
    const buffer = Buffer.from(base64.replace(/^data:[^,]+,/, ''), 'base64');
    if (buffer.length > 5 * 1024 * 1024) return res.status(413).json({ message: 'Image trop lourde (5 Mo max).' });
    const name = `${crypto.randomUUID()}.${ext}`;
    fs.writeFileSync(path.join(UPLOAD_DIR, name), buffer);
    res.status(201).json({ url: `/uploads/${name}` });
  });
};
