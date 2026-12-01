import AsyncStorage from '@react-native-async-storage/async-storage';
import { emptyBag, markRemovedListItems, mergeBag } from './coupleBag';
import { decryptBytes, decryptState, deriveKey, encryptBytes, encryptState } from './cryptoSync';
import { coupleDocId, coupleKeyId, createCoupleCode, photoDocId, uid } from './ids';
import { asArray, asObject, fetchJson, parseJson, runSafe } from './safe';

const NAMESPACE = 'nosdois-eliaserica-agenda';
const BASE = `https://mantledb.sh/v2/${NAMESPACE}`;
const localListeners = new Map();
const statusListeners = new Set();
// começa 'sending' (conectando) até o 1º pull responder
let lastStatus = 'sending';
let lastSyncAt = 0;

function storageKey(code) {
  return `nosdois:state:${coupleDocId(code)}`;
}

function emptyState() {
  return {
    events: [],
    deletedIds: [],
    updatedAt: 0,
    presence: {},
    pushTokens: {},
    ping: null,
    bag: emptyBag(),
  };
}

function mergePushTokens(left, right) {
  const out = { ...(left || {}) };
  ['elias', 'erica'].forEach((key) => {
    const a = left && left[key];
    const b = right && right[key];
    if (!a && !b) return;
    if (!a) {
      out[key] = b;
      return;
    }
    if (!b) {
      out[key] = a;
      return;
    }
    out[key] = (b.updatedAt || 0) >= (a.updatedAt || 0) ? b : a;
  });
  return out;
}

function mergePresence(left, right) {
  const out = {};
  ['elias', 'erica'].forEach((key) => {
    const a = left && left[key];
    const b = right && right[key];
    if (!a && !b) return;
    if (!a) {
      out[key] = b;
      return;
    }
    if (!b) {
      out[key] = a;
      return;
    }
    out[key] = (b.lastSeenAt || 0) >= (a.lastSeenAt || 0) ? b : a;
  });
  return out;
}

function mergePing(left, right) {
  if (!left) return right || null;
  if (!right) return left;
  return (right.at || 0) >= (left.at || 0) ? right : left;
}

function emitLocal(code, state) {
  const listeners = localListeners.get(coupleDocId(code)) || [];
  const events = asArray(state && state.events);
  listeners.forEach((cb) => runSafe(() => cb(events, state)));
}

/** SY-02: 'online' | 'sending' | 'offline' | 'error' (não decifrou) | 'moved' (código aposentado). */
function emitStatus(status) {
  if (status === 'online') lastSyncAt = Date.now();
  if (status === lastStatus && status !== 'online') return;
  lastStatus = status;
  statusListeners.forEach((cb) => runSafe(() => cb(status, lastSyncAt)));
}

export function cloudStatus() {
  return lastStatus;
}

export function subscribeCloudStatus(onChange) {
  statusListeners.add(onChange);
  runSafe(() => onChange(lastStatus, lastSyncAt));
  return () => statusListeners.delete(onChange);
}

async function readLocal(code) {
  if (!coupleDocId(code)) return emptyState();
  try {
    const raw = await AsyncStorage.getItem(storageKey(code));
    const parsed = parseJson(raw, emptyState());
    const state = { ...emptyState(), ...asObject(parsed, emptyState()) };
    state.events = asArray(state.events).filter((item) => item && item.id);
    state.deletedIds = asArray(state.deletedIds);
    return state;
  } catch (error) {
    return emptyState();
  }
}

async function writeLocal(code, state) {
  if (!coupleDocId(code)) return;
  try {
    await AsyncStorage.setItem(storageKey(code), JSON.stringify(state || emptyState()));
  } catch (error) {
    // storage cheio ou indisponível: a tela ainda usa o estado em memória
  }
}

const localLocks = new Map();
const movedCodes = new Set();

/**
 * Lê-modifica-grava o estado local em fila por casal. Sem isso o pull de 4s
 * (que espera a rede) gravava um snapshot velho por cima de um plano recém-salvo.
 */
function updateLocal(code, mutate) {
  const id = coupleDocId(code);
  const prev = localLocks.get(id) || Promise.resolve();
  const run = prev.then(async () => {
    const current = await readLocal(code);
    const next = mutate(current);
    await writeLocal(code, next);
    return next;
  });
  const tail = run.catch(() => {});
  localLocks.set(id, tail);
  tail.then(() => {
    if (localLocks.get(id) === tail) localLocks.delete(id);
  });
  return run;
}

