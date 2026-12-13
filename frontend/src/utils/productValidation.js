// Validation du formulaire de publication / modification d'un vêtement (Étudiant 2).
export function validateProduct({ title, description, price, category, size, color, condition, images }) {
  const errors = {};
  if (!images?.length) errors.images = 'Ajoutez au moins une photo.';

  if (!title?.trim()) errors.title = 'Le titre est obligatoire.';
  else if (title.trim().length < 3) errors.title = 'Au moins 3 caractères.';
  else if (title.trim().length > 60) errors.title = '60 caractères maximum.';

  if (description && description.length > 500) errors.description = '500 caractères maximum.';

  const p = Number(String(price).replace(',', '.'));
  if (!String(price).trim()) errors.price = 'Le prix est obligatoire.';
  else if (Number.isNaN(p) || p <= 0) errors.price = 'Prix invalide.';
  else if (p > 100000) errors.price = 'Prix trop élevé.';

  if (!category) errors.category = 'Choisissez une catégorie.';
  if (!size) errors.size = 'Choisissez une taille.';
  if (!color) errors.color = 'Choisissez une couleur.';
  if (!condition) errors.condition = "Choisissez l'état.";
  return errors;
}
