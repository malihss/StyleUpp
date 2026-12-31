// Règles partagées entre catalogue, panier/commandes et messagerie.
//
// - Un article est « vendu » s'il figure dans une commande non annulée.
// - Une offre acceptée par le vendeur fixe le prix de l'article pour cet acheteur (panier + commande).
// - Les vendeurs de démonstration (u_seed1, u_seed2...) répondent automatiquement aux messages et aux offres,
//   pour pouvoir tester la messagerie seul.

// Identifiants des articles déjà vendus (commande non annulée).
function soldProductIds(db) {
  const sold = new Set();
  for (const o of db.orders || []) {
    if (o.status === 'cancelled') continue;
    for (const l of o.items || []) sold.add(l.productId);
  }
  return sold;
}

// Montant de la dernière offre acceptée par le vendeur pour cet acheteur et cet article (ou null).
function acceptedOfferAmount(db, buyerId, productId) {
  const conv = (db.conversations || []).find((c) => c.productId === productId && c.buyerId === buyerId);
  if (!conv) return null;
  const accepted = (db.messages || [])
    .filter((m) => m.conversationId === conv.id && m.type === 'offer' && m.offer?.status === 'accepted')
    .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
    .at(-1);
  return accepted ? accepted.offer.amount : null;
}

const isDemoSeller = (id) => /^u_seed\d+$/.test(String(id || ''));

// Offre minimale autorisée : 40 % du prix (évite les offres abusives)
const MIN_OFFER_RATIO = 0.4;
// Les vendeurs de démo acceptent à partir de 80 % du prix
const DEMO_ACCEPT_RATIO = 0.8;

const DEMO_REPLIES = [
  'Bonjour ! Oui, l’article est toujours disponible 😊',
  'Avec plaisir ! Il est en très bon état, comme sur les photos.',
  'Je peux l’envoyer dès demain. Vous pouvez aussi me faire une offre.',
  'Merci pour votre message ! N’hésitez pas si vous avez d’autres questions.',
];

module.exports = { soldProductIds, acceptedOfferAmount, isDemoSeller, MIN_OFFER_RATIO, DEMO_ACCEPT_RATIO, DEMO_REPLIES };
