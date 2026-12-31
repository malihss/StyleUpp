// Tests : offres de prix, articles vendus, « Mes ventes », non lus, vendeurs de démo.
const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');

function createTestServer() {
  delete process.env.CHANNEL3_API_KEY;
  const db = {
    users: [
      { id: 'u_1', firstName: 'Nour', lastName: 'Buyer' },
      { id: 'u_2', firstName: 'Sara', lastName: 'Seller' },
      { id: 'u_3', firstName: 'Autre', lastName: 'Acheteur' },
    ],
    sessions: {},
    products: [
      { id: 'p_1', title: 'Robe bordeaux', price: 200, sellerId: 'u_2', sellerName: 'Sara Seller', images: [], category: 'robes', size: 'M', color: 'bordeaux', condition: 'bon', createdAt: '2026-12-01T00:00:00Z' },
      { id: 'p_2', title: 'Veste beige', price: 500, sellerId: 'u_seed1', sellerName: 'Leila Demo', images: [], category: 'vestes', size: 'L', color: 'beige', condition: 'neuf', createdAt: '2026-12-02T00:00:00Z' },
    ],
  };
  const loadDb = () => JSON.parse(JSON.stringify(db));
  const saveDb = (next) => {
    Object.keys(db).forEach((key) => delete db[key]);
    Object.assign(db, JSON.parse(JSON.stringify(next)));
  };
  const requireAuth = (req, res, next) => {
    const token = (req.headers.authorization || '').replace('Bearer ', '');
    req.user = db.users.find((u) => token === `token-${u.id}`);
    if (!req.user) return res.status(401).json({ message: 'Non autorisé.' });
    req.db = loadDb();
    next();
  };
  const app = express();
  app.use(express.json());
  require('../products')(app, { loadDb, saveDb, requireAuth });
  require('../cartOrders')(app, { loadDb, saveDb, requireAuth });
  require('../messaging')(app, { loadDb, saveDb, requireAuth });
  return { app, db };
}

