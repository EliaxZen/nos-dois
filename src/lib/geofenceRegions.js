import { addDays, expandOccurrences, isValidISODate } from './dates.js';

/** LE-14: raio do "cheguei" e teto de regiões (Android ~100, iOS 20 por app; ficamos bem abaixo). */
export const GEO_RADIUS_M = 300;
export const GEO_MAX_REGIONS = 8;
const HORIZON_DAYS = 14;

/** Lugar do plano com coordenadas válidas, ou null. Só isso sincroniza; a posição do celular nunca. */
export function eventPlace(event) {
  if (!event) return null;
  const name = String(event.place || '').trim();
  if (!name || event.placeLat == null || event.placeLon == null) return null;
  const lat = Number(event.placeLat);
  const lon = Number(event.placeLon);
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) return null;
  return { name, lat, lon };
}

/**
 * Escolhe as regiões a vigiar: próximas ocorrências (de hoje a 14 dias) de planos com lugar,
 * as mais cedo primeiro, no máximo `max`. identifier = "<eventId>|<data>".
 */
export function pickGeofenceRegions(events, today, { max = GEO_MAX_REGIONS, radius = GEO_RADIUS_M } = {}) {
  if (!isValidISODate(today)) return [];
  const last = addDays(today, HORIZON_DAYS);
  const picks = [];
  for (const event of events || []) {
    const place = eventPlace(event);
    if (!place || !event.id) continue;
    let dates = [];
    try {
      dates = expandOccurrences(event, HORIZON_DAYS + 1);
    } catch (_error) {
      continue;
    }
    for (const date of dates) {
      if (!isValidISODate(date) || date < today || date > last) continue;
      const identifier = `${event.id}|${date}`;
      picks.push({
        date,
        identifier,
        region: {
          identifier,
          latitude: place.lat,
          longitude: place.lon,
          radius,
          notifyOnEnter: true,
          notifyOnExit: false,
        },
        meta: { place: place.name, title: String(event.title || '').trim() || 'Plano de vocês' },
      });
    }
  }
  picks.sort((a, b) => a.date.localeCompare(b.date) || a.identifier.localeCompare(b.identifier));
  return picks.slice(0, Math.max(0, max));
}
