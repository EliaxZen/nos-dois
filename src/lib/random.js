import { sha256 } from '@noble/hashes/sha2.js';

const enc = new TextEncoder();
let counter = 0;

/** expo-crypto só existe no APK novo; em APK antigo/web/node o require falha e caímos pro próximo. */
function loadExpoCrypto() {
  try {
    return typeof require === 'function' ? require('expo-crypto') : null;
  } catch {
    return null;
  }
}

/** Fallback fraco (sem CSPRNG): mistura tempo+contador+Math.random num sha256. Só serve onde basta unicidade. */
function weakBytes(n) {
  counter += 1;
  const seed = [Date.now(), counter, typeof performance !== 'undefined' ? performance.now() : 0];
  for (let i = 0; i < 16; i += 1) seed.push(Math.random());
  return sha256(enc.encode(seed.join('|'))).slice(0, n);
}

/** Cadeia: globalThis.crypto -> expo-crypto -> fallback fraco. Fontes injetáveis p/ teste. */
export function createRandomBytes(getWebCrypto = () => globalThis.crypto, getExpo = loadExpoCrypto) {
  return function randomBytes(n) {
    try {
      const c = getWebCrypto();
      if (c && typeof c.getRandomValues === 'function') return c.getRandomValues(new Uint8Array(n));
    } catch {
      // segue a cadeia
    }
    try {
      const x = getExpo();
      if (x && typeof x.getRandomBytes === 'function') return x.getRandomBytes(n);
    } catch {
      // módulo nativo ausente
    }
    return weakBytes(n);
  };
}

export const randomBytes = createRandomBytes();
