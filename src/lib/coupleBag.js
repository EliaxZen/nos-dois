import { addDays, isValidISODate } from './dates.js';
import { uid } from './ids.js';
import { mergeDatePolls } from './datePolls.js';
import { mergeQuiz } from './quiz.js';
import { asArray, asObject } from './safe.js';

/** Estado extra do casal (listas, datas sagradas, etc.) — merge item a item. */
export function emptyBag() {
  return {
    milestones: [],
    lists: [],
    wishlist: [],
    capsules: [],
    photos: [],
    avatars: { elias: null, erica: null },
    ideaVotes: {},
    dateNight: { perWeek: 1, updatedAt: 0 },
    dailyQ: null,
    dailyLog: {},
    qDeck: { id: 'leves', updatedAt: 0 },
    quiz: {},
    datePolls: [],
    eventReads: {},
    seasonTheme: 'auto',
    deletedIds: [],
  };
}

function mergeById(left, right) {
  const map = new Map();
  [...asArray(left), ...asArray(right)].forEach((item) => {
    if (!item || !item.id) return;
    const prev = map.get(item.id);
    if (!prev || (item.updatedAt || 0) >= (prev.updatedAt || 0)) {
      map.set(item.id, item);
    }
  });
  return [...map.values()];
}

/** Listas: o objeto lista é LWW, mas os itens se juntam por id (add simultâneo nos dois não perde nenhum). */
function mergeLists(left, right) {
  const versions = new Map();
  [...asArray(left), ...asArray(right)].forEach((list) => {
    if (list && list.id) versions.set(list.id, [...(versions.get(list.id) || []), list]);
  });
  return mergeById(left, right).map((list) => {
    const all = versions.get(list.id) || [list];
    const gone = new Set(all.flatMap((v) => asArray(v.deletedItemIds)));
    const items = all.reduce((acc, v) => mergeById(acc, v.items), []);
    items.forEach((item) => {
      if (item.deleted) gone.add(item.id);
    });
    return { ...list, items: items.filter((item) => !gone.has(item.id)), deletedItemIds: [...gone].slice(-200) };
  });
}

/**
 * Item tirado da lista com filter (ex.: "limpar feitos") vira lápide;
 * sem isso o merge por id trazia o item de volta da versão anterior.
 */
export function markRemovedListItems(prevBag, nextBag) {
  const before = new Map(
    asArray(prevBag && prevBag.lists)
      .filter((l) => l && l.id)
      .map((l) => [l.id, l])
  );
  if (!nextBag || !Array.isArray(nextBag.lists)) return nextBag;
  return {
    ...nextBag,
    lists: nextBag.lists.map((list) => {
      const old = list && before.get(list.id);
      if (!old) return list;
      const kept = new Set(asArray(list.items).map((item) => item && item.id));
      const removed = asArray(old.items)
        .map((item) => item && item.id)
        .filter((id) => id && !kept.has(id));
      if (!removed.length) return list;
      return { ...list, deletedItemIds: [...new Set([...asArray(list.deletedItemIds), ...removed])] };
    }),
  };
}

function mergeReads(left, right) {
  const out = { ...(left || {}) };
  Object.keys(right || {}).forEach((eventId) => {
    const a = (left && left[eventId]) || {};
    const b = (right && right[eventId]) || {};
    out[eventId] = {
      elias: Math.max(a.elias || 0, b.elias || 0) || undefined,
      erica: Math.max(a.erica || 0, b.erica || 0) || undefined,
    };
  });
  return out;
}

function mergeVotes(left, right) {
  const keys = new Set([...Object.keys(left || {}), ...Object.keys(right || {})]);
  const out = {};
  keys.forEach((key) => {
    const a = (left && left[key]) || {};
    const b = (right && right[key]) || {};
    out[key] = {
      elias: b.eliasUpdatedAt >= (a.eliasUpdatedAt || 0) ? b.elias : a.elias,
      eliasUpdatedAt: Math.max(a.eliasUpdatedAt || 0, b.eliasUpdatedAt || 0),
      erica: b.ericaUpdatedAt >= (a.ericaUpdatedAt || 0) ? b.erica : a.erica,
      ericaUpdatedAt: Math.max(a.ericaUpdatedAt || 0, b.ericaUpdatedAt || 0),
    };
  });
  return out;
}

