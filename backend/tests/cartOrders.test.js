const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const registerCartOrdersRoutes = require('../cartOrders');

function createTestServer() {
  const db = {
    users: [
      { id: 'u_1', firstName: 'Nour', lastName: 'Acheteuse' },
      { id: 'u_2', firstName: 'Omar', lastName: 'Autre' },
      { id: 'u_3', firstName: 'Sara', lastName: 'Vendeuse' },
    ],
    products: [
      { id: 'p_1', title: 'Robe bordeaux', price: 240, category: 'robes', size: 'M', color: 'bordeaux', images: [], sellerId: 'u_3', sellerName: 'Sara Vendeuse' },
      { id: 'p_2', title: 'Veste beige', price: 310.5, category: 'vestes', size: 'S', color: 'beige', images: ['http://x/y.jpg'], sellerId: 'u_3', sellerName: 'Sara Vendeuse' },
      { id: 'p_3', title: 'Bottines noires', price: 199.5, category: 'chaussures', size: '38', color: 'noir', images: [], sellerId: 'u_1', sellerName: 'Nour Acheteuse' },
    ],
  };
  const loadDb = () => JSON.parse(JSON.stringify(db));
  const saveDb = (next) => {
    Object.keys(db).forEach((k) => delete db[k]);
    Object.assign(db, JSON.parse(JSON.stringify(next)));
  };
  const requireAuth = (req, res, next) => {
    const token = (req.headers.authorization || '').replace('Bearer ', '');
    const map = { 'token-u1': 0, 'token-u2': 1, 'token-u3': 2 };
    if (!(token in map)) return res.status(401).json({ message: 'Non autorisé.' });
    req.user = db.users[map[token]];
    req.db = loadDb();
    next();
  };
  const app = express();
  app.use(express.json());
  registerCartOrdersRoutes(app, { loadDb, saveDb, requireAuth });
  return { app, db };
}

