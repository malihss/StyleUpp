import test from 'node:test';
import assert from 'node:assert/strict';
import { MIN_OFFER_RATIO, offerSuggestions, validateOffer, messagePreview, OFFER_STATUS } from '../src/utils/messaging.js';

test('validateOffer : montant obligatoire, inférieur au prix, au moins 40 %', () => {
  assert.match(validateOffer('', 200).error, /Indiquez un montant/);
  assert.match(validateOffer('abc', 200).error, /Indiquez un montant/);
  assert.match(validateOffer('200', 200).error, /inférieure/);
  assert.match(validateOffer('79', 200).error, /minimum/);
  assert.deepEqual(validateOffer('80', 200), { amount: 80 });
  assert.deepEqual(validateOffer('149,6', 200), { amount: 150 });
  assert.equal(MIN_OFFER_RATIO, 0.4);
});

test('offerSuggestions : -10 %, -20 %, -30 %, sans doublon ni valeur ≥ prix', () => {
  assert.deepEqual(offerSuggestions(200), [180, 160, 140]);
  assert.deepEqual(offerSuggestions(1), []);
});

test('messagePreview : textes, offres et messages système', () => {
  assert.equal(messagePreview(null, 'u_1'), 'Nouvelle conversation');
  assert.equal(messagePreview({ senderId: 'u_1', type: 'text', content: 'Salut' }, 'u_1'), 'Vous : Salut');
  assert.equal(messagePreview({ senderId: 'u_2', type: 'text', content: 'Salut' }, 'u_1'), 'Salut');
  assert.match(messagePreview({ senderId: 'u_1', type: 'offer', offer: { amount: 160, status: 'pending' } }, 'u_1'), /^Vous : Offre de 160 DH · en attente$/);
  assert.equal(messagePreview({ senderId: 'u_2', type: 'system', content: 'Offre acceptée' }, 'u_1'), 'Offre acceptée');
  assert.ok(OFFER_STATUS.accepted && OFFER_STATUS.declined && OFFER_STATUS.cancelled);
});
