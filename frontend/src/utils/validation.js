// Fonctions de validation des formulaires d'authentification et de profil.
// Chaque fonction retourne un objet { champ: "message d'erreur" }.
// Un objet vide signifie que le formulaire est valide.

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_REGEX = /^\+?[0-9\s.-]{8,15}$/;
const URL_REGEX = /^https?:\/\/\S+$/i;

export const isValidEmail = (email) => EMAIL_REGEX.test(String(email).trim());

function checkPassword(password, field, errors) {
  if (!password) errors[field] = 'Le mot de passe est obligatoire.';
  else if (password.length < 6) errors[field] = 'Au moins 6 caractères.';
  else if (!/[0-9]/.test(password) || !/[A-Za-z]/.test(password))
    errors[field] = 'Le mot de passe doit contenir des lettres et des chiffres.';
}

export function validateLogin({ email, password }) {
  const errors = {};
  if (!email?.trim()) errors.email = "L'email est obligatoire.";
  else if (!isValidEmail(email)) errors.email = "Format d'email invalide.";
  if (!password) errors.password = 'Le mot de passe est obligatoire.';
  return errors;
}

export function validateRegister({ firstName, lastName, email, password, confirmPassword, acceptTerms }) {
  const errors = {};
  if (!firstName?.trim()) errors.firstName = 'Prénom obligatoire.';
  if (!lastName?.trim()) errors.lastName = 'Nom obligatoire.';

  if (!email?.trim()) errors.email = "L'email est obligatoire.";
  else if (!isValidEmail(email)) errors.email = "Format d'email invalide.";

  checkPassword(password, 'password', errors);

  if (!confirmPassword) errors.confirmPassword = 'Veuillez confirmer le mot de passe.';
  else if (confirmPassword !== password) errors.confirmPassword = 'Les mots de passe ne correspondent pas.';

  if (!acceptTerms) errors.acceptTerms = 'Vous devez accepter les conditions.';
  return errors;
}

export function validateProfile({ firstName, lastName, phone, avatarUrl }) {
  const errors = {};
  if (!firstName?.trim()) errors.firstName = 'Prénom obligatoire.';
  if (!lastName?.trim()) errors.lastName = 'Nom obligatoire.';
  if (phone?.trim() && !PHONE_REGEX.test(phone.trim())) errors.phone = 'Numéro de téléphone invalide.';
  if (avatarUrl?.trim() && !URL_REGEX.test(avatarUrl.trim())) errors.avatarUrl = 'URL invalide (http:// ou https://).';
  return errors;
}

export function validatePasswordChange({ currentPassword, newPassword, confirmNewPassword }) {
  const errors = {};
  if (!currentPassword) errors.currentPassword = 'Mot de passe actuel obligatoire.';
  checkPassword(newPassword, 'newPassword', errors);
  if (!errors.newPassword && newPassword === currentPassword)
    errors.newPassword = "Le nouveau mot de passe doit être différent de l'actuel.";
  if (confirmNewPassword !== newPassword) errors.confirmNewPassword = 'Les mots de passe ne correspondent pas.';
  return errors;
}

export const hasErrors = (errors) => Object.values(errors).some(Boolean);
