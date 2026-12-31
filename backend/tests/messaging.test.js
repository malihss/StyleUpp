const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const registerMessagingRoutes = require('../messaging');

function createTestServer() {
  const db = {
    users: [
      { id: 'u_1', firstName: 'Nour', lastName: 'Buyer' },
      { id: 'u_2', firstName: 'Sara', lastName: 'Seller' },
      { id: 'u_3', firstName: 'Autre', lastName: 'Utilisateur' },
    ],
    products: [
      { id: 'p_1', title: 'Robe bordeaux', price: 240, sellerId: 'u_2', sellerName: 'Sara Seller', images: [] },
    ],
  };
  const loadDb = () => JSON.parse(JSON.stringify(db));
  const saveDb = (next) => {
    Object.keys(db).forEach((key) => delete db[key]);
    Object.assign(db, JSON.parse(JSON.stringify(next)));
  };
  const requireAuth = (req, res, next) => {
    const token = (req.headers.authorization || '').replace('Bearer ', '');
    req.user = db.users.find((u) => (token === `token-${u.id}`));
    if (!req.user) return res.status(401).json({ message: 'Non autorisé.' });
    req.db = loadDb();
    next();
  };
  const app = express();
  app.use(express.json());
  registerMessagingRoutes(app, { loadDb, saveDb, requireAuth });
  return { app, db };
}

