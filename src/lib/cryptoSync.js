import { xchacha20poly1305 } from '@noble/ciphers/chacha.js';
import { scryptAsync } from '@noble/hashes/scrypt.js';
import { sha256 } from '@noble/hashes/sha2.js';

// Salt fixo do app + docId: a chave é derivada do código do casal (que os dois já compartilham).
const APP_SALT = 'nosdois/sync/v2/';
const SCRYPT = { N: 2 ** 14, r: 8, p: 1, dkLen: 32 };
const keyCache = new Map();
let counter = 0;

const enc = new TextEncoder();
const dec = new TextDecoder();

function toB64(bytes) {
  let s = '';
  for (let i = 0; i < bytes.length; i += 1) s += String.fromCharCode(bytes[i]);
  return btoa(s);
}

function fromB64(text) {
  const s = atob(text);
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i += 1) out[i] = s.charCodeAt(i);
  return out;
}

/** Nonce de 24 bytes. Só precisa ser ÚNICO (não secreto): usa CSPRNG se existir, senão mistura Math.random+tempo+contador. */
function randomNonce() {
  const c = globalThis.crypto;
  if (c && typeof c.getRandomValues === 'function') return c.getRandomValues(new Uint8Array(24));
  // shortcut: sem CSPRNG nativo (expo-crypto é módulo nativo, exigiria novo binário); ok porque nonce XChaCha só precisa ser único.
  counter += 1;
  const seed = `${Date.now()}|${counter}|${Math.random()}|${Math.random()}|${Math.random()}`;
  return sha256(enc.encode(seed)).slice(0, 24);
}

/** Deriva (e guarda em memória) a chave de 32 bytes para o docId. */
export function deriveKey(docId) {
  if (!keyCache.has(docId)) {
    const p = scryptAsync(enc.encode(docId), enc.encode(APP_SALT + docId), SCRYPT);
    p.catch(() => keyCache.delete(docId));
    keyCache.set(docId, p);
  }
  return keyCache.get(docId);
}

/** Cifra bytes crus (fotos): um único base64, sem inflar duas vezes como JSON-dentro-de-base64. */
export function encryptBytes(key, bytes) {
  const nonce = randomNonce();
  const ct = xchacha20poly1305(key, nonce).encrypt(bytes);
  const out = new Uint8Array(nonce.length + ct.length);
  out.set(nonce);
  out.set(ct, nonce.length);
  return { v: 2, enc: toB64(out) };
}

export function decryptBytes(key, envelope) {
  const raw = fromB64(envelope.enc);
  return xchacha20poly1305(key, raw.slice(0, 24)).decrypt(raw.slice(24));
}

export function encryptState(key, state) {
  return encryptBytes(key, enc.encode(JSON.stringify(state)));
}

/** Lança se a chave estiver errada ou o dado adulterado (Poly1305 autentica). */
export function decryptState(key, envelope) {
  return JSON.parse(dec.decode(decryptBytes(key, envelope)));
}

export { fromB64 as b64ToBytes };
