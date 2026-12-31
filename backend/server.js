// API REST StyleUp – Authentification & Profil (Étudiant 1) + Catalogue (Étudiant 2, voir products.js) + Panier/Commandes (Étudiant 4, voir cartOrders.js)
// Lancement : npm install && npm start   ->   http://localhost:4000/api
// Les données sont enregistrées dans db.json (créé automatiquement).
// Les mots de passe sont hachés avec scrypt (jamais stockés en clair).

const express = require('express');
const cors = require('cors');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

// Lecture du fichier .env (clé Channel3...) sans dépendance externe
const ENV_FILE = path.join(__dirname, '.env');
if (fs.existsSync(ENV_FILE)) {
  for (const line of fs.readFileSync(ENV_FILE, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
  }
}

const PORT = process.env.PORT || 4000;
const DB_FILE = path.join(__dirname, 'db.json');
const TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 jours

// ---------- Mini base de données JSON ----------
function loadDb() {
  if (!fs.existsSync(DB_FILE)) {
    const db = { users: [], sessions: {} };
    db.users.push(makeUser({ firstName: 'Sara', lastName: 'Demo', email: 'demo@styleup.com', password: 'demo123' }));
    db.users[0].address = 'Casablanca';
    saveDb(db);
    return db;
  }
  return JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
}
function saveDb(db) {
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
}

// ---------- Sécurité ----------
function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash };
}
function verifyPassword(password, salt, expectedHash) {
  const { hash } = hashPassword(password, salt);
  return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(expectedHash, 'hex'));
}
function makeUser({ firstName, lastName, email, password }) {
  const { salt, hash } = hashPassword(password);
  return {
    id: 'u_' + crypto.randomUUID(),
    firstName: firstName.trim(),
    lastName: lastName.trim(),
    email: email.trim().toLowerCase(),
    phone: '',
    address: '',
    avatarUrl: '',
    createdAt: new Date().toISOString(),
    salt,
    passwordHash: hash,
  };
}
const publicUser = ({ salt, passwordHash, ...u }) => u;
function createSession(db, userId) {
  const token = crypto.randomBytes(32).toString('hex');
  db.sessions[token] = { userId, expiresAt: Date.now() + TOKEN_TTL_MS };
  return token;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// ---------- App ----------
const app = express();
app.use(cors());
app.use(express.json({ limit: '12mb' })); // photos envoyées en base64
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.use((req, _res, next) => {
  console.log(`${new Date().toLocaleTimeString()}  ${req.method} ${req.url}`);
  next();
});

// Middleware : vérifie le jeton Bearer
function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  const db = loadDb();
  const session = token && db.sessions[token];
  if (!session || session.expiresAt < Date.now()) {
    return res.status(401).json({ message: 'Session expirée. Veuillez vous reconnecter.' });
  }
  const user = db.users.find((u) => u.id === session.userId);
  if (!user) return res.status(401).json({ message: 'Utilisateur introuvable.' });
  req.db = db;
  req.user = user;
  req.token = token;
  next();
}

app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));

// POST /api/auth/register
app.post('/api/auth/register', (req, res) => {
  const { firstName, lastName, email, password } = req.body || {};
  if (!firstName?.trim() || !lastName?.trim() || !email?.trim() || !password) {
    return res.status(400).json({ message: 'Prénom, nom, email et mot de passe sont obligatoires.' });
  }
  if (!EMAIL_REGEX.test(email.trim())) return res.status(400).json({ message: "Format d'email invalide." });
  if (password.length < 6) return res.status(400).json({ message: 'Le mot de passe doit contenir au moins 6 caractères.' });

  const db = loadDb();
  if (db.users.some((u) => u.email === email.trim().toLowerCase())) {
    return res.status(409).json({ message: 'Un compte existe déjà avec cet email.' });
  }
  const user = makeUser({ firstName, lastName, email, password });
  db.users.push(user);
  const token = createSession(db, user.id);
  saveDb(db);
  res.status(201).json({ token, user: publicUser(user) });
});

// POST /api/auth/login
app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) return res.status(400).json({ message: 'Email et mot de passe obligatoires.' });

  const db = loadDb();
  const user = db.users.find((u) => u.email === email.trim().toLowerCase());
  if (!user || !verifyPassword(password, user.salt, user.passwordHash)) {
    return res.status(401).json({ message: 'Email ou mot de passe incorrect.' });
  }
  const token = createSession(db, user.id);
  saveDb(db);
  res.json({ token, user: publicUser(user) });
});

// POST /api/auth/logout
app.post('/api/auth/logout', requireAuth, (req, res) => {
  delete req.db.sessions[req.token];
  saveDb(req.db);
  res.json({ message: 'Déconnecté' });
});

// GET /api/users/me
app.get('/api/users/me', requireAuth, (req, res) => res.json(publicUser(req.user)));

// PUT /api/users/me  (l'email n'est pas modifiable ici)
app.put('/api/users/me', requireAuth, (req, res) => {
  const { db, user } = req;
  const updates = req.body || {};

  for (const k of ['firstName', 'lastName']) {
    if (updates[k] !== undefined && !String(updates[k]).trim()) {
      return res.status(400).json({ message: 'Le prénom et le nom sont obligatoires.' });
    }
  }
  if (updates.avatarUrl && !/^https?:\/\/\S+$/i.test(String(updates.avatarUrl).trim())) {
    return res.status(400).json({ message: 'URL de photo invalide.' });
  }
  ['firstName', 'lastName', 'phone', 'address', 'avatarUrl'].forEach((k) => {
    if (updates[k] !== undefined) user[k] = String(updates[k]).trim();
  });
  saveDb(db);
  res.json(publicUser(user));
});

// PUT /api/users/me/password
app.put('/api/users/me/password', requireAuth, (req, res) => {
  const { db, user } = req;
  const { currentPassword, newPassword } = req.body || {};
  if (!currentPassword || !newPassword) {
    return res.status(400).json({ message: 'Mot de passe actuel et nouveau mot de passe obligatoires.' });
  }
  if (!verifyPassword(currentPassword, user.salt, user.passwordHash)) {
    return res.status(400).json({ message: 'Mot de passe actuel incorrect.' });
  }
  if (newPassword.length < 6) return res.status(400).json({ message: 'Au moins 6 caractères.' });
  const { salt, hash } = hashPassword(newPassword);
  user.salt = salt;
  user.passwordHash = hash;
  saveDb(db);
  res.json({ message: 'Mot de passe mis à jour.' });
});

// ---------- Catalogue & annonces (Étudiant 2) ----------
require('./products')(app, { loadDb, saveDb, requireAuth });

// ---------- Favoris & tenues (Étudiant 3) ----------
require('./favoritesOutfits')(app, { loadDb, saveDb, requireAuth });

// ---------- Panier & commandes (Étudiant 4) ----------
require('./cartOrders')(app, { loadDb, saveDb, requireAuth });

// ---------- Messagerie & assistant StyleUp (Étudiant 5) ----------
require('./messaging')(app, { loadDb, saveDb, requireAuth });

app.use((_req, res) => res.status(404).json({ message: 'Route introuvable.' }));

app.listen(PORT, '0.0.0.0', () => {
  console.log(`✅ API StyleUp démarrée sur http://localhost:${PORT}/api`);
  console.log('   Compte démo : demo@styleup.com / demo123');
});
