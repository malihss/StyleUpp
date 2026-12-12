// Données de référence du catalogue (Étudiant 2).
// Icônes : voir components/products/CategoryIcon.js
// Les mêmes identifiants sont utilisés par le backend (GET /api/categories).

export const CATEGORIES = [
  { id: 'robes', label: 'Robes' },
  { id: 'hauts', label: 'Hauts' },
  { id: 'pantalons', label: 'Pantalons' },
  { id: 'vestes', label: 'Vestes' },
  { id: 'chaussures', label: 'Chaussures' },
  { id: 'accessoires', label: 'Accessoires' },
];

export const SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL', '36', '37', '38', '39', '40', '41', '42', 'Unique'];

export const COLORS_LIST = [
  { id: 'noir', label: 'Noir', hex: '#1C1C1E' },
  { id: 'blanc', label: 'Blanc', hex: '#F4F1EC' },
  { id: 'beige', label: 'Beige', hex: '#D8C3A5' },
  { id: 'marron', label: 'Marron', hex: '#7B4B2A' },
  { id: 'bordeaux', label: 'Bordeaux', hex: '#6B1428' },
  { id: 'rouge', label: 'Rouge', hex: '#C62828' },
  { id: 'rose', label: 'Rose', hex: '#E8A0B4' },
  { id: 'bleu', label: 'Bleu', hex: '#1F3A68' },
  { id: 'vert', label: 'Vert', hex: '#3E6B48' },
  { id: 'gris', label: 'Gris', hex: '#9E9E9E' },
];

export const CONDITIONS = [
  { id: 'neuf', label: 'Neuf avec étiquette' },
  { id: 'tres-bon', label: 'Très bon état' },
  { id: 'bon', label: 'Bon état' },
  { id: 'correct', label: 'Correct' },
];

export const SORTS = [
  { id: 'recent', label: 'Plus récents' },
  { id: 'price-asc', label: 'Prix croissant' },
  { id: 'price-desc', label: 'Prix décroissant' },
];

export const MAX_PHOTOS = 4;

export const categoryById = (id) => CATEGORIES.find((c) => c.id === id);
export const colorById = (id) => COLORS_LIST.find((c) => c.id === id);
export const conditionById = (id) => CONDITIONS.find((c) => c.id === id);

export const formatPrice = (value) => `${Number(value || 0).toLocaleString('fr-FR')} DH`;

export const EMPTY_FILTERS = { category: null, sizes: [], colors: [], minPrice: '', maxPrice: '', sort: 'recent' };

export const countActiveFilters = (f) =>
  (f.category ? 1 : 0) + f.sizes.length + f.colors.length + (f.minPrice ? 1 : 0) + (f.maxPrice ? 1 : 0);
