// Stockage local avec AsyncStorage.
// On ne stocke JAMAIS le mot de passe : uniquement le jeton de session,
// les infos publiques de l'utilisateur et les préférences.
import AsyncStorage from '@react-native-async-storage/async-storage';

export const STORAGE_KEYS = {
  SESSION: '@styleup/session', // { token, user }
  PREFERENCES: '@styleup/preferences', // { rememberEmail, rememberedEmail, notifications }
};

async function getJSON(key, fallback = null) {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (e) {
    console.warn(`[storage] lecture impossible (${key})`, e);
    return fallback;
  }
}

async function setJSON(key, value) {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    console.warn(`[storage] écriture impossible (${key})`, e);
  }
}

// --- Session ---
export const getSession = () => getJSON(STORAGE_KEYS.SESSION);
export const saveSession = (session) => setJSON(STORAGE_KEYS.SESSION, session);
export const clearSession = () => AsyncStorage.removeItem(STORAGE_KEYS.SESSION);

// --- Préférences ---
export const DEFAULT_PREFS = { rememberEmail: true, rememberedEmail: '', notifications: true };
export const getPreferences = async () => ({ ...DEFAULT_PREFS, ...(await getJSON(STORAGE_KEYS.PREFERENCES, {})) });
export const savePreferences = async (prefs) => {
  const next = { ...(await getPreferences()), ...prefs };
  if (!next.rememberEmail) next.rememberedEmail = '';
  await setJSON(STORAGE_KEYS.PREFERENCES, next);
  return next;
};