/** Objeto inteiro com updatedAt: o mais novo vence (empate = direita, igual ao resto do bag). */
function lww(a, b, fallback) {
  const l = asObject(a, null);
  const r = asObject(b, null);
  if (!l) return r || fallback;
  if (!r) return l;
  return (r.updatedAt || 0) >= (l.updatedAt || 0) ? r : l;
}

/** Foto de perfil por pessoa: { photoId, updatedAt }; remover = photoId null (lápide, nunca ressuscita). Mais nova vence, por pessoa. */
export function mergeAvatars(left, right) {
  const clean = (v) =>
    v && typeof v === 'object' && !Array.isArray(v) && typeof v.updatedAt === 'number'
      ? { photoId: typeof v.photoId === 'string' && v.photoId ? v.photoId : null, updatedAt: v.updatedAt }
      : null;
  const l = asObject(left, {});
  const r = asObject(right, {});
  const out = {};
  ['elias', 'erica'].forEach((who) => {
    const a = clean(l[who]);
    const b = clean(r[who]);
    out[who] = a && b ? (b.updatedAt >= a.updatedAt ? b : a) : a || b;
  });
  return out;
}

export function mergeBag(leftRaw, rightRaw) {
  const left = { ...emptyBag(), ...asObject(leftRaw, emptyBag()) };
  const right = { ...emptyBag(), ...asObject(rightRaw, emptyBag()) };
  const leftNight = asObject(left.dateNight, emptyBag().dateNight);
  const rightNight = asObject(right.dateNight, emptyBag().dateNight);
  const leftQ = left.dailyQ;
  const rightQ = right.dailyQ;
  let dailyQ = leftQ || rightQ || null;
  if (leftQ && rightQ) {
    dailyQ = (rightQ.updatedAt || 0) >= (leftQ.updatedAt || 0) ? rightQ : leftQ;
    if (leftQ.date === rightQ.date) {
      dailyQ = {
        ...dailyQ,
        answers: {
          elias: mergeAnswer(leftQ.answers && leftQ.answers.elias, rightQ.answers && rightQ.answers.elias),
          erica: mergeAnswer(leftQ.answers && leftQ.answers.erica, rightQ.answers && rightQ.answers.erica),
        },
      };
    }
  }
  // apagado vira lápide: sem ela a cópia velha do outro celular ressuscitava o item no próximo merge
  const tombstones = new Set([...asArray(left.deletedIds), ...asArray(right.deletedIds)]);
  const lists = {};
  ['milestones', 'lists', 'wishlist', 'capsules', 'photos'].forEach((key) => {
    lists[key] = key === 'lists' ? mergeLists(left[key], right[key]) : mergeById(left[key], right[key]);
    lists[key].forEach((m) => {
      if (m.deleted) tombstones.add(m.id);
    });
  });
  const polls = mergeDatePolls(left.datePolls, right.datePolls);
  polls.forEach((p) => {
    if (p.deleted) tombstones.add(p.id);
  });
  const alive = (key) => lists[key].filter((m) => !tombstones.has(m.id));
  return {
    milestones: alive('milestones'),
    lists: alive('lists'),
    wishlist: alive('wishlist'),
    capsules: alive('capsules'),
    photos: alive('photos').slice(-150),
    avatars: mergeAvatars(left.avatars, right.avatars),
    deletedIds: [...tombstones].slice(-200),
    ideaVotes: mergeVotes(left.ideaVotes, right.ideaVotes),
    dateNight: (rightNight.updatedAt || 0) >= (leftNight.updatedAt || 0) ? rightNight : leftNight,
    dailyQ,
    dailyLog: mergeDailyLog(left.dailyLog, right.dailyLog),
    qDeck: lww(left.qDeck, right.qDeck, emptyBag().qDeck),
    quiz: mergeQuiz(left.quiz, right.quiz),
    datePolls: polls.filter((p) => !tombstones.has(p.id)).slice(-30),
    eventReads: mergeReads(left.eventReads, right.eventReads),
    seasonTheme:
      (right.seasonUpdatedAt || 0) >= (left.seasonUpdatedAt || 0)
        ? right.seasonTheme || 'auto'
        : left.seasonTheme || 'auto',
    seasonUpdatedAt: Math.max(left.seasonUpdatedAt || 0, right.seasonUpdatedAt || 0),
  };
}

