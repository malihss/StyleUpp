// Service d'authentification et de profil (Étudiant 1).
// Contrat des endpoints REST (à valider avec le groupe) :
//
//   POST /api/auth/register   body { firstName, lastName, email, password } -> { token, user }
//   POST /api/auth/login      body { email, password }                      -> { token, user }
//   POST /api/auth/logout     (Bearer)                                      -> { message }
//   GET  /api/users/me        (Bearer)                                      -> user
//   PUT  /api/users/me        (Bearer) body { firstName?, lastName?, phone?, address?, avatarUrl? } -> user
//   PUT  /api/users/me/password (Bearer) body { currentPassword, newPassword } -> { message }
//
//   user = { id, firstName, lastName, email, phone, address, avatarUrl, createdAt }
import { apiRequest } from './api';
import { mockApi } from './mockServer';
import { USE_MOCK } from './config';
import { getSession } from '../utils/storage';

const currentToken = async () => (await getSession())?.token;

export const authService = {
  register: (payload) =>
    USE_MOCK
      ? mockApi.register(payload)
      : apiRequest('/auth/register', { method: 'POST', body: payload, auth: false }),

  login: (credentials) =>
    USE_MOCK
      ? mockApi.login(credentials)
      : apiRequest('/auth/login', { method: 'POST', body: credentials, auth: false }),

  logout: async () =>
    USE_MOCK ? mockApi.logout(await currentToken()) : apiRequest('/auth/logout', { method: 'POST' }),

  getProfile: async () => (USE_MOCK ? mockApi.getProfile(await currentToken()) : apiRequest('/users/me')),

  updateProfile: async (updates) =>
    USE_MOCK
      ? mockApi.updateProfile(await currentToken(), updates)
      : apiRequest('/users/me', { method: 'PUT', body: updates }),

  changePassword: async (payload) =>
    USE_MOCK
      ? mockApi.changePassword(await currentToken(), payload)
      : apiRequest('/users/me/password', { method: 'PUT', body: payload }),
};
