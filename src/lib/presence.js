import { personName } from '../theme/people.js';

export const ONLINE_WINDOW_MS = 75_000;

export function isOnline(entry, now = Date.now()) {
  return !!(entry && entry.onlineUntil && entry.onlineUntil > now);
}

export function formatSeenAgo(entry, now = Date.now()) {
  if (!entry || !entry.lastSeenAt) return null;
  if (isOnline(entry, now)) return 'aqui agora';
  const diff = Math.max(0, now - entry.lastSeenAt);
  if (diff < 60_000) return 'há instantes';
  // floor: 59,6 min não pode virar "há 60 min"
  if (diff < 3600_000) return `há ${Math.max(1, Math.floor(diff / 60_000))} min`;
  if (diff < 86400_000) return `há ${Math.max(1, Math.floor(diff / 3600_000))} h`;
  const days = Math.max(1, Math.floor(diff / 86400_000));
  return days === 1 ? 'ontem' : `há ${days} dias`;
}

/** Texto curto pra StatusPill / Ajustes. */
export function presenceLine(who, presence, now = Date.now()) {
  if (!who) return null;
  const otherId = who === 'elias' ? 'erica' : 'elias';
  const me = presence && presence[who];
  const other = presence && presence[otherId];
  const meOn = isOnline(me, now);
  const otherOn = isOnline(other, now);
  const otherName = personName(otherId);

  if (meOn && otherOn) return 'os dois aqui agora';
  if (otherOn) return `${otherName} aqui agora`;
  const seen = formatSeenAgo(other, now);
  if (seen) return `${otherName} · ${seen}`;
  return `${otherName} ainda não apareceu`;
}

const PING_MAX_AGE_MS = 24 * 3600_000;

/** Toque do outro que ainda não virou aviso neste celular (instalação nova não toca ping de dias atrás). */
export function shouldAnnouncePing(ping, who, seenIds, now = Date.now()) {
  if (!ping || !ping.id || !ping.from || ping.from === who) return false;
  if (seenIds && seenIds.has(ping.id)) return false;
  return now - (Number(ping.at) || 0) < PING_MAX_AGE_MS;
}

/** SY-02: frase curta do estado do sync (pill da Home / Ajustes). */
export function syncLine(status, lastSyncAt, now = Date.now()) {
  if (status === 'sending') return lastSyncAt ? 'enviando…' : 'conectando…';
  if (status === 'offline') return 'sem internet · salvo aqui';
  if (status === 'error') return 'não abriu a nuvem · salvo aqui';
  if (status === 'moved') return 'código mudou · ver Ajustes';
  if (!lastSyncAt) return 'sincronizado';
  const s = Math.max(0, Math.floor((now - lastSyncAt) / 1000));
  if (s < 10) return 'sincronizado agora';
  if (s < 60) return `sincronizado há ${s}s`;
  return `sincronizado há ${Math.floor(s / 60)} min`;
}