const META = new Set(['id', 'updatedAt', 'fieldAt', 'fieldStamp']);

/**
 * Hora de cada campo. `fieldStamp === updatedAt` prova que quem gravou conhece fieldAt;
 * versão gravada pela 1.0 (stamp velho) vale inteira no updatedAt dela = LWW de antes.
 */
function fieldTime(v, key) {
  const fresh = v.fieldAt && v.fieldStamp === v.updatedAt;
  const t = fresh ? v.fieldAt[key] : undefined;
  return typeof t === 'number' ? t : v.updatedAt || 0;
}

function tieWins(a, b) {
  return JSON.stringify(b === undefined ? null : b) >= JSON.stringify(a === undefined ? null : a);
}

/** SY-01: merge campo a campo — título de um e hora do outro, editados ao mesmo tempo, sobrevivem os dois. */
export function mergeEvent(a, b) {
  if (!a) return b;
  if (!b) return a;
  const out = {};
  const fieldAt = {};
  new Set([...Object.keys(a), ...Object.keys(b)]).forEach((key) => {
    if (META.has(key)) return;
    const ta = fieldTime(a, key);
    const tb = fieldTime(b, key);
    const pick = tb > ta || (tb === ta && tieWins(a[key], b[key])) ? b : a;
    fieldAt[key] = Math.max(ta, tb);
    if (key in pick) out[key] = pick[key];
  });
  const updatedAt = Math.max(a.updatedAt || 0, b.updatedAt || 0);
  return { ...out, id: a.id, updatedAt, fieldAt, fieldStamp: updatedAt };
}

/** Marca na versão nova só os campos que mudaram; os outros mantêm a hora antiga. */
export function stampEvent(prev, next, now = Date.now()) {
  const fieldAt = {};
  Object.keys({ ...(prev || {}), ...next }).forEach((key) => {
    if (META.has(key)) return;
    const same = prev && JSON.stringify(prev[key]) === JSON.stringify(next[key]);
    fieldAt[key] = same ? fieldTime(prev, key) : now;
  });
  return { ...next, updatedAt: now, fieldAt, fieldStamp: now };
}

export function mergeStates(local, remote) {
  const left = asObject(local, emptyState());
  const right = asObject(remote, emptyState());
  const deleted = new Set([...asArray(left.deletedIds), ...asArray(right.deletedIds)]);
  const map = new Map();
  [...asArray(left.events), ...asArray(right.events)].forEach((event) => {
    if (!event || !event.id || deleted.has(event.id)) return;
    map.set(event.id, mergeEvent(map.get(event.id), event));
  });
  return {
    // desempate por id: ordem estável nos dois celulares, senão cada pull achava diferença e regravava
    events: [...map.values()].sort(
      (a, b) => String(a.date || '').localeCompare(String(b.date || '')) || String(a.id).localeCompare(String(b.id))
    ),
    deletedIds: [...deleted].slice(-80),
    updatedAt: Math.max(left.updatedAt || 0, right.updatedAt || 0, Date.now()),
    presence: mergePresence(left.presence, right.presence),
    pushTokens: mergePushTokens(left.pushTokens, right.pushTokens),
    ping: mergePing(left.ping, right.ping),
    bag: mergeBag(left.bag, right.bag),
  };
}

function sameEvents(a, b) {
  try {
    return (
      JSON.stringify(asArray(a && a.events)) === JSON.stringify(asArray(b && b.events)) &&
      JSON.stringify(asArray(a && a.deletedIds)) === JSON.stringify(asArray(b && b.deletedIds)) &&
      JSON.stringify((a && a.presence) || {}) === JSON.stringify((b && b.presence) || {}) &&
      JSON.stringify((a && a.pushTokens) || {}) === JSON.stringify((b && b.pushTokens) || {}) &&
      JSON.stringify((a && a.ping) || null) === JSON.stringify((b && b.ping) || null) &&
      JSON.stringify((a && a.bag) || {}) === JSON.stringify((b && b.bag) || {})
    );
  } catch (_error) {
    return false;
  }
}

class CryptoError extends Error {
  constructor() {
    super('não foi possível decifrar a nuvem');
    this.name = 'CryptoError';
  }
}

/** Doc aposentado por "trocar código": nunca regravar nele (senão ressuscita o código velho). */
export class MovedError extends Error {
  constructor() {
    super('o código deste cantinho mudou');
    this.name = 'MovedError';
  }
}

