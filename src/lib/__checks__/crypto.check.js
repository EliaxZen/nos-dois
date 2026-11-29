import assert from 'node:assert/strict';
import { decryptState, deriveKey, encryptState } from '../cryptoSync.js';

const state = { events: [{ id: 'a', title: 'jantar ❤' }], deletedIds: [], bag: {} };
const t0 = Date.now();
const key = await deriveKey('ABC234');
console.log(`kdf ms: ${Date.now() - t0}`);
assert.equal(await deriveKey('ABC234'), key, 'cache returns same key');

const env = encryptState(key, state);
assert.equal(env.v, 2);
assert.ok(!JSON.stringify(env).includes('jantar'), 'no plaintext in envelope');
assert.deepEqual(decryptState(key, env), state, 'round-trip');
assert.notEqual(encryptState(key, state).enc, env.enc, 'random nonce per write');

const wrong = await deriveKey('ABC235');
assert.throws(() => decryptState(wrong, env), 'wrong key fails');
const bad = { v: 2, enc: env.enc.slice(0, -4) + (env.enc.endsWith('AAAA') ? 'BBBB' : 'AAAA') };
assert.throws(() => decryptState(key, bad), 'tampered ciphertext fails');
console.log('crypto check ok');
