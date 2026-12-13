import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeTotals, shippingFor, canCancel, nextStatus, statusMeta, validateShipping,
  luhnValid, expiryValid, validateCard, formatCardNumber, formatExpiry, last4,
  SHIPPING_FEE, FREE_SHIPPING_THRESHOLD, DECLINED_TEST_CARD,
} from '../src/utils/orderUtils.js';

test('computeTotals : panier vide -> tout à zéro, pas de frais de livraison', () => {
  const t = computeTotals([]);
  assert.deepEqual([t.itemCount, t.subtotal, t.shipping, t.total], [0, 0, 0, 0]);
});

test('computeTotals : somme des prix + frais de livraison sous le seuil', () => {
  const t = computeTotals([{ price: 100.5 }, { price: 200.25 }]);
  assert.equal(t.subtotal, 300.75);
  assert.equal(t.shipping, SHIPPING_FEE);
  assert.equal(t.total, 330.75);
  assert.equal(t.missingForFreeShipping, FREE_SHIPPING_THRESHOLD - 300.75);
});

test('computeTotals : livraison offerte à partir du seuil', () => {
  const t = computeTotals([{ price: 300 }, { price: 200 }]);
  assert.equal(t.shipping, 0);
  assert.equal(t.total, 500);
  assert.equal(t.missingForFreeShipping, 0);
});

test('computeTotals : les articles indisponibles ne sont pas comptés', () => {
  const t = computeTotals([{ price: 100 }, { price: 999, available: false }]);
  assert.equal(t.itemCount, 1);
  assert.equal(t.unavailableCount, 1);
  assert.equal(t.subtotal, 100);
});

test('computeTotals : pas d\'erreur d\'arrondi flottant (0.1 + 0.2)', () => {
  assert.equal(computeTotals([{ price: 0.1 }, { price: 0.2 }]).subtotal, 0.3);
});

test('shippingFor', () => {
  assert.equal(shippingFor(0), 0);
  assert.equal(shippingFor(499.99), SHIPPING_FEE);
  assert.equal(shippingFor(500), 0);
});

test('statuts : annulation possible seulement avant expédition', () => {
  assert.equal(canCancel('pending'), true);
  assert.equal(canCancel('confirmed'), true);
  assert.equal(canCancel('shipped'), false);
  assert.equal(canCancel('delivered'), false);
  assert.equal(canCancel('cancelled'), false);
});

test('statuts : progression pending -> confirmed -> shipped -> delivered -> fin', () => {
  assert.equal(nextStatus('pending'), 'confirmed');
  assert.equal(nextStatus('confirmed'), 'shipped');
  assert.equal(nextStatus('shipped'), 'delivered');
  assert.equal(nextStatus('delivered'), null);
  assert.equal(nextStatus('cancelled'), null);
  assert.equal(statusMeta('cancelled').label, 'Annulée');
});

test('validateShipping : champs vides rejetés, formulaire correct accepté', () => {
  const bad = validateShipping({});
  assert.equal(bad.valid, false);
  assert.deepEqual(Object.keys(bad.errors).sort(), ['address', 'city', 'fullName', 'phone']);
  const ok = validateShipping({ fullName: 'Sara Demo', phone: '+212 6 12 34 56 78', address: '12 rue des Fleurs', city: 'Casablanca' });
  assert.equal(ok.valid, true);
});

test('validateShipping : téléphone trop court', () => {
  const r = validateShipping({ fullName: 'Sara Demo', phone: '1234', address: '12 rue des Fleurs', city: 'Rabat' });
  assert.ok(r.errors.phone);
});

test('luhnValid : carte de test valide / numéro erroné', () => {
  assert.equal(luhnValid('4242 4242 4242 4242'), true);
  assert.equal(luhnValid(DECLINED_TEST_CARD), true); // numéro valide, refusé par la banque simulée
  assert.equal(luhnValid('4242 4242 4242 4241'), false);
  assert.equal(luhnValid('1234'), false);
});

test('expiryValid : format, mois, expiration', () => {
  const now = new Date(2026, 11, 13); // 13 décembre 2026
  assert.equal(expiryValid('12/26', now), true); // valable jusqu'à la fin de décembre
  assert.equal(expiryValid('11/26', now), false);
  assert.equal(expiryValid('01/30', now), true);
  assert.equal(expiryValid('13/30', now), false);
  assert.equal(expiryValid('1230', now), false);
});

test('validateCard : erreurs par champ', () => {
  const now = new Date(2026, 11, 13);
  const bad = validateCard({ number: '1111', expiry: '01/20', cvc: '1', holder: '' }, now);
  assert.equal(bad.valid, false);
  assert.deepEqual(Object.keys(bad.errors).sort(), ['cvc', 'expiry', 'holder', 'number']);
  const ok = validateCard({ number: '4242424242424242', expiry: '12/29', cvc: '123', holder: 'Sara Demo' }, now);
  assert.equal(ok.valid, true);
});

test('formatage de saisie carte', () => {
  assert.equal(formatCardNumber('4242424242424242'), '4242 4242 4242 4242');
  assert.equal(formatExpiry('1229'), '12/29');
  assert.equal(formatExpiry('1'), '1');
  assert.equal(last4('4242 4242 4242 4242'), '4242');
});

import { describePayment, filterOrders } from '../src/utils/orderUtils.js';

test('describePayment : carte, espèces, remboursement', () => {
  assert.deepEqual(describePayment({ method: 'card', last4: '4242', status: 'paid' }), { method: 'Carte •••• 4242', status: 'Payé' });
  assert.equal(describePayment({ method: 'cash', status: 'pending' }).status, 'À régler à la livraison');
  assert.equal(describePayment({ method: 'card', last4: '4242', status: 'refunded' }).status, 'Remboursé');
});

test('filterOrders : filtres de l\'historique', () => {
  const orders = [{ status: 'pending' }, { status: 'shipped' }, { status: 'delivered' }, { status: 'cancelled' }];
  assert.equal(filterOrders(orders, 'all').length, 4);
  assert.equal(filterOrders(orders, 'active').length, 2);
  assert.equal(filterOrders(orders, 'delivered').length, 1);
  assert.equal(filterOrders(orders, 'cancelled').length, 1);
  assert.equal(filterOrders(orders, 'inconnu').length, 4);
});
