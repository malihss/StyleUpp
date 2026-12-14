// Logique pure du panier et des commandes (Étudiant 4).
// Aucune dépendance React / React Native : testable avec `node --test`.
// Les mêmes règles sont appliquées côté backend (backend/cartOrders.js) et dans le faux serveur (mockCartOrders.js).

export const SHIPPING_FEE = 30; // DH
export const FREE_SHIPPING_THRESHOLD = 500; // DH : livraison offerte à partir de ce montant

// Statuts d'une commande, dans l'ordre normal de progression.
export const ORDER_STATUSES = [
  { id: 'pending', label: 'En attente', icon: 'time-outline', description: 'Commande reçue, en attente de confirmation.' },
  { id: 'confirmed', label: 'Confirmée', icon: 'checkmark-circle-outline', description: 'Le vendeur a confirmé votre commande.' },
  { id: 'shipped', label: 'Expédiée', icon: 'cube-outline', description: 'Votre colis est en route.' },
  { id: 'delivered', label: 'Livrée', icon: 'bag-check-outline', description: 'Commande livrée. Merci !' },
];
export const CANCELLED_STATUS = { id: 'cancelled', label: 'Annulée', icon: 'close-circle-outline', description: 'Commande annulée.' };

export const statusMeta = (id) => ORDER_STATUSES.find((s) => s.id === id) || (id === 'cancelled' ? CANCELLED_STATUS : ORDER_STATUSES[0]);

// Une commande peut être annulée tant qu'elle n'est pas expédiée.
export const canCancel = (status) => status === 'pending' || status === 'confirmed';

// Statut suivant dans la progression (null si livrée ou annulée). Sert à la simulation de démo.
export function nextStatus(status) {
  const i = ORDER_STATUSES.findIndex((s) => s.id === status);
  return i >= 0 && i < ORDER_STATUSES.length - 1 ? ORDER_STATUSES[i + 1].id : null;
}

export const round2 = (n) => Math.round(Number(n || 0) * 100) / 100;

// Frais de livraison : 0 si panier vide ou montant >= seuil.
export const shippingFor = (subtotal) => (subtotal <= 0 || subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FEE);

// Raisons d'indisponibilité d'un article du panier.
export const UNAVAILABLE_REASONS = {
  deleted: "Cette annonce a été supprimée par le vendeur.",
  sold: 'Cet article a déjà été vendu.',
  own: "C'est votre propre annonce.",
};

// Calcule les totaux à partir de lignes { price, available }. Les articles indisponibles ne sont jamais comptés.
export function computeTotals(lines = []) {
  const valid = lines.filter((l) => l && l.available !== false);
  const subtotal = round2(valid.reduce((sum, l) => sum + Number(l.price || 0), 0));
  const shipping = shippingFor(subtotal);
  return {
    itemCount: valid.length,
    unavailableCount: lines.length - valid.length,
    subtotal,
    shipping,
    total: round2(subtotal + shipping),
    missingForFreeShipping: subtotal > 0 && subtotal < FREE_SHIPPING_THRESHOLD ? round2(FREE_SHIPPING_THRESHOLD - subtotal) : 0,
  };
}

// ---------- Validation du formulaire de commande ----------
export const PAYMENT_METHODS = [
  { id: 'card', label: 'Carte bancaire', icon: 'card-outline', hint: 'Paiement simulé (aucun débit réel)' },
  { id: 'cash', label: 'Paiement à la livraison', icon: 'cash-outline', hint: 'Réglez en espèces à la réception' },
];

export function validateShipping({ fullName, phone, address, city } = {}) {
  const errors = {};
  if (!String(fullName || '').trim() || String(fullName).trim().length < 3) errors.fullName = 'Indiquez votre nom complet.';
  const digits = String(phone || '').replace(/[\s.\-()]/g, '');
  if (!/^\+?\d{9,15}$/.test(digits)) errors.phone = 'Numéro de téléphone invalide (9 à 15 chiffres).';
  if (String(address || '').trim().length < 5) errors.address = "Indiquez votre adresse de livraison (5 caractères minimum).";
  if (String(city || '').trim().length < 2) errors.city = 'Indiquez votre ville.';
  return { valid: Object.keys(errors).length === 0, errors };
}

export const digitsOnly = (s) => String(s || '').replace(/\D/g, '');

// Algorithme de Luhn : détecte les numéros de carte mal saisis.
export function luhnValid(number) {
  const d = digitsOnly(number);
  if (d.length < 13 || d.length > 19) return false;
  let sum = 0;
  for (let i = 0; i < d.length; i++) {
    let n = Number(d[d.length - 1 - i]);
    if (i % 2 === 1) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
  }
  return sum % 10 === 0;
}

// Format MM/AA ; la carte doit être valide jusqu'à la fin du mois indiqué.
export function expiryValid(expiry, now = new Date()) {
  const m = String(expiry || '').match(/^(\d{2})\s*\/\s*(\d{2})$/);
  if (!m) return false;
  const month = Number(m[1]);
  const year = 2000 + Number(m[2]);
  if (month < 1 || month > 12) return false;
  return new Date(year, month, 1) > now; // 1er jour du mois suivant
}

export function validateCard({ number, expiry, cvc, holder } = {}, now = new Date()) {
  const errors = {};
  if (String(holder || '').trim().length < 3) errors.holder = 'Nom du titulaire obligatoire.';
  if (!luhnValid(number)) errors.number = 'Numéro de carte invalide.';
  if (!expiryValid(expiry, now)) errors.expiry = 'Date invalide ou expirée (MM/AA).';
  if (!/^\d{3,4}$/.test(String(cvc || ''))) errors.cvc = 'Code de sécurité invalide.';
  return { valid: Object.keys(errors).length === 0, errors };
}

// Met en forme la saisie : "4242424242424242" -> "4242 4242 4242 4242" ; "1226" -> "12/26"
export const formatCardNumber = (s) => digitsOnly(s).slice(0, 19).replace(/(.{4})/g, '$1 ').trim();
export function formatExpiry(s) {
  const d = digitsOnly(s).slice(0, 4);
  return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d;
}
export const last4 = (number) => digitsOnly(number).slice(-4);

// Carte de test refusée volontairement (pour tester la gestion d'erreur de paiement).
export const DECLINED_TEST_CARD = '4000000000000002';

export const formatOrderDate = (iso) =>
  new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
export const formatOrderDateTime = (iso) =>
  new Date(iso).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

// Libellés d'affichage du paiement d'une commande.
export function describePayment(payment = {}) {
  const method = payment.method === 'card' ? (payment.last4 ? `Carte •••• ${payment.last4}` : 'Carte bancaire') : 'Paiement à la livraison';
  const statusLabels = { paid: 'Payé', pending: 'À régler à la livraison', refunded: 'Remboursé' };
  return { method, status: statusLabels[payment.status] || 'En attente' };
}

// Regroupe les filtres de l'historique des commandes.
export const ORDER_FILTERS = [
  { id: 'all', label: 'Toutes', test: () => true },
  { id: 'active', label: 'En cours', test: (o) => ['pending', 'confirmed', 'shipped'].includes(o.status) },
  { id: 'delivered', label: 'Livrées', test: (o) => o.status === 'delivered' },
  { id: 'cancelled', label: 'Annulées', test: (o) => o.status === 'cancelled' },
];
export const filterOrders = (orders, filterId) => orders.filter((ORDER_FILTERS.find((f) => f.id === filterId) || ORDER_FILTERS[0]).test);