// Sem `enc` e sem `events`: a 1.0 lê isso como "resposta inválida" e também não regrava.
const MOVED_MARKER = { v: 3, moved: true };

async function request(code, options = {}) {
  const id = coupleDocId(code);
  if (!id) return emptyState();
  const text = await fetchJson(`${BASE}/${id}`, {
    method: options.method || 'GET',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: options.raw
      ? JSON.stringify(options.raw)
      : options.body
        ? JSON.stringify(encryptState(await deriveKey(coupleKeyId(code)), options.body))
        : undefined,
    timeoutMs: 10000,
    empty: '',
    asText: true,
  });
  if (options.method === 'POST') return null;
  if (!text) return emptyState();
  // 200 com lixo/erro não pode virar "nuvem vazia" e ser sobrescrito pelo local
  let parsed = parseJson(text, null);
  // v2: envelope cifrado; sem `enc` = legado em texto puro (o próximo post já sobe cifrado)
  if (parsed && typeof parsed === 'object' && parsed.moved === true && typeof parsed.enc !== 'string') {
    throw new MovedError();
  }
  if (parsed && typeof parsed === 'object' && typeof parsed.enc === 'string') {
    try {
      parsed = decryptState(await deriveKey(coupleKeyId(code)), parsed);
    } catch (_error) {
      throw new CryptoError();
    }
  }
  if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.events)) {
    throw new Error('resposta inválida da nuvem');
  }
  return parsed;
}

async function post(code, state) {
  if (movedCodes.has(coupleDocId(code))) return false;
  emitStatus('sending');
  try {
    await request(code, { method: 'POST', body: state });
    emitStatus('online');
    return true;
  } catch (_error) {
    emitStatus('offline');
    return false;
  }
}

async function pull(code) {
  let remote;
  try {
    remote = await request(code);
  } catch (error) {
    // falha ao decifrar / doc aposentado: nunca sobrescreve/apaga o local, só sinaliza
    if (error instanceof MovedError) movedCodes.add(coupleDocId(code));
    emitStatus(error instanceof MovedError ? 'moved' : error instanceof CryptoError ? 'error' : 'offline');
    return readLocal(code);
  }
  emitStatus('online');
  // merge com o local lido AGORA (não antes da rede), dentro da fila
  const merged = await updateLocal(code, (local) => mergeStates(local, remote));
  if (!sameEvents(merged, remote)) await post(code, merged);
  return merged;
}

/** Grava local, avisa a tela e sobe já mesclado com a nuvem (não pisa no que o outro salvou). */
async function push(code, mutate) {
  const state = await updateLocal(code, (current) => {
    const next = asObject(mutate(current), emptyState());
    next.events = asArray(next.events);
    next.deletedIds = asArray(next.deletedIds);
    return next;
  });
  emitLocal(code, state);
  return pull(code);
}

export async function ensureCouple(code) {
  if (!coupleDocId(code)) return;
  await pull(code);
}

export async function resyncCouple(code) {
  if (!coupleDocId(code)) throw new Error('Sem código do casal.');
  return pull(code);
}

const JSON_HEADERS = { Accept: 'application/json', 'Content-Type': 'application/json' };

/** Sobe 1 pedaço (≤ ~40KB crus) de foto como doc próprio e cifrado, fora do doc do casal. Lança se falhar. */
export async function putPhotoChunk(code, photoId, index, bytes) {
  if (!coupleDocId(code)) throw new Error('Sem código do casal.');
  const body = JSON.stringify(encryptBytes(await deriveKey(coupleKeyId(code)), bytes));
  await fetchJson(`${BASE}/${photoDocId(code, photoId, index)}`, {
    method: 'POST',
    headers: JSON_HEADERS,
    body,
    timeoutMs: 20000,
    empty: '',
    asText: true,
  });
}

/** Baixa e decifra 1 pedaço. null = ainda não existe na nuvem; lança se não decifrar. */
export async function getPhotoChunk(code, photoId, index) {
  if (!coupleDocId(code)) return null;
  const text = await fetchJson(`${BASE}/${photoDocId(code, photoId, index)}`, {
    headers: JSON_HEADERS,
    timeoutMs: 20000,
    empty: '',
    asText: true,
  });
  const env = text ? parseJson(text, null) : null;
  if (!env || typeof env.enc !== 'string') return null;
  return decryptBytes(await deriveKey(coupleKeyId(code)), env);
}

