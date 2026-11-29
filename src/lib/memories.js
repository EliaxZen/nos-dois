import { isValidISODate } from './dates.js';
import { asArray } from './safe.js';

/** ME-02: o que aconteceu neste mesmo dia em anos anteriores (planos únicos + datas especiais). */
export function onThisDay(events, milestones, todayIso) {
  const year = Number(String(todayIso).slice(0, 4));
  const md = String(todayIso).slice(5);
  const out = [];
  const add = (item, kind) => {
    if (!item || item.deleted || item.privateDraft || !isValidISODate(item.date)) return;
    const y = Number(item.date.slice(0, 4));
    if (item.date.slice(5) !== md || y >= year) return;
    out.push({ id: item.id, title: item.title || 'Plano', date: item.date, yearsAgo: year - y, kind });
  };
  asArray(events)
    .filter((e) => e && (!e.repeat || e.repeat === 'once'))
    .forEach((e) => add(e, 'event'));
  asArray(milestones).forEach((m) => add(m, 'milestone'));
  return out.sort((a, b) => a.yearsAgo - b.yearsAgo || String(a.title).localeCompare(String(b.title)));
}

export function yearsAgoLabel(n) {
  return n === 1 ? 'Há 1 ano' : `Há ${n} anos`;
}
