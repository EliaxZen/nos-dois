import { addDays, daysBetween, expandOccurrences, todayISO } from './dates.js';
import { asArray } from './safe.js';

/** Dias nos próximos `horizon` em que os dois parecem livres (sem plano “ambos”). */
export function freeTogetherDays(events, fromIso, horizon = 7) {
  const start = fromIso || todayISO();
  const busy = new Set();
  // horizonte conta a partir de hoje em expandOccurrences
  const reach = Math.max(0, daysBetween(todayISO(), start)) + horizon;
  asArray(events).forEach((event) => {
    if (!event || !event.date) return;
    if (event.privateDraft) return;
    if (event.forWho && event.forWho !== 'ambos') return;
    // plano semanal/fim de semana também ocupa os dias seguintes, não só a data inicial
    expandOccurrences(event, reach).forEach((iso) => busy.add(String(iso)));
  });
  const out = [];
  for (let i = 0; i < horizon; i += 1) {
    const iso = addDays(start, i);
    if (!busy.has(iso)) out.push(iso);
  }
  return out;
}
