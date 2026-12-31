// Petits utilitaires d'affichage de la messagerie (sans dépendance : testés avec node --test).
const formatPrice = (value) => `${Number(value || 0).toLocaleString('fr-FR')} DH`; // même format que utils/catalog.js

// Offre minimale autorisée (même règle que le serveur : 40 % du prix)
export const MIN_OFFER_RATIO = 0.4;

// Suggestions rapides : -10 %, -20 %, -30 %
export const offerSuggestions = (price) =>
  [0.9, 0.8, 0.7].map((r) => Math.round(price * r)).filter((v, i, a) => v > 0 && v < price && a.indexOf(v) === i);

export const OFFER_STATUS = {
  pending: { label: 'En attente', color: '#9A6A00', bg: '#FFF4D6', icon: 'time-outline' },
  accepted: { label: 'Acceptée', color: '#1F6B3A', bg: '#E3F3E8', icon: 'checkmark-circle' },
  declined: { label: 'Refusée', color: '#B3261E', bg: '#FBE7E8', icon: 'close-circle' },
  cancelled: { label: 'Remplacée', color: '#8C7F81', bg: '#F1ECEC', icon: 'remove-circle-outline' },
};

// Aperçu du dernier message dans la liste des conversations
export function messagePreview(message, meId) {
  if (!message) return 'Nouvelle conversation';
  const mine = message.senderId === meId;
  if (message.type === 'offer') {
    const status = OFFER_STATUS[message.offer?.status]?.label?.toLowerCase() ?? '';
    return `${mine ? 'Vous : ' : ''}Offre de ${formatPrice(message.offer?.amount)} · ${status}`;
  }
  return `${mine && message.type !== 'system' ? 'Vous : ' : ''}${message.content}`;
}

// « 14:05 » aujourd'hui, « hier », sinon « 12 déc. »
export function shortDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  const now = new Date();
  if (d.toDateString() === now.toDateString()) return d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (d.toDateString() === yesterday.toDateString()) return 'hier';
  return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
}

// Validation d'une offre côté app (même règle que le serveur)
export function validateOffer(value, price, minRatio = MIN_OFFER_RATIO) {
  const amount = Math.round(Number(String(value).replace(',', '.')));
  if (!value || !Number.isFinite(amount) || amount <= 0) return { error: 'Indiquez un montant.' };
  if (amount >= price) return { error: `Votre offre doit être inférieure à ${formatPrice(price)}.` };
  const min = Math.ceil(price * minRatio);
  if (amount < min) return { error: `Offre trop basse : minimum ${formatPrice(min)}.` };
  return { amount };
}
