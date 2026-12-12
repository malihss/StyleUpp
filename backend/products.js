// Routes REST du catalogue et des annonces (Étudiant 2).
const crypto = require('crypto');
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

// Annonces de démonstration (identiques au mode mock de l'app)
function seedProducts(demoUserId) {
  return [
    ['Trench coat beige', 'vestes', 'M', 'beige', 'tres-bon', 690, demoUserId, 'Sara Demo', 'Trench classique ceinturé, parfait pour la mi-saison.', 1],
    ['Robe longue satinée', 'robes', 'S', 'bordeaux', 'neuf', 450, 'u_seed1', 'Leila Amrani', 'Robe de soirée fluide, portée une seule fois.', 2],
    ['Blazer business', 'vestes', 'L', 'marron', 'tres-bon', 520, 'u_seed2', 'Yasmine Bennani', 'Blazer coupe ajustée, tissu de qualité.', 3],
    ['Chemise blanche oversize', 'hauts', 'M', 'blanc', 'bon', 120, demoUserId, 'Sara Demo', 'Chemise en coton, coupe ample.', 4],
    ['Jean wide leg', 'pantalons', '38', 'bleu', 'tres-bon', 180, 'u_seed1', 'Leila Amrani', 'Jean taille haute jambe large.', 5],
    ['Escarpins vernis', 'chaussures', '38', 'noir', 'bon', 250, 'u_seed2', 'Yasmine Bennani', 'Talon 8 cm, très confortables.', 6],
    ['Pull en maille', 'hauts', 'S', 'rose', 'neuf', 160, 'u_seed1', 'Leila Amrani', 'Pull doux et chaud, jamais porté.', 7],
    ['Pantalon tailleur', 'pantalons', 'M', 'noir', 'tres-bon', 210, 'u_seed2', 'Yasmine Bennani', 'Pantalon droit à pinces.', 8],
    ['Sac à main cuir', 'accessoires', 'Unique', 'marron', 'bon', 380, demoUserId, 'Sara Demo', 'Sac en cuir véritable, quelques marques d’usage.', 9],
    ['Robe d’été fleurie', 'robes', 'M', 'vert', 'bon', 140, 'u_seed2', 'Yasmine Bennani', 'Robe légère, idéale pour l’été.', 10],
    ['Baskets blanches', 'chaussures', '40', 'blanc', 'tres-bon', 300, 'u_seed1', 'Leila Amrani', 'Baskets en cuir, très peu portées.', 11],
    ['Lunettes de soleil', 'accessoires', 'Unique', 'noir', 'neuf', 95, 'u_seed2', 'Yasmine Bennani', 'Monture oversize, protection UV400.', 12],
  ].map(([title, category, size, color, condition, price, sellerId, sellerName, description, age], i) => ({
    id: `p_seed_${i + 1}`,
    title, description, price, category, size, color, condition,
    images: [],
    sellerId, sellerName,
    createdAt: daysAgo(age),
    updatedAt: daysAgo(age),
  }));
}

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

  // GET /api/categories
  app.get('/api/categories', (_req, res) => res.json(CATEGORIES));

  // GET /api/products?search=&category=&sizes=&colors=&minPrice=&maxPrice=&sort=
  app.get('/api/products', (req, res) => res.json(applyFilters(loadDb().products, req.query)));

  // GET /api/products/:id
  app.get('/api/products/:id', (req, res) => {
    const product = loadDb().products.find((p) => p.id === req.params.id);
    if (!product) return res.status(404).json({ message: 'Annonce introuvable.' });
    res.json(product);
  });

  // GET /api/users/me/products  (mes annonces)
  app.get('/api/users/me/products', requireAuth, (req, res) =>
    res.json(applyFilters(req.db.products.filter((p) => p.sellerId === req.user.id), {}))
  );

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
