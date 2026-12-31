
import { apiRequest } from './api';
import { USE_MOCK } from './config';
import { formatPrice, colorById } from '../utils/catalog';

const normalize = (value) => {
  let text = String(value || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[’']/g, ' ')
    .replace(/[?!,;:.]/g, ' ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const synonyms = [
    [/\b(pas cher|petit budget|budget serre|economique)\b/g, 'moins de'],
    [/\bcombien ca coute\b/g, 'prix'],
    [/\bc est combien\b/g, 'prix'],
    [/\bmontre moi\b/g, 'affiche'],
    [/\bvetements\b/g, 'vetement'],
    [/\bau dessus\b/g, 'plus de'],
    [/\b(en rupture|ruptures|ruputs|epuise|epuises|plus en stock|plus disponible|rupture de stock)\b/g, 'stock rupture'],
    [/\b(disponible|disponibles|en stock|inventaire|quantite|quantites)\b/g, 'stock disponible'],
    [/\bmax\b/g, 'maximum'],
    [/\bmin\b/g, 'minimum'],
    [/\bsans depasser\b/g, 'budget maximum'],
    [/\bpas plus de\b/g, 'budget maximum'],
    [/\bau moins\b/g, 'prix minimum'],
    [/\bentre\b/g, 'fourchette'],
    [/\ble moins cher\b/g, 'prix minimum'],
    [/\ble plus cher\b/g, 'prix maximum'],
    [/\bmoyen(ne)?\b/g, 'moyenne'],
    [/\btaille(s)?\b/g, 'taille'],
    [/\bcouleur(s)?\b/g, 'couleur'],
    [/\bcategorie(s)?\b/g, 'categorie'],
    [/\bfavori(s)?\b/g, 'favori'],
    [/\btenue(s)?\b/g, 'tenue'],
    [/\bpaniers?\b/g, 'panier'],
    [/\bcommandes?\b/g, 'commande'],
  ];

  synonyms.forEach(([pattern, replacement]) => {
    text = text.replace(pattern, replacement);
  });

  return text;
};

const normalizeId = (value) => normalize(value).replace(/\s+/g, '-');

function getSizeMatch(question) {
  const match = question.match(/\b(xs|s|m|l|xl|xxl|36|37|38|39|40|41|42|unique)\b/i);
  return match ? normalize(match[1]) : null;
}

function getColorMatch(question) {
  const colors = ['noir', 'blanc', 'beige', 'marron', 'bordeaux', 'rouge', 'rose', 'bleu', 'vert', 'gris'];
  return colors.find((color) => question.includes(normalize(color))) || null;
}

function getCategoryMatch(question) {
  const aliases = [
    ['robe', 'robes'],
    ['haute', 'hauts'],
    ['haut', 'hauts'],
    ['pantalon', 'pantalons'],
    ['jean', 'pantalons'],
    ['veste', 'vestes'],
    ['chaussure', 'chaussures'],
    ['accessoire', 'accessoires'],
  ];

  return aliases.find(([word]) => question.includes(word))?.[1] || null;
}

function getConditionMatch(question) {
  const conditions = [
    ['neuf', 'neuf'],
    ['neuve', 'neuf'],
    ['neuf avec etiquette', 'neuf'],
    ['très bon', 'tres-bon'],
    ['tres bon', 'tres-bon'],
    ['excellent', 'tres-bon'],
    ['bon état', 'bon'],
    ['bon', 'bon'],
    ['correct', 'correct'],
    ['acceptable', 'correct'],
  ];

  return conditions.find(([word]) => question.includes(normalize(word)))?.[1] || null;
}

function getBudgetMatch(question) {
  return getPriceConstraints(question).max;
}

function getPriceConstraints(question) {
  const q = normalize(question);

  const rangeMatch =
    q.match(/(?:fourchette|entre|de)\s*(\d+(?:[.,]\d+)?)\s*(?:dh|mad|dirhams?)?\s*(?:et|a|-)\s*(\d+(?:[.,]\d+)?)\s*(?:dh|mad|dirhams?)?/i);

  if (rangeMatch) {
    return {
      min: Number(String(rangeMatch[1]).replace(',', '.')),
      max: Number(String(rangeMatch[2]).replace(',', '.')),
    };
  }

  const minMatch =
    q.match(/(?:minimum|min|au moins|a partir de|plus de|superieur a)\s*(\d+(?:[.,]\d+)?)\s*(?:dh|mad|dirhams?)?/i) ||
    q.match(/(\d+(?:[.,]\d+)?)\s*(?:dh|mad|dirhams?)?\s*(?:minimum|min)/i);

  const maxMatch =
    q.match(/(?:maximum|max|sans depasser|pas plus de|moins de|jusqu a|inferieur a|budget(?: max)?(?: de)?|mon budget(?: est)?|ne depasse pas)\s*(?:mon budget\s*)?(?:est\s*)?(\d+(?:[.,]\d+)?)\s*(?:dh|mad|dirhams?)?/i) ||
    q.match(/(\d+(?:[.,]\d+)?)\s*(?:dh|mad|dirhams?)?\s*(?:maximum|max|sans depasser|mon budget)/i);

  const fallbackNumber = q.match(/\b(\d{2,}(?:[.,]\d+)?)\s*(?:dh|mad|dirhams?)?\b/i);
  const hasBudgetWord = /(budget|depasse|maximum|max|pas plus|moins de)/.test(q);

  return {
    min: minMatch ? Number(String(minMatch[1]).replace(',', '.')) : null,
    max: maxMatch
      ? Number(String(maxMatch[1]).replace(',', '.'))
      : hasBudgetWord && fallbackNumber
        ? Number(String(fallbackNumber[1]).replace(',', '.'))
        : null,
  };
}

function price(value) {
  return formatPrice(value);
}

function listNames(items) {
  return items
    .map((item) => `• ${item.title} — ${price(item.price)} (taille ${item.size}, ${colorById(item.color)?.label || item.color})`)
    .join('\n');
}

function visualProducts(items = []) {
  return (Array.isArray(items) ? items : [])
    .filter((item) => item)
    .map((item) => ({
      id: item.id || item.productId,
      title: item.title || item.name,
      name: item.name || item.title,
      price: item.price,
      image: item.image || item.images?.[0] || null,
      category: item.category,
      size: item.size,
      color: item.color,
      condition: item.condition,
      sellerId: item.sellerId,
      sellerName: item.sellerName,
    }))
    .filter((item) => item.id && item.title);
}

function getStockInfo(item) {
  const stockFields = [item?.stock, item?.quantity, item?.qty, item?.countInStock];

  const knownQuantity = stockFields.find(
    (value) => value !== undefined && value !== null && value !== ''
  );

  const availableField = item?.isAvailable ?? item?.available;
  const quantity = knownQuantity === undefined ? null : Number(knownQuantity);
  const unavailable = availableField === false || (Number.isFinite(quantity) && quantity <= 0);

  return {
    quantity: Number.isFinite(quantity) ? quantity : null,
    unavailable,
  };
}

function buildContext({ user, products, favorites, outfits, cart, orders }) {
  const mine = (products || []).filter((p) => p.sellerId === user?.id);
  const catalog = products || [];
  const favoriteItems = favorites || [];
  const outfitItems = outfits || [];
  const cartItems = cart?.items || [];
  const orderItems = orders || [];

  const amounts = mine.map((p) => Number(p.price || 0));

  const average = amounts.length
    ? amounts.reduce((sum, value) => sum + value, 0) / amounts.length
    : 0;

  const mostExpensive = mine.length
    ? mine.reduce((a, b) => (Number(b.price) > Number(a.price) ? b : a))
    : null;

  const leastExpensive = mine.length
    ? mine.reduce((a, b) => (Number(b.price) < Number(a.price) ? b : a))
    : null;

  const activeStatuses = ['pending', 'confirmed', 'shipped'];

  return {
    userId: user?.id || null,
    catalog,
    mine,
    catalogCount: catalog.length,
    mineCount: mine.length,
    mineAveragePrice: Math.round(average * 100) / 100,
    mineTotalValue: Math.round(amounts.reduce((sum, value) => sum + value, 0) * 100) / 100,
    mostExpensive,
    leastExpensive,
    favorites: favoriteItems,
    outfits: outfitItems,
    cart: cartItems,
    orders: orderItems,
    activeOrders: orderItems.filter((o) => activeStatuses.includes(o.status)),
  };
}

// Détermine si l'utilisateur demande ses tenues sauvegardées
// ou souhaite recevoir une nouvelle suggestion vestimentaire.
function asksSavedOutfits(question) {
  return /(mes tenues|tenues enregistrees|tenues sauvegardees|mes looks|affiche.*tenues|voir.*tenues|liste.*tenues|tenues que j ai creees)/.test(question);
}

// Compose une proposition de tenue à partir des articles du catalogue.
function suggestOutfit(question, context) {
  const q = normalize(question);
  const catalog = context.catalog || [];

  if (!catalog.length) {
    return {
      text: 'Je peux vous proposer une tenue, mais aucun vêtement n’est actuellement disponible dans le catalogue StyleUp. Vous pouvez consulter le catalogue ou revenir lorsque de nouveaux articles seront disponibles.',
      context,
      products: [],
    };
  }

  const colorMatch = getColorMatch(q);
  const budgetMatch = getBudgetMatch(q);

  let availableProducts = [...catalog];

  if (budgetMatch !== null) {
    availableProducts = availableProducts.filter(
      (item) => Number(item.price) <= budgetMatch
    );
  }

  if (colorMatch) {
    const sameColor = availableProducts.filter(
      (item) => normalize(item.color).includes(colorMatch)
    );

    if (sameColor.length) {
      availableProducts = sameColor;
    }
  }

  if (!availableProducts.length) {
    return {
      text: 'Je n’ai pas trouvé de vêtements correspondant à vos critères dans le catalogue actuel. Essayez avec un autre budget ou une autre couleur.',
      context,
      products: [],
    };
  }

  const findCategory = (words) => {
    return availableProducts.find((item) => {
      const category = normalize(item.category);
      const title = normalize(item.title || item.name);
      return words.some((word) => category.includes(word) || title.includes(word));
    });
  };

  const top = findCategory(['haut', 'chemise', 'blouse', 't shirt', 'pull', 'top']);
  const bottom = findCategory(['pantalon', 'jean', 'jupe']);
  const shoes = findCategory(['chaussure', 'basket', 'mocassin', 'botte']);
  const accessories = findCategory(['accessoire', 'sac', 'ceinture', 'montre']);

  const selected = [];
  [top, bottom, shoes, accessories].forEach((item) => {
    if (item && !selected.some((existing) => existing.id === item.id)) {
      selected.push(item);
    }
  });

  // Si le catalogue ne contient pas assez de catégories différentes,
  // proposer quand même des articles réellement disponibles.
  if (selected.length < 2) {
    availableProducts.forEach((item) => {
      if (
        selected.length < 4 &&
        !selected.some((existing) => existing.id === item.id)
      ) {
        selected.push(item);
      }
    });
  }

  const style = /(chic|elegant|elegante|soiree)/.test(q)
    ? 'chic et élégant'
    : /(sport|sportif|sportive|gym)/.test(q)
      ? 'sportif et confortable'
      : /(ete|estival|plage)/.test(q)
        ? 'décontracté et estival'
        : /(hiver|froid)/.test(q)
          ? 'confortable pour l’hiver'
          : 'classique et élégant';

  const descriptions = [];

  if (top) descriptions.push(`un haut : ${top.title}`);
  if (bottom) descriptions.push(`un bas : ${bottom.title}`);
  if (shoes) descriptions.push(`des chaussures : ${shoes.title}`);
  if (accessories) descriptions.push(`un accessoire : ${accessories.title}`);

  const recommendation = descriptions.length
    ? descriptions.join(', ')
    : 'les articles présentés dans le catalogue';

  return {
    text: `Voici ma suggestion pour un look ${style} ! Je vous conseille de composer votre tenue avec ${recommendation}. Vous pouvez associer ces pièces avec des couleurs neutres pour obtenir un ensemble harmonieux. Voici les articles disponibles dans StyleUp qui peuvent vous aider à composer ce look.`,
    context,
    products: visualProducts(selected),
  };
}

function localAnswer(question, data) {
  const q = normalize(question);
  const context = buildContext(data);
  const firstName = data.user?.firstName ? ` ${data.user.firstName}` : '';

  if (!q.trim()) {
    return {
      text: 'Posez-moi une question précise sur les vêtements, favoris, tenues, panier ou commandes.',
      context,
    };
  }

  if (/^(merci|merci beaucoup|je te remercie|avec plaisir|c est gentil|super|ok|d accord)/.test(q)) {
    return {
      text: 'Avec plaisir ! Je peux aussi vous aider à trouver des vêtements, composer une tenue, consulter vos favoris ou suivre vos commandes. Que souhaitez-vous faire ensuite ?',
      context,
      products: [],
    };
  }

  if (/(bonjour|bonsoir|salut|aide|comment.*utilis|comment faire|a quoi tu sers|que peux tu faire)/.test(q)) {
    return {
      text: `Bonjour${firstName}. Je peux vérifier à partir des données réelles : vos annonces, les prix, les tailles et couleurs disponibles, les favoris, les tenues, le panier, les commandes et les informations de stock disponibles.\nExemples : « Quels vêtements coûtent moins de 200 DH ? », « Quelles sont mes robes noires en taille M ? » ou « Quel est le statut de mes commandes ? »`,
      context,
    };
  }

  // Gestion des tenues : cette condition doit être placée AVANT
  // les autres conditions générales qui concernent le catalogue.
  if (/(tenue|look|habiller|style vestimentaire)/.test(q)) {
    if (asksSavedOutfits(q)) {
      if (!context.outfits.length) {
        return {
          text: 'Vous n’avez aucune tenue enregistrée pour le moment. Je peux toutefois vous proposer une nouvelle tenue à partir des vêtements disponibles dans le catalogue.',
          context,
          products: [],
        };
      }

      const outfitProducts = context.outfits.flatMap(
        (outfit) => outfit.products || []
      );

      return {
        text: `Vous avez ${context.outfits.length} tenue${context.outfits.length > 1 ? 's' : ''} enregistrée${context.outfits.length > 1 ? 's' : ''} :\n${context.outfits.map((o) => `• ${o.name} — ${o.products?.length || o.productIds?.length || 0} article(s), ${price(o.totalPrice)}`).join('\n')}`,
        context,
        products: visualProducts(outfitProducts),
      };
    }

    return suggestOutfit(q, context);
  }

  const priceConstraints = getPriceConstraints(q);

  if (priceConstraints.min !== null || priceConstraints.max !== null) {
    if (/panier|cart/.test(q)) {
      const cartItems = context.cart || [];
      const total = cartItems.reduce((sum, item) => sum + Number(item.price || 0), 0);

      if (!cartItems.length) {
        return {
          text: 'Votre panier ne contient aucun article, donc aucun montant ne dépasse la limite indiquée.',
          context,
          products: [],
        };
      }

      if (priceConstraints.max !== null) {
        const remaining = Math.round((priceConstraints.max - total) * 100) / 100;

        if (total <= priceConstraints.max) {
          return {
            text: `Le contenu actuel de votre panier coûte ${price(total)} au total, donc il respecte votre budget maximum de ${price(priceConstraints.max)}. Reliquat : ${price(remaining)}.`,
            context,
            products: visualProducts(cartItems),
          };
        }

        return {
          text: `Le contenu actuel de votre panier coûte ${price(total)}, soit ${price(Math.abs(remaining))} de plus que votre budget maximum de ${price(priceConstraints.max)}.`,
          context,
          products: visualProducts(cartItems),
        };
      }
    }

    const sizeMatch = getSizeMatch(q);
    const colorMatch = getColorMatch(q);
    const categoryMatch = getCategoryMatch(q);
    const conditionMatch = getConditionMatch(q);

    let matching = [...context.catalog];

    if (sizeMatch) matching = matching.filter((item) => normalize(item.size) === normalize(sizeMatch));
    if (colorMatch) matching = matching.filter((item) => normalize(item.color) === normalize(colorMatch));
    if (categoryMatch) matching = matching.filter((item) => normalize(item.category) === normalize(categoryMatch));
    if (conditionMatch) matching = matching.filter((item) => normalize(item.condition) === normalize(conditionMatch));
    if (priceConstraints.max !== null) matching = matching.filter((item) => Number(item.price) <= priceConstraints.max);
    if (priceConstraints.min !== null) matching = matching.filter((item) => Number(item.price) >= priceConstraints.min);

    matching.sort((a, b) => Number(a.price) - Number(b.price));

    if (!matching.length) {
      const constraintText = priceConstraints.min !== null && priceConstraints.max !== null
        ? `entre ${price(priceConstraints.min)} et ${price(priceConstraints.max)}`
        : priceConstraints.max !== null
          ? `sans dépasser ${price(priceConstraints.max)}`
          : `à partir de ${price(priceConstraints.min)}`;

      return {
        text: `Aucun article réel du catalogue ne correspond à cette limite ${constraintText}.`,
        context,
        products: [],
      };
    }

    if (priceConstraints.min !== null && priceConstraints.max !== null) {
      return {
        text: `Voici ${matching.length} article${matching.length > 1 ? 's' : ''} dont le prix est compris entre ${price(priceConstraints.min)} et ${price(priceConstraints.max)}.\n${listNames(matching)}`,
        context,
        products: visualProducts(matching),
      };
    }

    if (priceConstraints.max !== null) {
      const cheapest = matching[0];
      const remaining = Math.round((priceConstraints.max - Number(cheapest.price)) * 100) / 100;

      return {
        text: `Vous pouvez acheter ${matching.length} article${matching.length > 1 ? 's' : ''} réel${matching.length > 1 ? 's' : ''} sans dépasser ${price(priceConstraints.max)}. Le moins cher coûte ${price(cheapest.price)} ; il reste ${price(remaining)} par rapport à votre budget.\n${listNames(matching)}`,
        context,
        products: visualProducts(matching),
      };
    }

    return {
      text: `Voici ${matching.length} article${matching.length > 1 ? 's' : ''} dont le prix est au minimum de ${price(priceConstraints.min)}.\n${listNames(matching)}`,
      context,
      products: visualProducts(matching),
    };
  }

  if (/(prix moyen|moyenne des prix|moyenne.*prix|prix en moyenne)/.test(q)) {
    if (!context.mineCount) {
      return {
        text: 'Impossible de calculer un prix moyen : vous n’avez aucune annonce enregistrée.',
        context,
      };
    }

    return {
      text: `Le prix moyen de vos ${context.mineCount} annonces est de ${price(context.mineAveragePrice)}.`,
      context,
    };
  }

  if (/(prix (minimum|min|plus bas|le plus bas)|moins chere|moins cher|article.*prix.*bas|pas cher)/.test(q)) {
    if (!context.mineCount) {
      return {
        text: 'Vous n’avez aucune annonce enregistrée, donc aucun prix minimum à partir de vos annonces.',
        context,
      };
    }

    return {
      text: `Votre annonce au prix minimum est « ${context.leastExpensive.title} » à ${price(context.leastExpensive.price)}.`,
      context,
      products: visualProducts([context.leastExpensive]),
    };
  }

  if (/(prix (maximum|max|plus eleve|plus haut|le plus cher)|article.*plus cher|produit.*plus cher|la plus chere|le plus cher)/.test(q)) {
    if (!context.mineCount) {
      return {
        text: 'Vous n’avez aucune annonce enregistrée, donc aucun prix maximum à partir de vos annonces.',
        context,
      };
    }

    return {
      text: `Votre annonce au prix maximum est « ${context.mostExpensive.title} » à ${price(context.mostExpensive.price)}.`,
      context,
      products: visualProducts([context.mostExpensive]),
    };
  }

  if (/(combien.*article|nombre.*annonce|combien.*vente|mes annonces|mes articles)/.test(q)) {
    if (!context.mineCount) {
      return {
        text: 'Vous n’avez actuellement aucune annonce enregistrée.',
        context,
      };
    }

    return {
      text: `Vous avez ${context.mineCount} annonce${context.mineCount > 1 ? 's' : ''} en ligne.\n${listNames(context.mine)}`,
      context,
      products: visualProducts(context.mine),
    };
  }

  if (/(article.*plus (cher|populaire)|plus cher|produit.*plus (cher|populaire)|populaire)/.test(q)) {
    if (!context.mineCount) {
      return {
        text: 'Vous n’avez aucun article en vente, donc aucun article populaire à déterminer.',
        context,
      };
    }

    const favoriteCounts = new Map();

    context.favorites.forEach((item) => {
      favoriteCounts.set(item.id, (favoriteCounts.get(item.id) || 0) + 1);
    });

    context.outfits.forEach((outfit) =>
      (outfit.productIds || outfit.products?.map((p) => p.id) || []).forEach((id) =>
        favoriteCounts.set(id, (favoriteCounts.get(id) || 0) + 1)
      )
    );

    const ranked = context.mine
      .map((item) => ({
        ...item,
        popularity: favoriteCounts.get(item.id) || 0,
      }))
      .sort((a, b) => b.popularity - a.popularity || Number(b.price) - Number(a.price));

    const first = ranked[0];

    if (first.popularity === 0) {
      return {
        text: `Aucun de vos articles n’est enregistré dans les favoris ou les tenues. L’article au prix le plus élevé est « ${context.mostExpensive.title} » à ${price(context.mostExpensive.price)}.`,
        context,
        products: visualProducts([context.mostExpensive]),
      };
    }

    return {
      text: `L’article le plus représenté dans les favoris ou tenues est « ${first.title} » avec ${first.popularity} référence${first.popularity > 1 ? 's' : ''}, au prix de ${price(first.price)}.`,
      context,
      products: visualProducts([first]),
    };
  }

  if (/(moins cher|prix.*bas|moins.*prix)/.test(q)) {
    if (!context.mineCount) {
      return {
        text: 'Vous n’avez aucune annonce enregistrée.',
        context,
      };
    }

    return {
      text: `Votre annonce au prix le plus bas est « ${context.leastExpensive.title} » à ${price(context.leastExpensive.price)}.`,
      context,
      products: visualProducts([context.leastExpensive]),
    };
  }

  if (/(commande|livraison|livree|en cours|statut)/.test(q)) {
    if (!context.orders.length) {
      return {
        text: 'Vous n’avez aucune commande enregistrée.',
        context,
      };
    }

    if (/derniere|dernier/.test(q)) {
      const latest = context.orders[0];

      return {
        text: `Votre dernière commande est ${latest.orderNumber || latest.id}, au statut « ${latest.status} », pour un total de ${price(latest.total)}.`,
        context,
      };
    }

    if (/livree|livrees|livre|livres|terminee|terminees|arrivee|arrivees/.test(q)) {
      const delivered = context.orders.filter((order) => order.status === 'delivered');

      if (!delivered.length) {
        return {
          text: 'Aucune commande livrée n’est enregistrée actuellement.',
          context,
        };
      }

      const total = delivered.reduce((sum, order) => sum + Number(order.total || 0), 0);

      return {
        text: `${delivered.length} commande${delivered.length > 1 ? 's' : ''} livrée${delivered.length > 1 ? 's' : ''} sont enregistrées, pour un montant total de ${price(total)}.`,
        context,
      };
    }

    if (/en cours|en traitement|attente|pending|confirme|expedie/.test(q)) {
      const active = context.activeOrders;

      if (!active.length) {
        return {
          text: 'Aucune commande en cours n’est enregistrée actuellement.',
          context,
        };
      }

      const total = active.reduce((sum, order) => sum + Number(order.total || 0), 0);

      const details = active
        .map((order) => `• ${order.orderNumber || order.id} — ${order.status} — ${price(order.total)}`)
        .join('\n');

      return {
        text: `${active.length} commande${active.length > 1 ? 's' : ''} en cours, pour un montant total de ${price(total)}.\n${details}`,
        context,
      };
    }

    const counts = context.orders.reduce((acc, order) => {
      acc[order.status] = (acc[order.status] || 0) + 1;
      return acc;
    }, {});

    const activeCount = context.activeOrders.length;

    const statuses = Object.entries(counts)
      .map(([status, count]) => `${status} : ${count}`)
      .join(', ');

    const total = context.orders.reduce((sum, order) => sum + Number(order.total || 0), 0);

    return {
      text: `Vous avez ${context.orders.length} commande${context.orders.length > 1 ? 's' : ''}, dont ${activeCount} en cours. Statuts — ${statuses}. Montant total : ${price(total)}.`,
      context,
    };
  }

  if (/(favori|favorites|coeur|aiment)/.test(q)) {
    if (!context.favorites.length) {
      return {
        text: 'Vous n’avez actuellement aucun vêtement dans vos favoris.',
        context,
      };
    }

    return {
      text: `Vous avez ${context.favorites.length} favori${context.favorites.length > 1 ? 's' : ''}.\n${listNames(context.favorites)}`,
      context,
      products: visualProducts(context.favorites),
    };
  }

  if (/(panier|cart)/.test(q)) {
    if (!context.cart.length) {
      return {
        text: 'Votre panier ne contient aucun article.',
        context,
      };
    }

    return {
      text: `Votre panier contient ${context.cart.length} article${context.cart.length > 1 ? 's' : ''}.\n${listNames(context.cart)}`,
      context,
      products: visualProducts(context.cart),
    };
  }

  if (/rupture|stock|epuise|disponible|quantite|inventaire/.test(q)) {
    const catalogWithStock = context.catalog
      .map((item) => ({
        ...item,
        stockInfo: getStockInfo(item),
      }))
      .filter((item) =>
        item.stockInfo.quantity !== null ||
        item.available !== undefined ||
        item.isAvailable !== undefined
      );

    const outOfStock = catalogWithStock.filter((item) => item.stockInfo.unavailable);
    const available = catalogWithStock.filter((item) => !item.stockInfo.unavailable);

    if (outOfStock.length) {
      const details = outOfStock
        .map((item) => {
          const quantity = item.stockInfo.quantity !== null
            ? ` — quantité ${item.stockInfo.quantity}`
            : ' — indisponible';

          return `• ${item.title}${quantity}`;
        })
        .join('\n');

      return {
        text: `${outOfStock.length} article${outOfStock.length > 1 ? 's' : ''} sont en rupture de stock selon les données actuelles.\n${details}`,
        context,
        products: visualProducts(outOfStock),
      };
    }

    if (catalogWithStock.length) {
      const known = available
        .map((item) =>
          item.stockInfo.quantity !== null
            ? `• ${item.title} — quantité ${item.stockInfo.quantity}`
            : `• ${item.title} — disponible`
        )
        .join('\n');

      return {
        text: `Aucun article n’est en rupture de stock selon les données actuelles.${known ? `\n${known}` : ''}`,
        context,
        products: visualProducts(available),
      };
    }

    return {
      text: 'Aucune donnée réelle de stock ou de disponibilité n’est actuellement disponible pour les articles du catalogue.',
      context,
      products: [],
    };
  }

  if (/trie|trier|ordre|croissant|decroissant|du moins cher|du plus cher/.test(q) && /(prix|cout|tarif|cher)/.test(q)) {
    const ascending = /croissant|moins cher|minimum|min/.test(q);

    const sorted = [...context.catalog]
      .filter((item) => Number.isFinite(Number(item.price)))
      .sort((a, b) =>
        ascending
          ? Number(a.price) - Number(b.price)
          : Number(b.price) - Number(a.price)
      );

    if (!sorted.length) {
      return {
        text: 'Aucun prix d’article n’est renseigné dans les données du catalogue.',
        context,
        products: [],
      };
    }

    return {
      text: `Voici les ${sorted.length} articles réels triés par prix ${ascending ? 'croissant' : 'décroissant'}.\n${listNames(sorted)}`,
      context,
      products: visualProducts(sorted),
    };
  }

  const sizeMatch = getSizeMatch(q);
  const colorMatch = getColorMatch(q);
  const categoryMatch = getCategoryMatch(q);
  const conditionMatch = getConditionMatch(q);
  const budgetMatch = getBudgetMatch(q);

  let results = [...context.catalog];

  if (sizeMatch) results = results.filter((item) => normalize(item.size) === normalize(sizeMatch));
  if (colorMatch) results = results.filter((item) => normalize(item.color) === normalize(colorMatch));
  if (categoryMatch) results = results.filter((item) => normalize(item.category) === normalize(categoryMatch));
  if (conditionMatch) results = results.filter((item) => normalize(item.condition) === normalize(conditionMatch));
  if (budgetMatch !== null) results = results.filter((item) => Number(item.price) <= budgetMatch);

  const asksCatalog = /(robe|vetement|article|taille|couleur|prix|moins de|catalogue|disponible|pantalon|veste|chaussure|accessoire)/.test(q);

  if (asksCatalog) {
    if (sizeMatch || colorMatch || categoryMatch || budgetMatch !== null) {
      if (!results.length) {
        return {
          text: 'Aucun vêtement disponible ne correspond exactement à ces critères dans le catalogue actuel.',
          context,
          products: [],
        };
      }

      return {
        text: `Voici ${results.length} vêtement${results.length > 1 ? 's' : ''} correspondant${results.length > 1 ? 's' : ''} aux données disponibles :\n${listNames(results)}`,
        context,
        products: visualProducts(results),
      };
    }
  }

  if (/(prix|combien coute|tarif)/.test(q)) {
    const matched = context.catalog.find(
      (item) => item.title && q.includes(normalize(item.title))
    );

    if (matched) {
      return {
        text: `« ${matched.title} » coûte ${price(matched.price)}.`,
        context,
        products: visualProducts([matched]),
      };
    }
  }

  const outOfScope = /(meteo|temps qu il fait|recette|cuisine|film|serie|sport|football|politique|president|traduire|histoire generale|quel age as tu|blague|code python|javascript)/.test(q);

  if (outOfScope) {
    return {
      text: 'Cette demande sort du périmètre des données disponibles dans StyleUp. Je peux vous aider avec les annonces, prix, tailles, couleurs, stocks, favoris, tenues, panier et commandes.\nEssayez par exemple : « Trouve une veste beige en taille L » ou « Quels sont mes favoris ? »',
      context,
      products: [],
    };
  }

  const styleUpScope =
    /(article|vetement|robe|pantalon|jean|veste|chaussure|accessoire|prix|taille|couleur|categorie|etat|stock|rupture|favori|tenue|look|panier|commande|livraison)/.test(q);

  if (styleUpScope) {
    return {
      text: 'Je comprends que cette demande concerne les données StyleUp, mais certains critères ne sont pas suffisamment précis. Indiquez une catégorie, une taille, une couleur, un état ou une limite de prix.\nExemples : « Une robe noire en taille M », « Articles bon état sous 300 DH », « Quels favoris ai-je ? » ou « Quel est mon prix minimum ? »',
      context,
      products: [],
    };
  }

  return {
    text: 'Je ne dispose pas de données réelles StyleUp pour répondre à cette demande hors catalogue, favoris, tenues, panier ou commandes. Indiquez une question portant sur ces informations.\nExemples : « Montre mes tenues », « Combien d’articles ai-je en vente ? » ou « Quelles commandes sont en cours ? »',
    context,
    products: [],
  };
}

export const smartAssistantService = {
  // Mode mock (pas de backend) ou Gemini indisponible : réponse locale à partir des données StyleUp.
  async ask(question, data, history = []) {
    const context = buildContext(data);
    const offline = () => {
      const local = localAnswer(question, data);
      return { answer: local.text, source: 'local', context, products: local.products || [] };
    };
    if (USE_MOCK) return offline();

    let response;
    try {
      response = await apiRequest('/assistant', {
        method: 'POST',
        timeoutMs: 30000,
        body: {
          question,
          history,
          context,
        },
      });
    } catch {
      return offline();
    }

    if (typeof response.answer !== 'string' || !response.answer.trim()) return offline();

    return {
      answer: response.answer,
      source: response.source || 'gemini',
      context,
      products: Array.isArray(response.products) ? response.products : [],
    };
  },
};

export { buildContext, localAnswer };
