import { sha256 } from '@noble/hashes/sha2.js';
import { bytesToHex } from '@noble/hashes/utils.js';

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
/** 26 chars × 5 bits = 130 bits: segredo do casal (chave E2E), não dá pra chutar. */
export const STRONG_LEN = 26;
const enc = new TextEncoder();
let counter = 0;

export function uid() {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

function randomBytes(n) {
  const c = globalThis.crypto;
  if (c && typeof c.getRandomValues === 'function') return c.getRandomValues(new Uint8Array(n));
  // shortcut: sem CSPRNG nativo no APK atual, mistura várias fontes num sha256; trocar por expo-crypto no próximo APK.
  counter += 1;
  const seed = [Date.now(), counter, typeof performance !== 'undefined' ? performance.now() : 0];
  for (let i = 0; i < 16; i += 1) seed.push(Math.random());
  return sha256(enc.encode(seed.join('|'))).slice(0, n);
}

/** Código curto antigo (ABC-DEF). Só para casais que já usam; novos recebem o forte. */
export function createLegacyCoupleCode() {
  let raw = '';
  for (let i = 0; i < 6; i += 1) {
    raw += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
  }
  return `${raw.slice(0, 3)}-${raw.slice(3)}`;
}

/** Segredo forte do casal (vai no link de convite). */
export function createCoupleCode() {
  const bytes = randomBytes(STRONG_LEN);
  let raw = '';
  for (let i = 0; i < STRONG_LEN; i += 1) raw += ALPHABET[bytes[i] & 31];
  return raw;
}

export function normalizeCoupleCode(value) {
  const raw = String(value || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
  if (raw.length === STRONG_LEN) return raw;
  return raw.replace(/^([A-Z0-9]{3})([A-Z0-9]{3})$/, '$1-$2');
}

export function isStrongCode(code) {
  return normalizeCoupleCode(code).length === STRONG_LEN;
}

/** Id público do doc. Forte: hash (a URL não entrega o segredo). Curto: o próprio código (legado). */
export function coupleDocId(code) {
  const norm = normalizeCoupleCode(code);
  if (norm.length === STRONG_LEN) return `k${bytesToHex(sha256(enc.encode(`nosdois/doc/v3/${norm}`))).slice(0, 32)}`;
  return norm.replace('-', '');
}

/** Id opaco de um pedaço (chunk) de foto no KV: hash de docId + foto + índice, não revela nada. */
export function photoDocId(code, photoId, index = 0) {
  return `p${bytesToHex(sha256(enc.encode(`nosdois/photo/v1/${coupleDocId(code)}/${photoId}/${index}`))).slice(0, 40)}`;
}

/** Material da chave E2E: o segredo (forte) ou o docId (legado, compatível com a 1.0). */
export function coupleKeyId(code) {
  return isStrongCode(code) ? normalizeCoupleCode(code) : coupleDocId(code);
}

/** Exibição em blocos de 4 (ABCD-EFGH-…); curto fica ABC-DEF. */
export function formatCoupleCode(code) {
  const norm = normalizeCoupleCode(code);
  if (norm.length !== STRONG_LEN) return norm;
  return norm.match(/.{1,4}/g).join('-');
}

/** Dedo-duro curto pra conferir de boca que os dois estão no mesmo cantinho. */
export function codeFingerprint(code) {
  const id = coupleDocId(code);
  return id ? id.slice(-4).toUpperCase() : '';
}

export function inviteLink(code) {
  return `nosdois://pair?c=${normalizeCoupleCode(code).replace('-', '')}`;
}

/** Aceita link de convite, mensagem colada inteira ou só o código. */
export function codeFromInvite(text) {
  const s = String(text || '');
  const link = s.match(/[?&]c=([A-Za-z0-9-]+)/);
  if (link) return normalizeCoupleCode(link[1]);
  const strong = s
    .toUpperCase()
    .replace(/[^A-Z0-9 \n-]/g, ' ')
    .match(/(?:[A-Z0-9]{4}-?){6}[A-Z0-9]{2}/);
  if (strong) return normalizeCoupleCode(strong[0]);
  return normalizeCoupleCode(s);
}
