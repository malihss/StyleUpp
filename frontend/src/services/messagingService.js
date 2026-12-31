// Service Messagerie acheteur ↔ vendeur + offres de prix (Étudiant 5). Détail des règles : backend/messaging.js.
//
//   GET    /api/conversations                                    -> [conversation]
//   GET    /api/conversations/:id                                -> conversation
//   POST   /api/conversations                  { productId }     -> conversation (201 / 200 si déjà existante)
//   GET    /api/conversations/:id/messages                       -> [message]  (marque comme lu)
//   POST   /api/conversations/:id/messages     { content }       -> message
//   POST   /api/conversations/:id/offers       { amount }        -> message    (acheteur ; 40 % du prix minimum)
//   POST   /api/conversations/:id/offers/:messageId/respond { action: 'accept' | 'decline' } -> message (vendeur)
//
//   conversation = { id, product: { id, title, price, images, sold }, otherName, myRole: 'buyer'|'seller',
//                    lastMessage, unreadCount, updatedAt }
//   message      = { id, senderId, type: 'text'|'offer'|'system', content, offer?: { amount, status }, createdAt }
import { apiRequest } from './api';
import { mockMessagingApi } from './mockMessaging';
import { USE_MOCK } from './config';
import { getSession } from '../utils/storage';

const token = async () => (await getSession())?.token;
const enc = encodeURIComponent;

export const messagingService = {
  listConversations: async () => (USE_MOCK ? mockMessagingApi.listConversations(await token()) : apiRequest('/conversations')),

  getConversation: async (id) =>
    USE_MOCK ? mockMessagingApi.getConversation(await token(), id) : apiRequest(`/conversations/${enc(id)}`),

  start: async (productId) =>
    USE_MOCK
      ? mockMessagingApi.startConversation(await token(), productId)
      : apiRequest('/conversations', { method: 'POST', body: { productId } }),

  listMessages: async (id) =>
    USE_MOCK ? mockMessagingApi.listMessages(await token(), id) : apiRequest(`/conversations/${enc(id)}/messages`),

  send: async (id, content) =>
    USE_MOCK
      ? mockMessagingApi.sendMessage(await token(), id, content)
      : apiRequest(`/conversations/${enc(id)}/messages`, { method: 'POST', body: { content } }),

  makeOffer: async (id, amount) =>
    USE_MOCK
      ? mockMessagingApi.makeOffer(await token(), id, amount)
      : apiRequest(`/conversations/${enc(id)}/offers`, { method: 'POST', body: { amount } }),

  respondToOffer: async (id, messageId, action) =>
    USE_MOCK
      ? mockMessagingApi.respondToOffer(await token(), id, messageId, action)
      : apiRequest(`/conversations/${enc(id)}/offers/${enc(messageId)}/respond`, { method: 'POST', body: { action } }),
};