export async function copyCouple(fromCode, toCode) {
  if (!coupleDocId(fromCode) || !coupleDocId(toCode)) {
    throw new Error('Código inválido.');
  }
  const state = await pull(fromCode);
  // bag (datas, listas, desejos) e tokens também são do casal: não podem sumir ao trocar o código
  const next = {
    ...emptyState(),
    events: asArray(state.events),
    deletedIds: asArray(state.deletedIds),
    pushTokens: asObject(state.pushTokens),
    bag: mergeBag(state.bag, emptyBag()),
    updatedAt: Date.now(),
  };
  await updateLocal(toCode, () => next);
  // sem subir o doc novo, aposentar o velho deixaria o outro celular sem lugar pra ir
  if (!(await post(toCode, next))) throw new Error('Sem internet para trocar o código.');
  // as fotos moram em docs derivados do código: sem copiar, o outro celular perderia todas após a troca
  for (const ph of asArray(next.bag.photos)) {
    for (let i = 0; i < (ph.n || 1); i += 1) {
      try {
        const chunk = await getPhotoChunk(fromCode, ph.id, i);
        if (chunk) await putPhotoChunk(toCode, ph.id, i, chunk);
      } catch (_error) {
        // melhor esforço: o celular que tem a foto no cache ainda a reenvia
      }
    }
  }
  return next;
}

/**
 * Troca o segredo do casal: copia tudo para um doc novo (chave nova) e aposenta o antigo.
 * O outro celular vê "código mudou" e entra com o link novo; o que ele tinha local vem junto (carryCouple).
 */
export async function rotateCouple(oldCode, { lateCheckMs = 6000 } = {}) {
  if (!coupleDocId(oldCode)) throw new Error('Sem código do casal.');
  const nextCode = createCoupleCode();
  const state = await copyCouple(oldCode, nextCode);
  const retire = async () => {
    try {
      await request(oldCode, { method: 'POST', raw: { ...MOVED_MARKER, at: Date.now() } });
      movedCodes.add(coupleDocId(oldCode));
      return true;
    } catch (_error) {
      return false;
    }
  };
  const retired = await retire();
  // o outro pode ter regravado o doc velho bem no meio (pull em voo): junta o que veio e aposenta de novo
  setTimeout(async () => {
    try {
      const late = await request(oldCode);
      await updateLocal(nextCode, (local) => mergeStates(local, late));
      await pull(nextCode);
      await retire();
    } catch (_error) {
      // MovedError = já aposentado, nada a fazer
    }
  }, lateCheckMs);
  return { code: nextCode, state, retired };
}

/** Leva o estado local de um código (aposentado) para o novo — nada criado offline se perde. */
export async function carryCouple(fromCode, toCode) {
  if (!coupleDocId(fromCode) || !coupleDocId(toCode)) throw new Error('Código inválido.');
  const old = await readLocal(fromCode);
  await updateLocal(toCode, (local) => mergeStates(local, old));
  return pull(toCode);
}

export function isMoved(code) {
  return movedCodes.has(coupleDocId(code));
}

export function subscribeEvents(code, onChange) {
  const id = coupleDocId(code);
  const list = localListeners.get(id) || [];
  list.push(onChange);
  localListeners.set(id, list);

  let cancelled = false;
  let lastSig = '';

  const emitIfChanged = (state) => {
    const list = asArray(state && state.events);
    const presence = (state && state.presence) || {};
    const ping = (state && state.ping) || null;
    const sig = [
      list
        .map((item) =>
          item
            ? [
                item.id,
                item.updatedAt || 0,
                item.date,
                item.time,
                item.title,
                item.notifyOnDay,
                item.notifyDayBefore,
                item.notifyTwoDaysBefore,
                item.notifyAtTime,
                item.notifyHour,
                item.repeat,
                item.forWho,
              ].join(':')
            : ''
        )
        .sort()
        .join('|'),
      presence.elias && presence.elias.lastSeenAt,
      presence.erica && presence.erica.lastSeenAt,
      ping && ping.id,
      JSON.stringify((state && state.bag) || {}),
    ].join('::');
    if (sig === lastSig) return;
    lastSig = sig;
    runSafe(() => onChange(list, state || emptyState()));
  };

  readLocal(code)
    .then((state) => {
      if (!cancelled) emitIfChanged(state);
    })
    .catch(() => {
      if (!cancelled) emitIfChanged(emptyState());
    });

  let inFlight = false;
  const tick = async () => {
    // offline cada pull espera o timeout (10s): sem trava os ticks de 4s se empilhavam
    if (inFlight || cancelled) return;
    inFlight = true;
    try {
      const state = await pull(code);
      if (!cancelled) emitIfChanged(state);
    } catch (_error) {
      emitStatus('offline');
    } finally {
      inFlight = false;
    }
  };

  tick();
  const timer = setInterval(tick, 4000);

  return () => {
    cancelled = true;
    if (timer) clearInterval(timer);
    const next = (localListeners.get(id) || []).filter((cb) => cb !== onChange);
    localListeners.set(id, next);
  };
}

