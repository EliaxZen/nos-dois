import AsyncStorage from '@react-native-async-storage/async-storage';
import { coupleDocId, uid } from './ids';
import { asArray, asObject, fetchJson, parseJson, runSafe } from './safe';

const NAMESPACE = 'nosdois-eliaserica-agenda';
const BASE = `https://mantledb.sh/v2/${NAMESPACE}`;
const localListeners = new Map();
const statusListeners = new Set();
let lastStatus = 'online';

function storageKey(code) {
  return `nosdois:state:${coupleDocId(code)}`;
}

function emptyState() {
  return { events: [], deletedIds: [], updatedAt: 0 };
}

function emitLocal(code, events) {
  const listeners = localListeners.get(coupleDocId(code)) || [];
  listeners.forEach((cb) => runSafe(() => cb(asArray(events))));
}

function emitStatus(status) {
  lastStatus = status;
  statusListeners.forEach((cb) => runSafe(() => cb(status)));
}

export function cloudReady() {
  return lastStatus === 'online';
}

export function subscribeCloudStatus(onChange) {
  statusListeners.add(onChange);
  runSafe(() => onChange(lastStatus));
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

export function mergeStates(local, remote) {
  const left = asObject(local, emptyState());
  const right = asObject(remote, emptyState());
  const deleted = new Set([...asArray(left.deletedIds), ...asArray(right.deletedIds)]);
  const map = new Map();
  [...asArray(left.events), ...asArray(right.events)].forEach((event) => {
    if (!event || !event.id || deleted.has(event.id)) return;
    const prev = map.get(event.id);
    if (!prev || (event.updatedAt || 0) >= (prev.updatedAt || 0)) {
      map.set(event.id, event);
    }
  });
  return {
    events: [...map.values()].sort((a, b) => String(a.date || '').localeCompare(String(b.date || ''))),
    deletedIds: [...deleted].slice(-80),
    updatedAt: Math.max(left.updatedAt || 0, right.updatedAt || 0, Date.now()),
  };
}

function sameEvents(a, b) {
  try {
    return JSON.stringify(asArray(a && a.events)) === JSON.stringify(asArray(b && b.events))
      && JSON.stringify(asArray(a && a.deletedIds)) === JSON.stringify(asArray(b && b.deletedIds));
  } catch (error) {
    return false;
  }
}

async function request(code, options = {}) {
  const id = coupleDocId(code);
  if (!id) return emptyState();
  return fetchJson(`${BASE}/${id}`, {
    method: options.method || 'GET',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
    timeoutMs: 10000,
    empty: emptyState(),
  });
}

async function pull(code) {
  const local = await readLocal(code);
  try {
    const remote = await request(code);
    emitStatus('online');
    if (!remote) {
      if (asArray(local.events).length) {
        try {
          await request(code, { method: 'POST', body: local });
        } catch (error) {
          emitStatus('offline');
        }
      }
      return local;
    }
    const merged = mergeStates(local, remote);
    await writeLocal(code, merged);
    if (!sameEvents(merged, remote)) {
      try {
        await request(code, { method: 'POST', body: merged });
      } catch (error) {
        emitStatus('offline');
      }
    }
    return merged;
  } catch (error) {
    emitStatus('offline');
    return local;
  }
}

async function push(code, next) {
  const state = asObject(next, emptyState());
  state.events = asArray(state.events);
  state.deletedIds = asArray(state.deletedIds);
  await writeLocal(code, state);
  emitLocal(code, state.events);
  try {
    await request(code, { method: 'POST', body: state });
    emitStatus('online');
  } catch (error) {
    emitStatus('offline');
  }
}

export async function ensureCouple(code) {
  try {
    const remote = await request(code);
    emitStatus('online');
    if (!remote) {
      const local = await readLocal(code);
      await request(code, { method: 'POST', body: local });
    }
  } catch (error) {
    emitStatus('offline');
  }
}

export async function resyncCouple(code) {
  if (!coupleDocId(code)) throw new Error('Sem código do casal.');
  return pull(code);
}

export async function copyCouple(fromCode, toCode) {
  if (!coupleDocId(fromCode) || !coupleDocId(toCode)) {
    throw new Error('Código inválido.');
  }
  const state = await pull(fromCode);
  const next = {
    events: asArray(state.events),
    deletedIds: asArray(state.deletedIds),
    updatedAt: Date.now(),
  };
  await writeLocal(toCode, next);
  try {
    await request(toCode, { method: 'POST', body: next });
    emitStatus('online');
  } catch (error) {
    emitStatus('offline');
  }
  return next;
}

export function subscribeEvents(code, onChange) {
  const id = coupleDocId(code);
  const list = localListeners.get(id) || [];
  list.push(onChange);
  localListeners.set(id, list);

  let cancelled = false;
  let lastSig = '';

  const emitIfChanged = (events) => {
    const list = asArray(events);
    const sig = list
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
      .join('|');
    if (sig === lastSig) return;
    lastSig = sig;
    runSafe(() => onChange(list));
  };

  readLocal(code)
    .then((state) => {
      if (!cancelled) emitIfChanged(state.events);
    })
    .catch(() => {
      if (!cancelled) emitIfChanged([]);
    });

  const tick = async () => {
    try {
      const state = await pull(code);
      if (!cancelled) emitIfChanged(state.events);
    } catch (error) {
      emitStatus('offline');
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
  const current = await readLocal(code);
  const payload = { ...asObject(event), updatedAt: (event && event.updatedAt) || Date.now() };
  delete payload.occurrenceKey;
  if (!payload.id) payload.id = uid();
  if (!payload.title) payload.title = 'Plano';
  const events = current.events.some((item) => item.id === payload.id)
    ? current.events.map((item) => (item.id === payload.id ? { ...item, ...payload } : item))
    : [...current.events, payload];
  await push(code, {
    events,
    deletedIds: current.deletedIds,
    updatedAt: Date.now(),
  });
  return payload.id;
}

export async function removeEvent(code, eventId) {
  if (!coupleDocId(code) || !eventId) return;
  const current = await readLocal(code);
  await push(code, {
    events: current.events.filter((item) => item.id !== eventId),
    deletedIds: [...new Set([...current.deletedIds, eventId])],
    updatedAt: Date.now(),
  });
}