/** Histórico das respostas: { 'AAAA-MM-DD': { elias: {text, at}, erica: {text, at} } } — por data e por pessoa, a mais nova vence. */
export function mergeDailyLog(left, right) {
  const out = {};
  const l = asObject(left, {});
  const r = asObject(right, {});
  [...new Set([...Object.keys(l), ...Object.keys(r)])]
    .sort()
    .slice(-400)
    .forEach((date) => {
      const a = asObject(l[date], {});
      const b = asObject(r[date], {});
      const day = {};
      ['elias', 'erica'].forEach((id) => {
        const answer = mergeAnswer(a[id], b[id]);
        if (answer) day[id] = answer;
      });
      out[date] = day;
    });
  return out;
}

/** Dias seguidos em que os dois responderam. Hoje ainda em aberto não quebra a sequência. */
export function dailyStreak(log, todayIso) {
  const both = (iso) => {
    const day = asObject(asObject(log, {})[iso], {});
    return !!(day.elias && day.elias.text && day.erica && day.erica.text);
  };
  let day = both(todayIso) ? todayIso : addDays(todayIso, -1);
  let count = 0;
  while (both(day)) {
    count += 1;
    day = addDays(day, -1);
  }
  return count;
}

function mergeAnswer(a, b) {
  if (!a) return b || null;
  if (!b) return a;
  return (b.at || 0) >= (a.at || 0) ? b : a;
}

const PHOTO_CHUNK = 40000;

/** Fatia os bytes: 40KB crus viram ~53KB em base64, dentro do limite de 64KB por doc do mantledb. */
export function splitChunks(bytes, size = PHOTO_CHUNK) {
  const out = [];
  for (let i = 0; i < bytes.length; i += size) out.push(bytes.slice(i, i + size));
  return out.length ? out : [bytes];
}

/** Só a referência vai no bag (os bytes ficam em docs próprios). n = nº de pedaços. */
export function newPhotoRef({ id, eventId, by, n = 1 }) {
  const now = Date.now();
  return { id, eventId, by, at: now, n, updatedAt: now };
}

export function newMilestone({ title, date, kind = 'love' }) {
  const now = Date.now();
  return { id: uid(), title: title || 'Data especial', date, kind, createdAt: now, updatedAt: now };
}

export function newList({ title }) {
  const now = Date.now();
  return { id: uid(), title: title || 'Lista', items: [], createdAt: now, updatedAt: now };
}

export function newWish({ title, url = '', secret = false, forWho = 'ambos' }) {
  const now = Date.now();
  return {
    id: uid(),
    title: title || 'Desejo',
    url,
    secret: !!secret,
    forWho,
    done: false,
    createdAt: now,
    updatedAt: now,
  };
}

export function newCapsule({ from, unlockDate, text }) {
  const now = Date.now();
  return {
    id: uid(),
    from,
    unlockDate,
    text: text || '',
    openedAt: null,
    createdAt: now,
    updatedAt: now,
  };
}

/** Próximo milestone futuro (ou o mais recente se todos passaram). */
export function nextMilestone(milestones, todayIso) {
  const list = asArray(milestones).filter((m) => m && isValidISODate(m.date) && !m.deleted);
  if (!list.length) return null;
  const upcoming = list
    .filter((m) => String(m.date) >= String(todayIso))
    .sort((a, b) => String(a.date).localeCompare(String(b.date)));
  if (upcoming.length) return upcoming[0];
  return list.sort((a, b) => String(b.date).localeCompare(String(a.date)))[0];
}

export function daysUntil(iso, todayIso) {
  if (!iso || !todayIso) return null;
  const a = new Date(`${iso}T12:00:00`);
  const b = new Date(`${todayIso}T12:00:00`);
  if (Number.isNaN(a.getTime()) || Number.isNaN(b.getTime())) return null;
  return Math.round((a.getTime() - b.getTime()) / 86400000);
}