export async function saveEvent(code, event) {
  if (!coupleDocId(code)) throw new Error('Sem código do casal.');
  const payload = { ...asObject(event), updatedAt: (event && event.updatedAt) || Date.now() };
  delete payload.occurrenceKey;
  if (!payload.id) payload.id = uid();
  if (!payload.title) payload.title = 'Plano';
  await push(code, (current) => ({
    ...current,
    events: current.events.some((item) => item.id === payload.id)
      ? current.events.map((item) =>
          item.id === payload.id ? stampEvent(item, { ...item, ...payload }, payload.updatedAt) : item
        )
      : [...current.events, stampEvent(null, payload, payload.updatedAt)],
    updatedAt: Date.now(),
  }));
  return payload.id;
}

export async function removeEvent(code, eventId) {
  if (!coupleDocId(code) || !eventId) return;
  await push(code, (current) => ({
    ...current,
    events: current.events.filter((item) => item.id !== eventId),
    deletedIds: [...new Set([...current.deletedIds, eventId])],
    updatedAt: Date.now(),
  }));
}

const ONLINE_MS = 75_000;

export async function touchPresence(code, whoId) {
  if (!coupleDocId(code) || (whoId !== 'elias' && whoId !== 'erica')) return null;
  const now = Date.now();
  const stamp = { lastSeenAt: now, onlineUntil: now + ONLINE_MS };
  const merged = await push(code, (current) => ({
    ...current,
    presence: { ...(current.presence || {}), [whoId]: stamp },
    updatedAt: now,
  }));
  emitLocal(code, merged);
  return merged;
}

export async function saveBag(code, nextBag) {
  if (!coupleDocId(code)) throw new Error('Sem código do casal.');
  return push(code, (current) => ({
    ...current,
    bag: mergeBag(current.bag || emptyBag(), nextBag || emptyBag()),
    updatedAt: Date.now(),
  }));
}

export async function patchBag(code, mutator) {
  if (!coupleDocId(code)) throw new Error('Sem código do casal.');
  // mutator roda dentro da fila: lê o bag mais novo, não um snapshot de antes
  return push(code, (current) => {
    const base = { ...emptyBag(), ...(current.bag || {}) };
    const bag = typeof mutator === 'function' ? mutator(base) : { ...base, ...mutator };
    return { ...current, bag: mergeBag(base, markRemovedListItems(base, bag) || emptyBag()), updatedAt: Date.now() };
  });
}

export async function savePushToken(code, whoId, token) {
  if (!coupleDocId(code) || (whoId !== 'elias' && whoId !== 'erica') || !token) return null;
  const current = await readLocal(code);
  const prev = current.pushTokens && current.pushTokens[whoId];
  if (prev && prev.token === token) return current;
  const entry = { token, updatedAt: Date.now() };
  return push(code, (latest) => ({
    ...latest,
    pushTokens: { ...(latest.pushTokens || {}), [whoId]: entry },
    updatedAt: Date.now(),
  }));
}

export async function sendPing(code, fromWho) {
  if (!coupleDocId(code) || (fromWho !== 'elias' && fromWho !== 'erica')) {
    throw new Error('Sem espaço do casal.');
  }
  const ping = {
    id: uid(),
    from: fromWho,
    at: Date.now(),
    text: 'Te mandei um toque no Nós Dois',
  };
  // estado já mesclado com a nuvem: o token do outro pode só existir lá
  const state = await push(code, (current) => ({ ...current, ping, updatedAt: Date.now() }));
  const other = fromWho === 'elias' ? 'erica' : 'elias';
  const otherToken = state.pushTokens && state.pushTokens[other] && state.pushTokens[other].token;
  return { ping, otherToken: otherToken || null };
}
