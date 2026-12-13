// Faux serveur local utilisé quand USE_MOCK = true.
// Il reproduit EXACTEMENT les mêmes routes et formats JSON que le backend Express,
// ce qui permet de développer l'interface avant que le backend soit prêt.
// Les "utilisateurs" sont stockés dans AsyncStorage avec un mot de passe haché
// (hachage simple de démonstration — le vrai backend utilise scrypt).
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ApiError } from './api';

const DB_KEY = '@styleup/mock-db-v2';
const delay = (ms = 500) => new Promise((r) => setTimeout(r, ms));

// Hachage de démonstration (djb2 + sel). Ne PAS utiliser en production.
const demoHash = (password, salt) => {
  let h = 5381;
  const s = `${salt}:${password}`;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
  return h.toString(16);
};

const randomId = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

function makeUser({ firstName, lastName, email, password }) {
  const salt = randomId();
  return {
    id: `u_${randomId()}`,
    firstName: firstName.trim(),
    lastName: lastName.trim(),
    email: email.trim().toLowerCase(),
    phone: '',
    address: '',
    avatarUrl: '',
    createdAt: new Date().toISOString(),
    salt,
    passwordHash: demoHash(password, salt),
  };
}

async function loadDb() {
  const raw = await AsyncStorage.getItem(DB_KEY);
  if (raw) return JSON.parse(raw);
  // Compte de démonstration pré-rempli
  const demo = makeUser({ firstName: 'Sara', lastName: 'Demo', email: 'demo@styleup.com', password: 'demo123' });
  demo.id = 'u_demo';
  demo.address = 'Casablanca';
  const db = { users: [demo], tokens: {} };
  await AsyncStorage.setItem(DB_KEY, JSON.stringify(db));
  return db;
}

const saveDb = (db) => AsyncStorage.setItem(DB_KEY, JSON.stringify(db));

// Retire les champs sensibles avant de "répondre"
const publicUser = ({ salt, passwordHash, ...u }) => u;

function userFromToken(db, token) {
  const userId = token && db.tokens[token];
  const user = db.users.find((u) => u.id === userId);
  if (!user) throw new ApiError('Session expirée. Veuillez vous reconnecter.', 401);
  return user;
}

export const mockApi = {
  async register(payload) {
    await delay();
    const db = await loadDb();
    if (db.users.some((u) => u.email === payload.email.trim().toLowerCase())) {
      throw new ApiError('Un compte existe déjà avec cet email.', 409);
    }
    const user = makeUser(payload);
    const token = randomId() + randomId();
    db.users.push(user);
    db.tokens[token] = user.id;
    await saveDb(db);
    return { token, user: publicUser(user) };
  },

  async login({ email, password }) {
    await delay();
    const db = await loadDb();
    const user = db.users.find((u) => u.email === email.trim().toLowerCase());
    if (!user || user.passwordHash !== demoHash(password, user.salt)) {
      throw new ApiError('Email ou mot de passe incorrect.', 401);
    }
    const token = randomId() + randomId();
    db.tokens[token] = user.id;
    await saveDb(db);
    return { token, user: publicUser(user) };
  },

  async getProfile(token) {
    await delay(300);
    const db = await loadDb();
    return publicUser(userFromToken(db, token));
  },

  async updateProfile(token, updates) {
    await delay();
    const db = await loadDb();
    const user = userFromToken(db, token);
    ['firstName', 'lastName', 'phone', 'address', 'avatarUrl'].forEach((k) => {
      if (updates[k] !== undefined) user[k] = String(updates[k]).trim();
    });
    await saveDb(db);
    return publicUser(user);
  },

  async changePassword(token, { currentPassword, newPassword }) {
    await delay();
    const db = await loadDb();
    const user = userFromToken(db, token);
    if (user.passwordHash !== demoHash(currentPassword, user.salt)) {
      throw new ApiError('Mot de passe actuel incorrect.', 400);
    }
    user.salt = randomId();
    user.passwordHash = demoHash(newPassword, user.salt);
    await saveDb(db);
    return { message: 'Mot de passe mis à jour.' };
  },

  async logout(token) {
    await delay(200);
    const db = await loadDb();
    delete db.tokens[token];
    await saveDb(db);
    return { message: 'Déconnecté' };
  },
};

// Utilisé par les autres faux services (produits, ...) pour connaître l'utilisateur connecté.
export async function getMockUser(token) {
  const db = await loadDb();
  return publicUser(userFromToken(db, token));
}
