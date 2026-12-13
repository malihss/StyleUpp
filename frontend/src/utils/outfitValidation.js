// Validation du formulaire de création / modification d'une tenue (Étudiant 3).
export const MAX_OUTFIT_NAME = 60;
export const MIN_OUTFIT_NAME = 2;
export const MAX_OUTFIT_DESCRIPTION = 300;
export const MAX_OUTFIT_ITEMS = 20;

export function validateOutfit({ name, description = '', productIds = [] }) {
  const errors = {};
  const trimmedName = String(name || '').trim();
  const trimmedDesc = String(description || '').trim();
  const ids = Array.isArray(productIds) ? [...new Set(productIds.filter(Boolean))] : [];

  if (!trimmedName) {
    errors.name = 'Le nom de la tenue est obligatoire.';
  } else if (trimmedName.length < MIN_OUTFIT_NAME || trimmedName.length > MAX_OUTFIT_NAME) {
    errors.name = `Le nom doit contenir entre ${MIN_OUTFIT_NAME} et ${MAX_OUTFIT_NAME} caractères.`;
  }

  if (trimmedDesc.length > MAX_OUTFIT_DESCRIPTION) {
    errors.description = `La description ne doit pas dépasser ${MAX_OUTFIT_DESCRIPTION} caractères.`;
  }

  if (ids.length === 0) {
    errors.products = 'Sélectionnez au moins un vêtement pour enregistrer cette tenue.';
  } else if (ids.length > MAX_OUTFIT_ITEMS) {
    errors.products = `Vous pouvez associer au maximum ${MAX_OUTFIT_ITEMS} vêtements.`;
  }

  return { valid: Object.keys(errors).length === 0, errors };
}
