import test from 'node:test';
import assert from 'node:assert/strict';
import {
  deriveWaxSealKey,
  generateCircleCredentials,
  sealPayload,
  unsealPayload,
} from '../src/lib/waxSealCrypto.js';

test('Wax Seal AES-GCM encrypts and decrypts with matching key and rejects wrong key', async () => {
  const { circleCode, waxSealSecret } = generateCircleCredentials();
  assert.match(circleCode, /^[A-Z]{4}-\d{3}$/);
  assert.ok(waxSealSecret.length >= 16);

  const keyA = await deriveWaxSealKey(waxSealSecret, circleCode);
  const keyWrong = await deriveWaxSealKey('wrong-secret-passphrase', circleCode);

  const payload = {
    name: 'Moony',
    lat: 51.7534,
    lng: -1.254,
    spiritAnimal: 'wolf',
  };

  const sealed = await sealPayload(keyA, payload);
  assert.ok(sealed.iv.length > 8);
  assert.ok(sealed.ciphertext.length > 16);

  const unsealed = await unsealPayload(keyA, sealed.iv, sealed.ciphertext);
  assert.deepEqual(unsealed, payload);

  const rejected = await unsealPayload(keyWrong, sealed.iv, sealed.ciphertext);
  assert.equal(rejected, null);
});
