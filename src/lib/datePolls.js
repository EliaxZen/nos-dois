import { isValidISODate } from './dates.js';
import { uid } from './ids.js';
import { asArray, asObject } from './safe.js';

/** AG-01: "quando fica bom?" — um propõe 2-3 horários, os dois votam, fecha e vira plano. */
export function newDatePoll({ title, options, by }) {
  const now = Date.now();
  return {
    id: uid(),
    title: title || 'Plano',
    by,
    options: asArray(options)
      .filter((o) => o && isValidISODate(o.date))
      .slice(0, 3)
      .map((o) => ({ id: uid(), date: o.date, time: o.time || '' })),
    votes: {},
    closed: null,
    createdAt: now,
    updatedAt: now,
  };
}

/** Id do plano criado ao fechar: fechar nos dois celulares ao mesmo tempo dá UM plano só. */
export function pollEventId(poll) {
  return `poll-${poll.id}`;
}

function newest(a, b, key = 'at') {
  if (!a) return b || null;
  if (!b) return a;
  return (b[key] || 0) >= (a[key] || 0) ? b : a;
}

/**
 * Título/opções: LWW pelo updatedAt. Votos: por pessoa (o voto de um nunca apaga o do outro).
 * Fechamento: o mais recente vence (mesmo plano `poll-<id>`); uma vez fechada não reabre.
 */
export function mergeDatePolls(left, right) {
  const versions = new Map();
  [...asArray(left), ...asArray(right)].forEach((p) => {
    if (p && p.id) versions.set(p.id, [...(versions.get(p.id) || []), p]);
  });
  return (
    [...versions.values()]
      .map((all) => {
        const base = all.reduce((acc, p) => ((p.updatedAt || 0) >= (acc.updatedAt || 0) ? p : acc));
        const votes = {};
        ['elias', 'erica'].forEach((who) => {
          const v = all.reduce((acc, p) => newest(acc, asObject(p.votes, {})[who] || null), null);
          if (v) votes[who] = v;
        });
        const closed = all.reduce((acc, p) => newest(acc, p.closed || null), null);
        return {
          ...base,
          votes,
          closed,
          deleted: all.some((p) => p.deleted) || undefined,
          updatedAt: Math.max(...all.map((p) => p.updatedAt || 0)),
        };
      })
      // ordem estável nos dois celulares (senão cada pull achava diferença e regravava)
      .sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0) || String(a.id).localeCompare(String(b.id)))
  );
}

/** Opções que os dois toparam. */
export function pollMatches(poll) {
  const v = asObject(poll && poll.votes, {});
  const e = asObject(v.elias && v.elias.picks, {});
  const r = asObject(v.erica && v.erica.picks, {});
  return asArray(poll && poll.options).filter((o) => e[o.id] && r[o.id]);
}
