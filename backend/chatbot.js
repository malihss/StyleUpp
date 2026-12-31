
const { GoogleGenAI } = require('@google/genai');

const SYSTEM_INSTRUCTION = `Tu es l’assistant shopping de StyleUp. Réponds librement en français, avec un ton professionnel, bienveillant, naturel et fluide, à toute question ou formulation.

Réponds aux conversations générales, aux salutations, remerciements et au revoir, et donne des conseils de mode adaptés. Utilise l'historique récent pour comprendre les questions de suivi.

Lorsque la question porte sur les données du compte ou le catalogue StyleUp, appuie-toi uniquement sur le contexte réel transmis. N’invente aucun produit, prix, stock, commande ou caractéristique manquante. Réponds toujours en JSON avec les champs "answer" (texte) et "productIds" (tableau d'identifiants de produits réellement pertinents, vide si aucun).`;

function normalizeHistory(history) {
  if (!Array.isArray(history)) return [];

  return history
    .slice(-12)
    .map((turn) => {
      const role =
        turn?.role === 'assistant' || turn?.role === 'model'
          ? 'assistant'
          : turn?.role === 'user'
            ? 'user'
            : null;

      const content =
        typeof turn?.content === 'string'
          ? turn.content.trim().slice(0, 2000)
          : typeof turn?.text === 'string'
            ? turn.text.trim().slice(0, 2000)
            : '';

      return role && content ? { role, content } : null;
    })
    .filter(Boolean);
}

function getRecommendedProducts(db, ids) {
  const requestedIds = Array.isArray(ids)
    ? [...new Set(ids.map((id) => String(id || '').trim()).filter(Boolean))]
    : [];

  const productsById = new Map(
    (db?.products || []).map((product) => [String(product.id), product])
  );

  return requestedIds
    .map((id) => productsById.get(id))
    .filter(Boolean)
    .map((product) => ({
      id: product.id,
      title: product.title,
      name: product.title,
      price: product.price,
      image: product.images?.[0] || product.image || null,
      category: product.category,
      size: product.size,
      color: product.color,
      condition: product.condition,
      sellerId: product.sellerId,
      sellerName: product.sellerName,
    }));
}

