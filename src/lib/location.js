import { Platform } from 'react-native';
import { requestNotificationPermission } from './notifications';
import { asArray, asObject, fetchJson, runSafeAsync } from './safe';

function digits(value) {
  return String(value || '').replace(/\D/g, '');
}

function asCoord(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

export function citySlug(name) {
  return String(name || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export async function reversePlace(lat, lon) {
  const latitude = asCoord(lat);
  const longitude = asCoord(lon);
  if (latitude == null || longitude == null) return null;

  const openMeteo = await runSafeAsync(
    () =>
      fetchJson(
        `https://geocoding-api.open-meteo.com/v1/reverse?latitude=${latitude}&longitude=${longitude}&language=pt`,
        { timeoutMs: 8000, empty: {} }
      ),
    {}
  );
  const first = asArray(asObject(openMeteo).results)[0] || asObject(openMeteo);
  if (first && (first.name || first.city)) {
    return {
      name: first.name || first.city,
      lat: latitude,
      lon: longitude,
      uf: first.admin1 || first.state || '',
    };
  }

  const nominatim = await runSafeAsync(
    () =>
      fetchJson(
        `https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json&accept-language=pt-BR`,
        {
          timeoutMs: 8000,
          empty: {},
          headers: { Accept: 'application/json', 'User-Agent': 'NosDois/1.0' },
        }
      ),
    {}
  );
  const addr = asObject(asObject(nominatim).address);
  const name = addr.city || addr.town || addr.village || addr.municipality || nominatim.display_name;
  if (!name) return { name: 'Sua cidade', lat: latitude, lon: longitude, uf: '' };
  return {
    name: String(name).split(',')[0],
    lat: latitude,
    lon: longitude,
    uf: addr.state_code || addr['ISO3166-2-lvl4'] || addr.state || '',
  };
}

export async function lookupCep(cep) {
  const clean = digits(cep);
  if (clean.length !== 8) {
    throw new Error('O CEP precisa ter 8 números.');
  }
  const data = await fetchJson(`https://brasilapi.com.br/api/cep/v2/${clean}`, {
    timeoutMs: 8000,
    empty: null,
  });
  const json = asObject(data);
  if (!json.city) {
    throw new Error('Esse CEP não achou uma cidade.');
  }
  const coords = asObject(asObject(json.location).coordinates);
  return {
    name: json.city,
    uf: json.state || '',
    cep: clean,
    lat: asCoord(coords.latitude),
    lon: asCoord(coords.longitude),
    placeSource: 'cep',
  };
}

/** Endereço/lugar digitado → coordenadas do LUGAR (Nominatim). Null se não achar. */
export async function geocodePlace(text) {
  const q = String(text || '').trim();
  if (q.length < 3) return null;
  const data = await runSafeAsync(
    () =>
      fetchJson(
        `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(q)}&format=json&limit=1&countrycodes=br&accept-language=pt-BR`,
        { timeoutMs: 8000, empty: [], headers: { Accept: 'application/json', 'User-Agent': 'NosDois/1.0' } }
      ),
    []
  );
  const first = asObject(asArray(data)[0]);
  const lat = asCoord(first.lat);
  const lon = asCoord(first.lon);
  if (lat == null || lon == null) return null;
  return {
    lat,
    lon,
    label: String(first.display_name || q)
      .split(',')
      .slice(0, 2)
      .join(','),
  };
}

async function webGeo() {
  if (typeof navigator === 'undefined' || !navigator.geolocation) return null;
  return new Promise((resolve) => {
    try {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const lat = asCoord(pos && pos.coords && pos.coords.latitude);
          const lon = asCoord(pos && pos.coords && pos.coords.longitude);
          resolve(lat != null && lon != null ? { lat, lon } : null);
        },
        () => resolve(null),
        { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 }
      );
    } catch (error) {
      resolve(null);
    }
  });
}

export async function requestPreciseLocation() {
  try {
    if (Platform.OS === 'web') {
      const coords = await webGeo();
      if (!coords) return null;
      return reversePlace(coords.lat, coords.lon);
    }
    const Location = await import('expo-location');
    const current = await Location.getForegroundPermissionsAsync();
    let status = current && current.status;
    if (status !== 'granted') {
      const asked = await Location.requestForegroundPermissionsAsync();
      status = asked && asked.status;
    }
    if (status !== 'granted') return null;
    const pos = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy ? Location.Accuracy.Highest : 6,
    });
    const lat = asCoord(pos && pos.coords && pos.coords.latitude);
    const lon = asCoord(pos && pos.coords && pos.coords.longitude);
    if (lat == null || lon == null) return null;
    return reversePlace(lat, lon);
  } catch (error) {
    return null;
  }
}

export async function requestAppPermissions() {
  const notifications = await runSafeAsync(() => requestNotificationPermission(), false);
  const location = await runSafeAsync(() => requestPreciseLocation(), null);
  return { notifications: !!notifications, location };
}
