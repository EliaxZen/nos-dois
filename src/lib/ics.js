import { normalizeRepeat } from './options.js';
import { asArray } from './safe.js';

function stamp(iso, time) {
  const day = String(iso || '').replace(/-/g, '');
  if (!/^\d{8}$/.test(day)) return null;
  if (time && /^([01]?\d|2[0-3]):[0-5]\d$/.test(time)) {
    const [h, m] = time.split(':');
    return `${day}T${String(h).padStart(2, '0')}${m}00`;
  }
  return day;
}

// RFC 5545: vírgula, ponto e vírgula e barra quebram o campo em vários apps de agenda
function escapeText(value) {
  return String(value || '')
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

const RRULES = {
  daily: 'FREQ=DAILY',
  every2days: 'FREQ=DAILY;INTERVAL=2',
  weekly: 'FREQ=WEEKLY',
  biweekly: 'FREQ=WEEKLY;INTERVAL=2',
  monthly: 'FREQ=MONTHLY',
  weekends: 'FREQ=WEEKLY;BYDAY=SA,SU',
  altWeekends: 'FREQ=WEEKLY;INTERVAL=2;BYDAY=SA,SU',
};

function utcStamp(date) {
  return date
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}/, '');
}

/** Exporta planos (crus, sem expandir) pra .ics; repetição vira RRULE. */
export function eventsToIcs(events, calendarName = 'Nós Dois', now = new Date()) {
  const dtstamp = utcStamp(now);
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Nos Dois//PT-BR',
    `X-WR-CALNAME:${escapeText(calendarName)}`,
  ];
  asArray(events).forEach((event) => {
    if (!event || !event.date || event.privateDraft) return;
    const start = stamp(event.date, event.time);
    if (!start) return;
    const uid = `${event.id || start}@nosdois`;
    const title = escapeText(String(event.title || 'Plano').replace(/\r?\n/g, ' '));
    const desc = escapeText(event.notes);
    const rrule = RRULES[normalizeRepeat(event)];
    lines.push('BEGIN:VEVENT');
    lines.push(`UID:${uid}`);
    // DTSTAMP é obrigatório; sem ele Outlook/alguns importadores recusam o arquivo
    lines.push(`DTSTAMP:${dtstamp}`);
    lines.push(start.includes('T') ? `DTSTART:${start}` : `DTSTART;VALUE=DATE:${start}`);
    if (rrule) lines.push(`RRULE:${rrule}`);
    lines.push(`SUMMARY:${title}`);
    if (desc) lines.push(`DESCRIPTION:${desc}`);
    lines.push('END:VEVENT');
  });
  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}
