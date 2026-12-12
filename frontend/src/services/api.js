// Client HTTP générique (fetch) partagé par tous les modules.
// Ajoute automatiquement le jeton "Authorization: Bearer ..." si une session existe.
import { API_URL, REQUEST_TIMEOUT_MS } from './config';
import { getSession } from '../utils/storage';

export class ApiError extends Error {
  constructor(message, status = 0, details = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

export async function apiRequest(path, { method = 'GET', body, auth = true } = {}) {
  const headers = { 'Content-Type': 'application/json', Accept: 'application/json' };

  if (auth) {
    const session = await getSession();
    if (session?.token) headers.Authorization = `Bearer ${session.token}`;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  let response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
  } catch (e) {
    const msg =
      e.name === 'AbortError'
        ? 'Le serveur ne répond pas (délai dépassé).'
        : 'Impossible de joindre le serveur. Vérifiez votre connexion et API_URL.';
    throw new ApiError(msg, 0);
  } finally {
    clearTimeout(timer);
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    // réponse sans corps JSON
  }

  if (!response.ok) {
    throw new ApiError(data?.message || `Erreur serveur (${response.status})`, response.status, data);
  }
  return data;
}
