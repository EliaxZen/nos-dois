const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function uid() {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

export function createCoupleCode() {
  let raw = '';
  for (let i = 0; i < 6; i += 1) {
    raw += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
  }
  return `${raw.slice(0, 3)}-${raw.slice(3)}`;
}

export function normalizeCoupleCode(value) {
  return String(value || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .replace(/^([A-Z0-9]{3})([A-Z0-9]{3})$/, '$1-$2');
}

export function coupleDocId(code) {
  return normalizeCoupleCode(code).replace('-', '');
}
