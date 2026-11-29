import { normalizeRepeat } from './options';

const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];

export function toISODate(date) {
  const value = date instanceof Date && !Number.isNaN(date.getTime()) ? date : new Date();
  const y = value.getFullYear();
  const m = String(value.getMonth() + 1).padStart(2, '0');
  const d = String(value.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Aceita só calendário real AAAA-MM-DD (rejeita 2026-99-99 e overflow). */
export function isValidISODate(iso) {
  const raw = String(iso || '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) return false;
  const [y, m, d] = raw.split('-').map(Number);
  if (m < 1 || m > 12 || d < 1 || d > 31) return false;
  const date = new Date(y, m - 1, d);
  return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d;
}

export function parseISODate(iso) {
  if (!isValidISODate(iso)) return new Date();
  const [y, m, d] = String(iso).trim().split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(iso, n) {
  const date = parseISODate(iso);
  date.setDate(date.getDate() + n);
  return toISODate(date);
}

export function todayISO() {
  return toISODate(new Date());
}

export function atLocal(isoDate, hhmm) {
  const date = parseISODate(isoDate);
  const bits = String(hhmm || '10:00')
    .split(':')
    .map(Number);
  const hh = Number.isFinite(bits[0]) ? bits[0] : 10;
  const mm = Number.isFinite(bits[1]) ? bits[1] : 0;
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), hh, mm, 0, 0);
}

export function formatLong(iso) {
  const date = parseISODate(iso);
  const today = todayISO();
  const tomorrow = addDays(today, 1);
  const label = `${date.getDate()} de ${MESES[date.getMonth()]}`;
  if (iso === today) return `Hoje · ${DIAS[date.getDay()]}`;
  if (iso === tomorrow) return `Amanhã · ${DIAS[date.getDay()]}`;
  return `${capitalize(DIAS[date.getDay()])}, ${label}`;
}

export function formatShort(iso) {
  const date = parseISODate(iso);
  return `${capitalize(DIAS[date.getDay()])} ${date.getDate()}/${date.getMonth() + 1}`;
}

export function nextWeekday(targetDow) {
  const date = new Date();
  const delta = (targetDow - date.getDay() + 7) % 7;
  date.setDate(date.getDate() + delta);
  return toISODate(date);
}

export function addMonths(iso, n) {
  const date = parseISODate(iso);
  const day = date.getDate();
  date.setMonth(date.getMonth() + n);
  if (date.getDate() !== day) date.setDate(0);
  return toISODate(date);
}

export function weekendPair(fromIso) {
  const date = parseISODate(fromIso);
  const day = date.getDay();
  const saturday = new Date(date);
  if (day === 0) saturday.setDate(date.getDate() - 1);
  else if (day !== 6) saturday.setDate(date.getDate() + (6 - day));
  const sunday = new Date(saturday);
  sunday.setDate(saturday.getDate() + 1);
  return [toISODate(saturday), toISODate(sunday)];
}

export function getWeekendISOs(from = new Date(), includeFriday = false) {
  const base = from instanceof Date && !Number.isNaN(from.getTime()) ? from : new Date();
  const [saturday] = weekendPair(toISODate(base));
  const friday = addDays(saturday, -1);
  const sunday = addDays(saturday, 1);
  return includeFriday ? [friday, saturday, sunday] : [saturday, sunday];
}

/** Dias corridos de `fromIso` até `toIso` (negativo se antes); imune a horário de verão. */
export function daysBetween(fromIso, toIso) {
  const a = parseISODate(fromIso);
  const b = parseISODate(toIso);
  const utcA = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
  const utcB = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate());
  return Math.round((utcB - utcA) / 86400000);
}

function stepDates(start, step, today, end) {
  const dates = [];
  // pula direto pra perto de hoje: série antiga não pode ficar presa no passado
  const behind = daysBetween(start, today);
  let n = behind > 0 ? Math.ceil(behind / step) : 0;
  let current = addDays(start, n * step);
  while (current <= end && dates.length < 40) {
    dates.push(current);
    n += 1;
    current = addDays(start, n * step);
  }
  return dates;
}

function monthlyDates(start, today, end) {
  const dates = [];
  const s = parseISODate(start);
  const t = parseISODate(today);
  // sempre conta a partir do início: dia 31 não vira 28 pra sempre depois de fevereiro
  let n = Math.max(0, (t.getFullYear() - s.getFullYear()) * 12 + t.getMonth() - s.getMonth() - 1);
  let current = addMonths(start, n);
  while (current <= end && dates.length < 40) {
    if (current >= today) dates.push(current);
    n += 1;
    current = addMonths(start, n);
  }
  return dates;
}

function weekendSeries(startIso, today, end, everyDays) {
  const dates = [];
  const [firstSat, firstSun] = weekendPair(startIso);
  const behind = daysBetween(firstSun, today);
  let n = behind > 0 ? Math.ceil(behind / everyDays) : 0;
  let sat = addDays(firstSat, n * everyDays);
  let sun = addDays(firstSun, n * everyDays);
  while (sat <= end && dates.length < 40) {
    // início num domingo: o sábado anterior não é desse plano
    if (sat >= today && sat >= startIso) dates.push(sat);
    if (sun >= today && sun <= end) dates.push(sun);
    n += 1;
    sat = addDays(firstSat, n * everyDays);
    sun = addDays(firstSun, n * everyDays);
  }
  return dates;
}

export function expandOccurrences(event, horizonDays = 70) {
  if (!event || !event.date) return [];
  const rule = normalizeRepeat(event);
  if (rule === 'once') return [event.date];
  // data quebrada numa série viraria "todo dia a partir de hoje"
  if (!isValidISODate(event.date)) return [];
  const today = todayISO();
  const end = addDays(today, horizonDays);
  if (rule === 'daily') return stepDates(event.date, 1, today, end);
  if (rule === 'every2days') return stepDates(event.date, 2, today, end);
  if (rule === 'weekly') return stepDates(event.date, 7, today, end);
  if (rule === 'biweekly') return stepDates(event.date, 14, today, end);
  if (rule === 'monthly') return monthlyDates(event.date, today, end);
  if (rule === 'weekends') return weekendSeries(event.date, today, end, 7);
  if (rule === 'altWeekends') return weekendSeries(event.date, today, end, 14);
  return [event.date];
}

export function visibleItems(events) {
  const items = [];
  try {
    (events || []).forEach((event) => {
      if (!event || !event.id) return;
      expandOccurrences(event, 28).forEach((date) => {
        items.push({ ...event, date, occurrenceKey: `${event.id}-${date}` });
      });
    });
    return items.sort((a, b) => `${a.date}${a.time || ''}`.localeCompare(`${b.date}${b.time || ''}`));
  } catch (error) {
    return [];
  }
}

export function nextDays(count = 10) {
  const start = todayISO();
  return Array.from({ length: count }, (_, i) => addDays(start, i));
}

export function dayMeta(iso) {
  const date = parseISODate(iso);
  const dow = date.getDay();
  return {
    iso,
    num: date.getDate(),
    dow: capitalize(DIAS[dow].slice(0, 3)),
    isToday: iso === todayISO(),
    isWeekend: dow === 0 || dow === 6,
  };
}

function capitalize(value) {
  const text = String(value || '');
  if (!text) return '';
  return text.charAt(0).toUpperCase() + text.slice(1);
}