async function withServer(fn) {
  const { app, db } = createTestServer();
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const base = `http://127.0.0.1:${server.address().port}/api`;
  const api = async (path, { method = 'GET', user, body } = {}) => {
    const headers = { 'Content-Type': 'application/json' };
    if (user) headers.Authorization = `Bearer token-${user}`;
    const r = await fetch(base + path, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined });
    return { status: r.status, data: await r.json() };
  };
  try {
    await fn(api, db);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

const SHIPPING = { fullName: 'Nour Buyer', phone: '0612345678', address: '12 rue Atlas', city: 'Casablanca' };

test('Offre : règles, réponse du vendeur et prix appliqué au panier puis à la commande', async () => {
  await withServer(async (api) => {
    const conv = (await api('/conversations', { method: 'POST', user: 'u_1', body: { productId: 'p_1' } })).data;

    // Règles de montant
    assert.equal((await api(`/conversations/${conv.id}/offers`, { method: 'POST', user: 'u_1', body: { amount: 200 } })).status, 400);
    assert.match((await api(`/conversations/${conv.id}/offers`, { method: 'POST', user: 'u_1', body: { amount: 50 } })).data.message, /minimum 80 DH/);
    // Le vendeur ne peut pas faire d'offre
    assert.equal((await api(`/conversations/${conv.id}/offers`, { method: 'POST', user: 'u_2', body: { amount: 150 } })).status, 403);

    const first = await api(`/conversations/${conv.id}/offers`, { method: 'POST', user: 'u_1', body: { amount: 140 } });
    assert.equal(first.status, 201);
    assert.equal(first.data.offer.status, 'pending');
    const offer = (await api(`/conversations/${conv.id}/offers`, { method: 'POST', user: 'u_1', body: { amount: 160 } })).data;

    // Une nouvelle offre annule la précédente
    const msgs = (await api(`/conversations/${conv.id}/messages`, { user: 'u_2' })).data;
    assert.equal(msgs.find((m) => m.id === first.data.id).offer.status, 'cancelled');

    // Seul le vendeur répond
    assert.equal((await api(`/conversations/${conv.id}/offers/${offer.id}/respond`, { method: 'POST', user: 'u_1', body: { action: 'accept' } })).status, 403);
    const accepted = await api(`/conversations/${conv.id}/offers/${offer.id}/respond`, { method: 'POST', user: 'u_2', body: { action: 'accept' } });
    assert.equal(accepted.status, 200);
    assert.equal(accepted.data.offer.status, 'accepted');
    assert.equal((await api(`/conversations/${conv.id}/offers/${offer.id}/respond`, { method: 'POST', user: 'u_2', body: { action: 'decline' } })).status, 409);

    // Prix négocié dans le panier de l'acheteur uniquement
    const cart = (await api('/cart', { method: 'POST', user: 'u_1', body: { productId: 'p_1' } })).data;
    assert.equal(cart.items[0].price, 160);
    assert.equal(cart.items[0].originalPrice, 200);
    const otherCart = (await api('/cart', { method: 'POST', user: 'u_3', body: { productId: 'p_1' } })).data;
    assert.equal(otherCart.items[0].price, 200);

    const order = await api('/orders', { method: 'POST', user: 'u_1', body: { shipping: SHIPPING, payment: { method: 'cash' } } });
    assert.equal(order.status, 201);
    assert.equal(order.data.items[0].price, 160);
    assert.equal(order.data.items[0].sellerId, 'u_2');
  });
});

test('Article vendu : retiré du catalogue, marqué vendu, visible dans « Mes ventes » du vendeur', async () => {
  await withServer(async (api) => {
    await api('/cart', { method: 'POST', user: 'u_1', body: { productId: 'p_1' } });
    await api('/orders', { method: 'POST', user: 'u_1', body: { shipping: SHIPPING, payment: { method: 'cash' } } });

    const catalog = (await api('/products')).data;
    assert.deepEqual(catalog.map((p) => p.id), ['p_2']);
    assert.equal((await api('/products/p_1')).data.sold, true);
    assert.equal((await api('/users/me/products', { user: 'u_2' })).data[0].sold, true);

    const sales = (await api('/users/me/sales', { user: 'u_2' })).data;
    assert.equal(sales.count, 1);
    assert.equal(sales.revenue, 200);
    assert.equal(sales.sales[0].buyerName, 'Nour Buyer');
    assert.equal((await api('/users/me/sales', { user: 'u_1' })).data.count, 0);

    // Plus d'offre possible sur un article vendu
    const conv = (await api('/conversations', { method: 'POST', user: 'u_3', body: { productId: 'p_1' } })).data;
    assert.equal((await api(`/conversations/${conv.id}/offers`, { method: 'POST', user: 'u_3', body: { amount: 150 } })).status, 409);

    // Une commande annulée remet l'article en vente
    const order = (await api('/orders', { user: 'u_1' })).data[0];
    await api(`/orders/${order.id}/cancel`, { method: 'PATCH', user: 'u_1' });
    assert.equal((await api('/products')).data.length, 2);
  });
});

test('Messagerie : compteur de non lus et réponses automatiques des vendeurs de démo', async () => {
  await withServer(async (api) => {
    const conv = (await api('/conversations', { method: 'POST', user: 'u_1', body: { productId: 'p_1' } })).data;
    assert.equal(conv.myRole, 'buyer');
    assert.equal(conv.otherName, 'Sara Seller');
    await api(`/conversations/${conv.id}/messages`, { method: 'POST', user: 'u_1', body: { content: 'Bonjour !' } });

    let sellerList = (await api('/conversations', { user: 'u_2' })).data;
    assert.equal(sellerList[0].unreadCount, 1);
    assert.equal(sellerList[0].myRole, 'seller');
    assert.equal(sellerList[0].otherName, 'Nour Buyer');
    await api(`/conversations/${conv.id}/messages`, { user: 'u_2' });
    sellerList = (await api('/conversations', { user: 'u_2' })).data;
    assert.equal(sellerList[0].unreadCount, 0);

    // Vendeur de démo : répond au message, refuse une offre basse, accepte une offre ≥ 80 %
    const demo = (await api('/conversations', { method: 'POST', user: 'u_1', body: { productId: 'p_2' } })).data;
    assert.equal(demo.otherName, 'Leila Demo');
    await api(`/conversations/${demo.id}/messages`, { method: 'POST', user: 'u_1', body: { content: 'Toujours dispo ?' } });
    await api(`/conversations/${demo.id}/offers`, { method: 'POST', user: 'u_1', body: { amount: 300 } });
    await api(`/conversations/${demo.id}/offers`, { method: 'POST', user: 'u_1', body: { amount: 420 } });
    const msgs = (await api(`/conversations/${demo.id}/messages`, { user: 'u_1' })).data;
    const offers = msgs.filter((m) => m.type === 'offer');
    assert.deepEqual(offers.map((m) => m.offer.status), ['declined', 'accepted']);
    assert.equal(msgs.filter((m) => m.senderId === 'u_seed1').length, 3);
    const cart = (await api('/cart', { method: 'POST', user: 'u_1', body: { productId: 'p_2' } })).data;
    assert.equal(cart.items[0].price, 420);
  });
});