async function withServer(fn) {
  const { app, db } = createTestServer();
  const server = await new Promise((resolve) => {
    const listening = app.listen(0, '127.0.0.1', () => resolve(listening));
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
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  return { status: response.status, data: await response.json() };
}

test('Messagerie : création, historique et isolation des participants', async () => {
  await withServer(async (baseUrl) => {
    const unauthorized = await api(baseUrl, '/conversations');
    assert.equal(unauthorized.status, 401);

    const created = await api(baseUrl, '/conversations', {
      method: 'POST',
      token: 'token-u_1',
      body: { productId: 'p_1' },
    });
    assert.equal(created.status, 201);
    const conversationId = created.data.id;

    const sent = await api(baseUrl, `/conversations/${conversationId}/messages`, {
      method: 'POST',
      token: 'token-u_1',
      body: { content: 'Bonjour, la robe est-elle disponible ?' },
    });
    assert.equal(sent.status, 201);

    const sellerMessages = await api(baseUrl, `/conversations/${conversationId}/messages`, {
      token: 'token-u_2',
    });
    assert.equal(sellerMessages.status, 200);
    assert.equal(sellerMessages.data[0].content, 'Bonjour, la robe est-elle disponible ?');

    const outsiderMessages = await api(baseUrl, `/conversations/${conversationId}/messages`, {
      token: 'token-u_3',
    });
    assert.equal(outsiderMessages.status, 403);

    const sameConversation = await api(baseUrl, '/conversations', {
      method: 'POST',
      token: 'token-u_1',
      body: { productId: 'p_1' },
    });
    assert.equal(sameConversation.status, 200);
    assert.equal(sameConversation.data.id, conversationId);

    const selfConversation = await api(baseUrl, '/conversations', {
      method: 'POST',
      token: 'token-u_2',
      body: { productId: 'p_1' },
    });
    assert.equal(selfConversation.status, 400);
  });
});

test('Assistant : renvoie une erreur explicite si la clé Gemini est absente', async () => {
  const previousGeminiKey = process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_API_KEY;

  try {
    await withServer(async (baseUrl) => {
      const response = await api(baseUrl, '/assistant', {
        method: 'POST',
        token: 'token-u_1',
        body: { question: 'Peux-tu me conseiller ?' },
      });
      assert.equal(response.status, 503);
      assert.match(response.data.message, /GEMINI_API_KEY n’est pas configurée/);
    });
  } finally {
    if (previousGeminiKey === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = previousGeminiKey;
  }
});

test('Assistant : transmet la question libre à Gemini et valide les cartes côté serveur', async () => {
  const originalFetch = global.fetch;
  const previousGeminiKey = process.env.GEMINI_API_KEY;
  let geminiPayload;
  let geminiUrl;

  process.env.GEMINI_API_KEY = 'test-key-not-for-logs';
  global.fetch = async (url, options) => {
    if (!String(url).startsWith('https://generativelanguage.googleapis.com/')) {
      return originalFetch(url, options);
    }

    geminiUrl = String(url);
    geminiPayload = JSON.parse(options.body);
    return new Response(JSON.stringify({
        candidates: [{ content: { parts: [{ text: 'Voici une réponse libre générée par Gemini.' }] } }],
      }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
  };

  try {
    await withServer(async (baseUrl) => {
      const response = await api(baseUrl, '/assistant', {
        method: 'POST',
        token: 'token-u_1',
        body: {
          question: 'Explique-moi librement comment associer beige et blanc.',
          history: [
            { role: 'user', content: 'Je cherche une tenue pour un mariage.' },
            { role: 'assistant', content: 'Bien sûr, quelle palette préférez-vous ?' },
          ],
          context: { products: [{ id: 'p_1', title: 'Robe bordeaux', price: 240 }] },
          recommendedProductIds: ['p_1', 'p_absent'],
        },
      });

      assert.equal(response.status, 200);
      assert.equal(response.data.source, 'gemini');
      assert.equal(response.data.answer, 'Voici une réponse libre générée par Gemini.');
      assert.deepEqual(response.data.products.map((product) => product.id), ['p_1']);
      assert.deepEqual(geminiPayload.contents[0], {
        role: 'user',
        parts: [{ text: 'Je cherche une tenue pour un mariage.' }],
      });
      assert.equal(geminiPayload.contents.at(-1).role, 'user');
      assert.match(geminiPayload.contents.at(-1).parts[0].text, /^Explique-moi librement/);
      assert.doesNotMatch(geminiPayload.contents.at(-1).parts[0].text, /verifiedAnswer/);
      assert.equal(geminiPayload.systemInstruction.parts[0].text.includes('Réponds librement'), true);
      assert.match(geminiUrl, /gemini-3\.5-flash-lite:generateContent/);
    });
  } finally {
    global.fetch = originalFetch;
    if (previousGeminiKey === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = previousGeminiKey;
  }
});

test('Assistant : garde le 401 pour la session et convertit le 401 Gemini en 502', async () => {
  const originalFetch = global.fetch;
  const previousGeminiKey = process.env.GEMINI_API_KEY;

  process.env.GEMINI_API_KEY = 'test-key-not-for-logs';
  global.fetch = async (url, options) => {
    if (!String(url).startsWith('https://generativelanguage.googleapis.com/')) {
      return originalFetch(url, options);
    }
    return new Response(JSON.stringify({
      error: { code: 401, message: 'invalid API key' },
    }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    });
  };

  try {
    await withServer(async (baseUrl) => {
      const expiredSession = await api(baseUrl, '/assistant', {
        method: 'POST',
        body: { question: 'Que puis-je porter demain ?' },
      });
      assert.equal(expiredSession.status, 401);
      assert.match(expiredSession.data.message, /Non autorisé|Session expirée/);

      const response = await api(baseUrl, '/assistant', {
        method: 'POST',
        token: 'token-u_1',
        body: { question: 'Que puis-je porter demain ?' },
      });
      assert.equal(response.status, 502);
      assert.match(response.data.message, /Erreur de configuration Gemini/);
      assert.equal(response.data.answer, undefined);
    });
  } finally {
    global.fetch = originalFetch;
    if (previousGeminiKey === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = previousGeminiKey;
  }
});

test('Assistant : renvoie une erreur HTTP quand le réseau Gemini échoue', async () => {
  const originalFetch = global.fetch;
  const previousGeminiKey = process.env.GEMINI_API_KEY;

  process.env.GEMINI_API_KEY = 'test-key-not-for-logs';
  global.fetch = async (url, options) => {
    if (!String(url).startsWith('https://generativelanguage.googleapis.com/')) {
      return originalFetch(url, options);
    }
    throw new TypeError('simulated network failure');
  };

  try {
    await withServer(async (baseUrl) => {
      const response = await api(baseUrl, '/assistant', {
        method: 'POST',
        token: 'token-u_1',
        body: { question: 'Donne-moi un conseil de style.' },
      });
      assert.equal(response.status, 502);
      assert.match(response.data.message, /Impossible de joindre Gemini/);
      assert.equal(response.data.answer, undefined);
    });
  } finally {
    global.fetch = originalFetch;
    if (previousGeminiKey === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = previousGeminiKey;
  }
});

test('Assistant : renvoie une erreur explicite quand le quota Gemini est dépassé', async () => {
  const originalFetch = global.fetch;
  const previousGeminiKey = process.env.GEMINI_API_KEY;

  process.env.GEMINI_API_KEY = 'test-key-not-for-logs';
  global.fetch = async (url, options) => {
    if (!String(url).startsWith('https://generativelanguage.googleapis.com/')) {
      return originalFetch(url, options);
    }
    const error = new Error('quota exceeded');
    error.status = 429;
    throw error;
  };

  try {
    await withServer(async (baseUrl) => {
      const response = await api(baseUrl, '/assistant', {
        method: 'POST',
        token: 'token-u_1',
        body: { question: 'Peux-tu me suggérer une tenue ?' },
      });
      assert.equal(response.status, 502);
      assert.match(response.data.message, /Quota Gemini dépassé/);
      assert.equal(response.data.answer, undefined);
    });
  } finally {
    global.fetch = originalFetch;
    if (previousGeminiKey === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = previousGeminiKey;
  }
});

test('Assistant : renvoie une erreur si Gemini ne produit aucun texte', async () => {
  const originalFetch = global.fetch;
  const previousGeminiKey = process.env.GEMINI_API_KEY;

  process.env.GEMINI_API_KEY = 'test-key-not-for-logs';
  global.fetch = async (url, options) => {
    if (!String(url).startsWith('https://generativelanguage.googleapis.com/')) {
      return originalFetch(url, options);
    }
    return new Response(JSON.stringify({
      candidates: [{ content: { parts: [] } }],
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  };

  try {
    await withServer(async (baseUrl) => {
      const response = await api(baseUrl, '/assistant', {
        method: 'POST',
        token: 'token-u_1',
        body: { question: 'Peux-tu me suggérer une tenue ?' },
      });
      assert.equal(response.status, 502);
      assert.match(response.data.message, /Gemini n’a pas fourni de réponse exploitable/);
      assert.equal(response.data.answer, undefined);
    });
  } finally {
    global.fetch = originalFetch;
    if (previousGeminiKey === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = previousGeminiKey;
  }
});