async function withServer(fn) {
  const { app, db } = createTestServer();
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const baseUrl = `http://127.0.0.1:${server.address().port}/api`;
  try {
    await fn(baseUrl, db);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

async function api(baseUrl, path, { method = 'GET', token, body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${baseUrl}${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined });
  return { status: res.status, data: await res.json().catch(() => null) };
}

const SHIPPING = { fullName: 'Nour Acheteuse', phone: '+212 6 12 34 56 78', address: '12 rue des Fleurs', city: 'Casablanca' };
const CARD = { method: 'card', last4: '4242' };
const U1 = 'token-u1';

test('panier : routes protégées par authentification', async () => {
  await withServer(async (url) => {
    assert.equal((await api(url, '/cart')).status, 401);
    assert.equal((await api(url, '/orders')).status, 401);
  });
});

test('panier : ajout, total avec frais de livraison, retrait', async () => {
  await withServer(async (url) => {
    const empty = await api(url, '/cart', { token: U1 });
    assert.deepEqual([empty.data.items.length, empty.data.total], [0, 0]);

    const a = await api(url, '/cart', { method: 'POST', token: U1, body: { productId: 'p_1' } });
    assert.equal(a.status, 201);
    assert.equal(a.data.subtotal, 240);
    assert.equal(a.data.shipping, 30);
    assert.equal(a.data.total, 270);

    const b = await api(url, '/cart', { method: 'POST', token: U1, body: { productId: 'p_2' } });
    assert.equal(b.data.itemCount, 2);
    assert.equal(b.data.subtotal, 550.5);
    assert.equal(b.data.shipping, 0); // livraison offerte dès 500 DH
    assert.equal(b.data.total, 550.5);

    const r = await api(url, '/cart/p_1', { method: 'DELETE', token: U1 });
    assert.equal(r.data.itemCount, 1);
    assert.equal(r.data.total, 340.5);

    const cleared = await api(url, '/cart', { method: 'DELETE', token: U1 });
    assert.equal(cleared.data.items.length, 0);
  });
});

test('panier : doublon, article inconnu, propre annonce', async () => {
  await withServer(async (url) => {
    await api(url, '/cart', { method: 'POST', token: U1, body: { productId: 'p_1' } });
    const dup = await api(url, '/cart', { method: 'POST', token: U1, body: { productId: 'p_1' } });
    assert.equal(dup.status, 200);
    assert.equal(dup.data.items.length, 1);

    assert.equal((await api(url, '/cart', { method: 'POST', token: U1, body: { productId: 'p_999' } })).status, 404);
    assert.equal((await api(url, '/cart', { method: 'POST', token: U1, body: {} })).status, 400);
    const own = await api(url, '/cart', { method: 'POST', token: U1, body: { productId: 'p_3' } });
    assert.equal(own.status, 400);
    assert.match(own.data.message, /propre annonce/);
  });
});

test('panier : un panier est privé à chaque utilisateur', async () => {
  await withServer(async (url) => {
    await api(url, '/cart', { method: 'POST', token: U1, body: { productId: 'p_1' } });
    const other = await api(url, '/cart', { token: 'token-u2' });
    assert.equal(other.data.items.length, 0);
  });
});

test('commande : panier vide refusé', async () => {
  await withServer(async (url) => {
    const r = await api(url, '/orders', { method: 'POST', token: U1, body: { shipping: SHIPPING, payment: CARD } });
    assert.equal(r.status, 400);
    assert.match(r.data.message, /panier est vide/);
  });
});

test('commande : adresse invalide et paiement manquant refusés', async () => {
  await withServer(async (url) => {
    await api(url, '/cart', { method: 'POST', token: U1, body: { productId: 'p_1' } });
    const badShip = await api(url, '/orders', { method: 'POST', token: U1, body: { shipping: { ...SHIPPING, city: '' }, payment: CARD } });
    assert.equal(badShip.status, 400);
    assert.ok(badShip.data.errors.city);
    const noPay = await api(url, '/orders', { method: 'POST', token: U1, body: { shipping: SHIPPING } });
    assert.equal(noPay.status, 400);
    const badCard = await api(url, '/orders', { method: 'POST', token: U1, body: { shipping: SHIPPING, payment: { method: 'card' } } });
    assert.equal(badCard.status, 400);
    // rien n'a été enregistré et le panier est intact
    assert.equal((await api(url, '/orders', { token: U1 })).data.length, 0);
    assert.equal((await api(url, '/cart', { token: U1 })).data.items.length, 1);
  });
});

test('commande : création, lignes figées, panier vidé, historique', async () => {
  await withServer(async (url) => {
    await api(url, '/cart', { method: 'POST', token: U1, body: { productId: 'p_1' } });
    await api(url, '/cart', { method: 'POST', token: U1, body: { productId: 'p_2' } });
    const r = await api(url, '/orders', { method: 'POST', token: U1, body: { shipping: SHIPPING, payment: CARD } });
    assert.equal(r.status, 201);
    const o = r.data;
    assert.match(o.orderNumber, /^SU-\d{8}-\d{4}$/);
    assert.equal(o.status, 'pending');
    assert.equal(o.items.length, 2);
    assert.equal(o.subtotal, 550.5);
    assert.equal(o.total, 550.5);
    assert.equal(o.payment.status, 'paid');
    assert.equal(o.payment.last4, '4242');
    assert.equal(o.payment.simulated, true);
    assert.equal(o.history.length, 1);

    assert.equal((await api(url, '/cart', { token: U1 })).data.items.length, 0);
    const list = await api(url, '/orders', { token: U1 });
    assert.equal(list.data.length, 1);
    assert.equal((await api(url, `/orders/${o.id}`, { token: U1 })).data.id, o.id);
  });
});

test('commande : paiement à la livraison = paiement en attente', async () => {
  await withServer(async (url) => {
    await api(url, '/cart', { method: 'POST', token: U1, body: { productId: 'p_1' } });
    const r = await api(url, '/orders', { method: 'POST', token: U1, body: { shipping: SHIPPING, payment: { method: 'cash' } } });
    assert.equal(r.status, 201);
    assert.equal(r.data.payment.status, 'pending');
    assert.equal(r.data.total, 270);
  });
});

test('indisponibilité : annonce supprimée -> signalée dans le panier, commande refusée (409)', async () => {
  await withServer(async (url, db) => {
    await api(url, '/cart', { method: 'POST', token: U1, body: { productId: 'p_1' } });
    await api(url, '/cart', { method: 'POST', token: U1, body: { productId: 'p_2' } });
    db.products = db.products.filter((p) => p.id !== 'p_1'); // le vendeur supprime son annonce

    const cart = (await api(url, '/cart', { token: U1 })).data;
    const gone = cart.items.find((l) => l.productId === 'p_1');
    assert.equal(gone.available, false);
    assert.equal(gone.reason, 'deleted');
    assert.equal(gone.title, 'Robe bordeaux'); // titre conservé pour l'affichage
    assert.equal(cart.itemCount, 1);
    assert.equal(cart.unavailableCount, 1);
    assert.equal(cart.subtotal, 310.5); // l'article indisponible n'est pas compté

    const r = await api(url, '/orders', { method: 'POST', token: U1, body: { shipping: SHIPPING, payment: CARD } });
    assert.equal(r.status, 409);
    assert.equal(r.data.unavailable[0].productId, 'p_1');

    // après retrait de l'article indisponible, la commande passe
    await api(url, '/cart/p_1', { method: 'DELETE', token: U1 });
    assert.equal((await api(url, '/orders', { method: 'POST', token: U1, body: { shipping: SHIPPING, payment: CARD } })).status, 201);
  });
});

test('indisponibilité : article déjà vendu à quelqu\'un d\'autre', async () => {
  await withServer(async (url) => {
    await api(url, '/cart', { method: 'POST', token: U1, body: { productId: 'p_1' } });
    await api(url, '/cart', { method: 'POST', token: 'token-u2', body: { productId: 'p_1' } });
    // u2 commande en premier
    assert.equal((await api(url, '/orders', { method: 'POST', token: 'token-u2', body: { shipping: SHIPPING, payment: CARD } })).status, 201);

    const cart = (await api(url, '/cart', { token: U1 })).data;
    assert.equal(cart.items[0].reason, 'sold');
    const r = await api(url, '/orders', { method: 'POST', token: U1, body: { shipping: SHIPPING, payment: CARD } });
    assert.equal(r.status, 409);
    // même s'il est déjà dans mon panier, on ne peut plus (ré)ajouter un article vendu
    const add = await api(url, '/cart', { method: 'POST', token: U1, body: { productId: 'p_1' } });
    assert.equal(add.status, 409);
  });
});

test('indisponibilité : impossible d\'ajouter un article déjà vendu', async () => {
  await withServer(async (url) => {
    await api(url, '/cart', { method: 'POST', token: 'token-u2', body: { productId: 'p_2' } });
    await api(url, '/orders', { method: 'POST', token: 'token-u2', body: { shipping: SHIPPING, payment: CARD } });
    const r = await api(url, '/cart', { method: 'POST', token: U1, body: { productId: 'p_2' } });
    assert.equal(r.status, 409);
    assert.match(r.data.message, /déjà été vendu/);
  });
});

test('annulation : libère les articles, remboursement simulé, refus une fois expédiée', async () => {
  await withServer(async (url) => {
    await api(url, '/cart', { method: 'POST', token: U1, body: { productId: 'p_1' } });
    const order = (await api(url, '/orders', { method: 'POST', token: U1, body: { shipping: SHIPPING, payment: CARD } })).data;

    // l'article est vendu : un autre ne peut pas l'ajouter
    assert.equal((await api(url, '/cart', { method: 'POST', token: 'token-u2', body: { productId: 'p_1' } })).status, 409);

    const c = await api(url, `/orders/${order.id}/cancel`, { method: 'PATCH', token: U1 });
    assert.equal(c.status, 200);
    assert.equal(c.data.status, 'cancelled');
    assert.equal(c.data.payment.status, 'refunded');
    assert.equal(c.data.history.at(-1).status, 'cancelled');
    // l'article est de nouveau disponible
    assert.equal((await api(url, '/cart', { method: 'POST', token: 'token-u2', body: { productId: 'p_1' } })).status, 201);
    // double annulation refusée
    assert.equal((await api(url, `/orders/${order.id}/cancel`, { method: 'PATCH', token: U1 })).status, 409);
  });
});

test('statuts : progression simulée jusqu\'à « livrée », puis plus d\'annulation', async () => {
  await withServer(async (url) => {
    await api(url, '/cart', { method: 'POST', token: U1, body: { productId: 'p_1' } });
    const order = (await api(url, '/orders', { method: 'POST', token: U1, body: { shipping: SHIPPING, payment: { method: 'cash' } } })).data;
    const seen = [];
    for (let i = 0; i < 3; i++) seen.push((await api(url, `/orders/${order.id}/advance`, { method: 'POST', token: U1 })).data.status);
    assert.deepEqual(seen, ['confirmed', 'shipped', 'delivered']);

    const last = await api(url, `/orders/${order.id}`, { token: U1 });
    assert.equal(last.data.history.length, 4);
    assert.equal(last.data.payment.status, 'paid'); // espèces encaissées à la livraison
    assert.equal((await api(url, `/orders/${order.id}/advance`, { method: 'POST', token: U1 })).status, 409);
    assert.equal((await api(url, `/orders/${order.id}/cancel`, { method: 'PATCH', token: U1 })).status, 409);
  });
});

test('annulation refusée après expédition', async () => {
  await withServer(async (url) => {
    await api(url, '/cart', { method: 'POST', token: U1, body: { productId: 'p_1' } });
    const order = (await api(url, '/orders', { method: 'POST', token: U1, body: { shipping: SHIPPING, payment: CARD } })).data;
    await api(url, `/orders/${order.id}/advance`, { method: 'POST', token: U1 });
    await api(url, `/orders/${order.id}/advance`, { method: 'POST', token: U1 });
    const r = await api(url, `/orders/${order.id}/cancel`, { method: 'PATCH', token: U1 });
    assert.equal(r.status, 409);
    assert.match(r.data.message, /ne peut plus être annulée/);
  });
});

test('commandes : 404 inconnue, 403 commande d\'un autre utilisateur, liste privée', async () => {
  await withServer(async (url) => {
    await api(url, '/cart', { method: 'POST', token: U1, body: { productId: 'p_1' } });
    const order = (await api(url, '/orders', { method: 'POST', token: U1, body: { shipping: SHIPPING, payment: CARD } })).data;

    assert.equal((await api(url, '/orders/ord_inconnue', { token: U1 })).status, 404);
    assert.equal((await api(url, `/orders/${order.id}`, { token: 'token-u2' })).status, 403);
    assert.equal((await api(url, `/orders/${order.id}/cancel`, { method: 'PATCH', token: 'token-u2' })).status, 403);
    assert.equal((await api(url, '/orders', { token: 'token-u2' })).data.length, 0);
  });
});
