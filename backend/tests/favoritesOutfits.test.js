const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const registerFavoritesOutfitsRoutes = require('../favoritesOutfits');

function createTestServer() {
  const db = {
    users: [
      { id: 'u_1', firstName: 'Nour', lastName: 'User' },
      { id: 'u_2', firstName: 'Autre', lastName: 'User' },
    ],
    products: [
      { id: 'p_1', title: 'Robe bordeaux', price: 240, category: 'robes', size: 'M', color: 'bordeaux', condition: 'neuf', images: [] },
      { id: 'p_2', title: 'Veste beige', price: 310.5, category: 'vestes', size: 'S', color: 'beige', condition: 'tres-bon', images: [] },
      { id: 'p_3', title: 'Bottines noires', price: 199.5, category: 'chaussures', size: '38', color: 'noir', condition: 'bon', images: [] },
    ],
    favorites: {},
    outfits: [],
  };

  const loadDb = () => JSON.parse(JSON.stringify(db));
  const saveDb = (next) => {
    Object.keys(db).forEach((k) => delete db[k]);
    Object.assign(db, JSON.parse(JSON.stringify(next)));
  };

  const requireAuth = (req, res, next) => {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (token === 'token-u1') req.user = db.users[0];
    else if (token === 'token-u2') req.user = db.users[1];
    else return res.status(401).json({ message: 'Non autorisé.' });
    req.db = loadDb();
    next();
  };

  const app = express();
  app.use(express.json());
  registerFavoritesOutfitsRoutes(app, { loadDb, saveDb, requireAuth });

  return { app, db };
}

async function withServer(fn) {
  const { app, db } = createTestServer();
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}/api`;
  try {
    await fn(baseUrl, db);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

async function api(baseUrl, path, { method = 'GET', token, body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const data = await res.json();
  return { status: res.status, data };
}

test('Authentification requise sur favoris et tenues', async () => {
  await withServer(async (baseUrl) => {
    const fav = await api(baseUrl, '/favorites');
    assert.equal(fav.status, 401);

    const outfits = await api(baseUrl, '/outfits');
    assert.equal(outfits.status, 401);
  });
});

test('Favoris : ajout, idempotence, liste, suppression et produit inexistant', async () => {
  await withServer(async (baseUrl) => {
    const initial = await api(baseUrl, '/favorites', { token: 'token-u1' });
    assert.equal(initial.status, 200);
    assert.deepEqual(initial.data.productIds, []);
    assert.deepEqual(initial.data.items, []);

    const missing = await api(baseUrl, '/favorites', { method: 'POST', token: 'token-u1', body: { productId: 'p_nope' } });
    assert.equal(missing.status, 404);

    const add1 = await api(baseUrl, '/favorites', { method: 'POST', token: 'token-u1', body: { productId: 'p_1' } });
    assert.equal(add1.status, 201);
    assert.deepEqual(add1.data.productIds, ['p_1']);
    assert.equal(add1.data.items[0].title, 'Robe bordeaux');

    const dup = await api(baseUrl, '/favorites', { method: 'POST', token: 'token-u1', body: { productId: 'p_1' } });
    assert.equal(dup.status, 200);
    assert.deepEqual(dup.data.productIds, ['p_1']);

    const add2 = await api(baseUrl, '/favorites/p_2', { method: 'POST', token: 'token-u1' });
    assert.equal(add2.status, 201);
    assert.deepEqual(add2.data.productIds, ['p_2', 'p_1']);

    // Isolation par utilisateur
    const u2Favs = await api(baseUrl, '/favorites', { token: 'token-u2' });
    assert.deepEqual(u2Favs.data.productIds, []);

    const del = await api(baseUrl, '/favorites/p_1', { method: 'DELETE', token: 'token-u1' });
    assert.equal(del.status, 200);
    assert.deepEqual(del.data.productIds, ['p_2']);
  });
});

test('Tenues : validation tenue vide, CRUD complet et isolation utilisateur', async () => {
  await withServer(async (baseUrl) => {
    // Refus d'une tenue vide (sans vêtements)
    const emptyOutfit = await api(baseUrl, '/outfits', {
      method: 'POST',
      token: 'token-u1',
      body: { name: 'Tenue vide', description: 'Test', productIds: [] },
    });
    assert.equal(emptyOutfit.status, 400);

    // Refus sans nom
    const noName = await api(baseUrl, '/outfits', {
      method: 'POST',
      token: 'token-u1',
      body: { name: ' ', productIds: ['p_1'] },
    });
    assert.equal(noName.status, 400);

    // Création valide
    const created = await api(baseUrl, '/outfits', {
      method: 'POST',
      token: 'token-u1',
      body: { name: 'Soirée chic', description: 'Pour le dîner', productIds: ['p_1', 'p_3'] },
    });
    assert.equal(created.status, 201);
    assert.equal(created.data.name, 'Soirée chic');
    assert.equal(created.data.userId, 'u_1');
    assert.equal(created.data.products.length, 2);
    assert.equal(created.data.totalPrice, 439.5);

    const outfitId = created.data.id;

    // Liste utilisateur 1 vs utilisateur 2
    const listU1 = await api(baseUrl, '/outfits', { token: 'token-u1' });
    assert.equal(listU1.status, 200);
    assert.equal(listU1.data.length, 1);

    const listU2 = await api(baseUrl, '/outfits', { token: 'token-u2' });
    assert.equal(listU2.status, 200);
    assert.equal(listU2.data.length, 0);

    // Accès interdit pour utilisateur 2 (GET / PUT / DELETE)
    const forbiddenGet = await api(baseUrl, `/outfits/${outfitId}`, { token: 'token-u2' });
    assert.equal(forbiddenGet.status, 403);

    const forbiddenPut = await api(baseUrl, `/outfits/${outfitId}`, {
      method: 'PUT',
      token: 'token-u2',
      body: { name: 'Piratée' },
    });
    assert.equal(forbiddenPut.status, 403);

    const forbiddenDel = await api(baseUrl, `/outfits/${outfitId}`, { method: 'DELETE', token: 'token-u2' });
    assert.equal(forbiddenDel.status, 403);

    // Mise à jour valide + refus si productIds vidé
    const badUpdate = await api(baseUrl, `/outfits/${outfitId}`, {
      method: 'PUT',
      token: 'token-u1',
      body: { productIds: [] },
    });
    assert.equal(badUpdate.status, 400);

    const updated = await api(baseUrl, `/outfits/${outfitId}`, {
      method: 'PUT',
      token: 'token-u1',
      body: { name: 'Soirée automne', description: 'Avec veste', productIds: ['p_1', 'p_2', 'p_3'] },
    });
    assert.equal(updated.status, 200);
    assert.equal(updated.data.name, 'Soirée automne');
    assert.equal(updated.data.products.length, 3);
    assert.equal(updated.data.totalPrice, 750);

    // Suppression
    const deleted = await api(baseUrl, `/outfits/${outfitId}`, { method: 'DELETE', token: 'token-u1' });
    assert.equal(deleted.status, 200);

    const notFound = await api(baseUrl, `/outfits/${outfitId}`, { token: 'token-u1' });
    assert.equal(notFound.status, 404);
  });
});
