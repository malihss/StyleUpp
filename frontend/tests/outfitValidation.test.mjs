import test from 'node:test';
import assert from 'node:assert/strict';
import { validateOutfit } from '../src/utils/outfitValidation.js';

test('validateOutfit rejette une tenue vide sans vêtement', () => {
  const res = validateOutfit({ name: 'Look d’été', description: 'Léger', productIds: [] });
  assert.equal(res.valid, false);
  assert.ok(res.errors.products);
});

test('validateOutfit rejette un nom vide ou trop court', () => {
  const emptyName = validateOutfit({ name: '   ', productIds: ['p_1'] });
  assert.equal(emptyName.valid, false);
  assert.ok(emptyName.errors.name);

  const shortName = validateOutfit({ name: 'A', productIds: ['p_1'] });
  assert.equal(shortName.valid, false);
  assert.ok(shortName.errors.name);
});

test('validateOutfit rejette une description dépassant 300 caractères', () => {
  const res = validateOutfit({
    name: 'Look bureau',
    description: 'a'.repeat(301),
    productIds: ['p_1'],
  });
  assert.equal(res.valid, false);
  assert.ok(res.errors.description);
});

test('validateOutfit accepte une tenue valide avec ou sans description', () => {
  const withoutDesc = validateOutfit({ name: 'Tenue casual', productIds: ['p_1', 'p_2'] });
  assert.equal(withoutDesc.valid, true);
  assert.deepEqual(withoutDesc.errors, {});

  const withDesc = validateOutfit({
    name: 'Soirée bordeaux',
    description: 'Parfait pour un dîner',
    productIds: ['p_1'],
  });
  assert.equal(withDesc.valid, true);
  assert.deepEqual(withDesc.errors, {});
});