async function handleAssistantAsk(req, res, loadDb) {
  const question = String(req.body?.question || '').trim();

  if (!question) {
    return res.status(400).json({
      message: 'La question ne peut pas être vide.',
    });
  }

  const db = req.db || loadDb();
  const userId = req.user?.id;
  const userProducts = (db.products || []).filter((product) => product.sellerId === userId);
  const favoriteIds = db.favorites?.[userId] || [];
  const context = {
    user: req.user ? { firstName: req.user.firstName, lastName: req.user.lastName } : null,
    catalog: db.products || [],
    myProducts: userProducts,
    favorites: getRecommendedProducts(db, favoriteIds),
    outfits: (db.outfits || []).filter((outfit) => outfit.userId === userId || outfit.ownerId === userId),
    cart: db.carts?.[userId] || [],
    orders: (db.orders || []).filter((order) => order.userId === userId || order.buyerId === userId),
  };
  const apiKey = process.env.GEMINI_API_KEY || process.env.ASSISTANT_API_KEY;

  if (!apiKey) {
    console.error('[assistant] GEMINI_API_KEY non configurée.');
    return res.status(503).json({
      message: 'Assistant indisponible : GEMINI_API_KEY n’est pas configurée côté serveur.',
    });
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20000);

  try {
    const history = normalizeHistory(req.body?.history);

    const userContent = `${question}\n\nContexte réel StyleUp (utilise-le pour les questions sur le compte et les produits) : ${JSON.stringify(context)}`;

    const ai = new GoogleGenAI({ apiKey });
    const generationRequest = {
      model: 'gemini-3.5-flash-lite',
      contents: [
        ...history.map((turn) => ({
          role: turn.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: turn.content }],
        })),
        {
          role: 'user',
          parts: [{ text: userContent }],
        },
      ],
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        // Pas de « temperature » : paramètre retiré pour les modèles Gemini 3.5+
        maxOutputTokens: 800,
        responseMimeType: 'application/json',
        abortSignal: controller.signal,
        httpOptions: { timeout: 20000 },
      },
    };

    let response;
    for (let attempt = 0; attempt <= 2; attempt += 1) {
      try {
        response = await ai.models.generateContent(generationRequest);
        break;
      } catch (error) {
        const status = Number(error?.status || error?.response?.status);
        if (status !== 503 || attempt === 2 || controller.signal.aborted) throw error;

        const delayMs = attempt === 0 ? 600 : 1200;
        console.warn(`[assistant] Gemini HTTP 503, nouvelle tentative ${attempt + 1}/2 dans ${delayMs} ms.`);
        await new Promise((resolve) => setTimeout(resolve, delayMs));
      }
    }

    const rawText = String(response.text || '').trim();
    let generated;
    try {
      generated = JSON.parse(rawText);
    } catch {
      generated = { answer: rawText, productIds: [] };
    }
    const answer = String(generated.answer || '').trim();
    // Articles conseillés : ceux choisis par Gemini, sinon ceux proposés par l'app (toujours vérifiés dans la base)
    const ids = Array.isArray(generated.productIds) && generated.productIds.length ? generated.productIds : req.body?.recommendedProductIds;
    const recommendedProducts = getRecommendedProducts(db, ids);

    if (!answer) {
      console.warn('[assistant] Gemini n’a pas fourni de texte utilisable.');
      return res.status(502).json({
        message: 'Gemini n’a pas fourni de réponse exploitable. Veuillez réessayer.',
      });
    }

    return res.json({
      answer,
      source: 'gemini',
      products: recommendedProducts,
    });

  } catch (error) {
    if (controller.signal.aborted || error?.name === 'AbortError' || /timeout|timed out/i.test(error?.name || '')) {
      console.warn('[assistant] Délai Gemini dépassé.');
      return res.status(504).json({
        message: 'Gemini ne répond pas dans le délai imparti. Veuillez réessayer.',
      });
    }

    const status = Number(error?.status);
    if (status === 401 || status === 403) {
      console.error(`[assistant] Erreur d’authentification Gemini (HTTP ${status}).`);
      return res.status(502).json({
        message: 'Erreur de configuration Gemini : GEMINI_API_KEY est invalide ou ne permet pas cet accès.',
      });
    }
    if (status === 429) {
      console.warn('[assistant] Quota Gemini dépassé.');
      return res.status(502).json({
        message: 'Quota Gemini dépassé. Vérifiez la facturation et les limites de votre projet Google AI.',
      });
    }

    if (status === 503) {
      const message = String(error?.message || error?.cause?.message || 'Service Gemini temporairement indisponible.');
      const code = error?.code || error?.cause?.code || null;
      console.error('[assistant] Gemini temporairement indisponible après les nouvelles tentatives:', {
        status,
        message,
        code,
      });
      return res.status(503).json({
        message: 'Le service Gemini est temporairement surchargé ou indisponible. Veuillez réessayer dans quelques instants.',
      });
    }

    const responseStatus = 502;
    const detail = String(error?.message || error?.cause?.message || '').replace(/AIza[\w-]+/g, '[clé masquée]');
    console.warn('[assistant] Erreur réseau ou API Gemini:', status || error?.cause?.code || error?.name || 'inconnue');
    return res.status(responseStatus).json({
      // Sans code HTTP = Gemini injoignable (réseau, DNS...) ; sinon on renvoie le détail (clé masquée)
      message:
        status && detail
          ? `Erreur Gemini (${status}) : ${detail}`
          : 'Impossible de joindre Gemini. Vérifiez la clé et la connexion réseau du serveur.',
    });

  } finally {
    clearTimeout(timer);
  }
}

module.exports = function registerAssistantRoutes(app, { loadDb, requireAuth }) {
  const ask = (req, res) => handleAssistantAsk(req, res, loadDb);
  app.post('/api/assistant', requireAuth, ask);
  app.post('/api/assistant/ask', requireAuth, ask);
};

module.exports.normalizeHistory = normalizeHistory;
