import { todayISO } from './dates';
import { citySlug } from './location';
import { asArray, asObject, fetchJson, runSafeAsync } from './safe';

export const CITIES = [
  { name: 'São Paulo', lat: -23.55, lon: -46.63, uf: 'SP' },
  { name: 'Rio de Janeiro', lat: -22.91, lon: -43.17, uf: 'RJ', coastal: true },
  { name: 'Santos', lat: -23.96, lon: -46.33, uf: 'SP', coastal: true },
  { name: 'Belo Horizonte', lat: -19.92, lon: -43.94, uf: 'MG' },
  { name: 'Curitiba', lat: -25.43, lon: -49.27, uf: 'PR' },
  { name: 'Porto Alegre', lat: -30.03, lon: -51.23, uf: 'RS' },
  { name: 'Brasília', lat: -15.78, lon: -47.93, uf: 'DF' },
  { name: 'Salvador', lat: -12.97, lon: -38.51, uf: 'BA', coastal: true },
  { name: 'Florianópolis', lat: -27.59, lon: -48.55, uf: 'SC', coastal: true },
  { name: 'Recife', lat: -8.05, lon: -34.88, uf: 'PE', coastal: true },
];

const COASTAL = [
  'rio de janeiro',
  'niteroi',
  'santos',
  'guaruja',
  'ubatuba',
  'salvador',
  'recife',
  'olinda',
  'fortaleza',
  'natal',
  'maceio',
  'joao pessoa',
  'vitoria',
  'florianopolis',
  'balneario camboriu',
  'ilha bela',
];

const MOON_PT = {
  'New Moon': 'Lua nova',
  'Waxing Crescent': 'Lua crescente',
  'First Quarter': 'Quarto crescente',
  'Waxing Gibbous': 'Gibosa crescente',
  'Full Moon': 'Lua cheia',
  'Waning Gibbous': 'Lua minguante',
  'Last Quarter': 'Quarto minguante',
  'Waning Crescent': 'Lua minguante fina',
};

const WEEKDAY_PT = {
  Sunday: 'domingo',
  Monday: 'segunda',
  Tuesday: 'terça',
  Wednesday: 'quarta',
  Thursday: 'quinta',
  Friday: 'sexta',
  Saturday: 'sábado',
};

const LOCAL_IDEAS = [
  { title: 'Filme e cobertor', indoor: true, rain: true },
  { title: 'Pizza em casa', indoor: true, rain: true },
  { title: 'Jantar à luz baixa', indoor: true, rain: true },
  { title: 'Café da tarde juntos', indoor: true },
  { title: 'Cozinhar uma receita nova', indoor: true, rain: true },
  { title: 'Jogo de tabuleiro', indoor: true, rain: true },
  { title: 'Playlist e dança na sala', indoor: true },
  { title: 'Passeio no golden hour', outdoor: true, sun: true },
  { title: 'Parque ou praça', outdoor: true, sun: true, park: true },
  { title: 'Sorvete na rua', outdoor: true, sun: true },
  { title: 'Almoço ao ar livre', outdoor: true, sun: true },
  { title: 'Caminhada leve', outdoor: true },
  { title: 'Livraria e chocolate quente', indoor: true, rain: true },
  { title: 'Museu ou exposição', indoor: true, rain: true },
  { title: 'Pôr do sol na orla', outdoor: true, sun: true, coastal: true },
  { title: 'Pé na areia', outdoor: true, sun: true, coastal: true },
];

const extrasCache = { key: '', at: 0, data: null };

export function clearExtrasCache() {
  extrasCache.key = '';
  extrasCache.at = 0;
  extrasCache.data = null;
}

export function describeWeather(code) {
  const n = Number(code);
  if (!Number.isFinite(n)) return { kind: 'cloud', icon: 'partly-sunny-outline', label: 'Tempo instável' };
  if (n === 0) return { kind: 'sun', icon: 'sunny-outline', label: 'Céu limpo' };
  if (n === 1) return { kind: 'sun', icon: 'sunny-outline', label: 'Quase limpo' };
  if (n === 2) return { kind: 'cloud', icon: 'partly-sunny-outline', label: 'Sol e nuvem' };
  if (n === 3) return { kind: 'cloud', icon: 'cloudy-outline', label: 'Nublado' };
  if (n === 45 || n === 48) return { kind: 'fog', icon: 'cloudy-outline', label: 'Neblina' };
  if (n >= 51 && n <= 57) return { kind: 'rain', icon: 'rainy-outline', label: 'Chuvisco' };
  if (n >= 61 && n <= 67) return { kind: 'rain', icon: 'rainy-outline', label: 'Chuva' };
  if (n >= 71 && n <= 77) return { kind: 'snow', icon: 'snow-outline', label: 'Frio úmido' };
  if (n >= 80 && n <= 82) return { kind: 'rain', icon: 'rainy-outline', label: 'Pancadas' };
  if (n >= 95) return { kind: 'storm', icon: 'thunderstorm-outline', label: 'Trovoada' };
  return { kind: 'cloud', icon: 'partly-sunny-outline', label: 'Tempo instável' };
}

export function planTip(day) {
  if (!day) return '';
  if (day.kind === 'storm') return 'Trovoada no radar: melhor filme, jantar em casa ou café.';
  if (day.kind === 'rain' || (day.rainChance || 0) >= 60) return 'Dia de chuva: filme, pizza ou um plano indoor.';
  if (day.kind === 'sun') return 'Sol: passeio, parque ou almoço na rua.';
  return 'Clima ok: serve tanto rua quanto sofá.';
}

function roundTemp(value) {
  const n = Number(value);
  return Number.isFinite(n) ? Math.round(n) : null;
}

function asCoord(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

const UF_CODES = [
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG',
  'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO',
];

function normalizeUf(value) {
  const raw = String(value || '').trim();
  if (!raw) return '';
  const upper = raw.toUpperCase();
  const found = UF_CODES.find((uf) => upper === uf || upper.endsWith(`-${uf}`) || upper.endsWith(` ${uf}`));
  if (found) return found;
  const map = {
    'SAO PAULO': 'SP',
    'RIO DE JANEIRO': 'RJ',
    'MINAS GERAIS': 'MG',
    PARANA: 'PR',
    'RIO GRANDE DO SUL': 'RS',
    BAHIA: 'BA',
    'SANTA CATARINA': 'SC',
    PERNAMBUCO: 'PE',
    CEARA: 'CE',
    'DISTRITO FEDERAL': 'DF',
  };
  const key = upper.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  return map[key] || '';
}

function isCoastal(name) {
  const slug = citySlug(name);
  return COASTAL.some((item) => slug.includes(item.replace(/\s/g, '-')));
}

function minusMinutes(hhmm, minutes) {
  const parts = String(hhmm || '').split(':').map(Number);
  if (parts.length < 2 || !Number.isFinite(parts[0])) return '';
  const total = parts[0] * 60 + parts[1] - minutes;
  const safe = ((total % (24 * 60)) + 24 * 60) % (24 * 60);
  const h = String(Math.floor(safe / 60)).padStart(2, '0');
  const m = String(safe % 60).padStart(2, '0');
  return `${h}:${m}`;
}

function clockFromIso(value) {
  if (!value) return '';
  const text = String(value);
  if (/^\d{2}:\d{2}/.test(text)) return text.slice(0, 5);
  const date = new Date(text);
  if (Number.isNaN(date.getTime())) return '';
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

function holidayNamePt(name) {
  const map = {
    "All Souls' Day": 'Finados',
    'New Year': 'Confraternização Universal',
    Christmas: 'Natal',
    'Independence Day': 'Independência',
  };
  return map[name] || name || 'feriado';
}

function moonLabel(name) {
  return MOON_PT[name] || name || 'Lua';
}

function parseQuote(raw) {
  if (!raw) return null;
  if (typeof raw === 'object') {
    const text = raw.text || raw.quote || raw.content;
    if (!text) return null;
    return { text: String(text).trim(), author: String(raw.author || raw.source || '').trim() };
  }
  const parsed = (() => {
    try {
      return JSON.parse(raw);
    } catch (error) {
      return null;
    }
  })();
  if (parsed && typeof parsed === 'object') return parseQuote(parsed);
  const lines = String(raw)
    .split('\n')
    .map((line) => line.replace(/^>\s?/, '').trim())
    .filter(Boolean);
  if (!lines.length) return null;
  const last = lines[lines.length - 1];
  if (last.indexOf('—') === 0 || last.indexOf('-') === 0) {
    return { text: lines.slice(0, -1).join(' '), author: last.replace(/^[—-]\s*/, '') };
  }
  return { text: lines[0], author: '' };
}

function pickLocalIdea(day, place, air) {
  const raining = !!(day && (day.kind === 'rain' || day.kind === 'storm' || (day.rainChance || 0) >= 60));
  const sunny = !!(day && day.kind === 'sun');
  const parkBad = !!(air && air.okForPark === false);
  const coastal = !!(place && place.coastal);
  const pool = LOCAL_IDEAS.filter((idea) => {
    if (raining && !idea.indoor) return false;
    if (idea.coastal && !coastal) return false;
    if (idea.park && parkBad) return false;
    if (sunny && idea.rain) return false;
    return true;
  });
  const list = pool.length ? pool : LOCAL_IDEAS.filter((idea) => idea.indoor);
  const seed = new Date().getDate() + (day && day.kind ? day.kind.length : 0);
  return list[seed % list.length];
}

function ideaWhy(day, air) {
  if (air && air.okForPark === false) return 'Ar pesado hoje: melhor um plano indoor.';
  if (day && day.kind === 'storm') return 'Trovoada: ideia em casa, sem molhar o rolê.';
  if (day && (day.kind === 'rain' || (day.rainChance || 0) >= 60)) return 'Chuva no radar: algo quentinho e indoor.';
  if (day && day.kind === 'sun') return 'Sol combinando: vale um horário bonito na rua.';
  return 'Uma ideia leve para os dois.';
}

async function resolvePlace(cityName, prefs) {
  const known = CITIES.find((item) => item.name === cityName);
  const lat = asCoord(prefs && prefs.lat);
  const lon = asCoord(prefs && prefs.lon);
  if (lat != null && lon != null) {
    return {
      name: cityName || (known && known.name) || 'Sua cidade',
      lat,
      lon,
      uf: normalizeUf((prefs && prefs.uf) || (known && known.uf)),
      coastal: isCoastal(cityName) || !!(known && known.coastal),
    };
  }
  if (known) {
    return { ...known, coastal: !!known.coastal, uf: known.uf };
  }
  const data = await fetchJson(
    `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cityName || 'São Paulo')}&count=1&language=pt&country=BR`,
    { timeoutMs: 8000, empty: {} }
  );
  const hit = asArray(asObject(data).results)[0];
  if (!hit || hit.latitude == null || hit.longitude == null) {
    return { ...CITIES[0], coastal: false };
  }
  return {
    name: hit.name || cityName,
    lat: hit.latitude,
    lon: hit.longitude,
    uf: normalizeUf(hit.admin1),
    coastal: isCoastal(hit.name || cityName),
  };
}

async function fetchForecast(place) {
  const json = await fetchJson(
    `https://api.open-meteo.com/v1/forecast?latitude=${place.lat}&longitude=${place.lon}&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum,sunrise,sunset&timezone=America%2FSao_Paulo&forecast_days=14`,
    { timeoutMs: 10000, empty: {} }
  );
  const daily = asObject(json && json.daily);
  const times = asArray(daily.time);
  const days = {};
  times.forEach((iso, index) => {
    if (!iso) return;
    days[iso] = {
      ...describeWeather(asArray(daily.weather_code)[index]),
      max: roundTemp(asArray(daily.temperature_2m_max)[index]),
      min: roundTemp(asArray(daily.temperature_2m_min)[index]),
      rainChance: asArray(daily.precipitation_probability_max)[index],
      rainMm: asArray(daily.precipitation_sum)[index],
      sunrise: clockFromIso(asArray(daily.sunrise)[index]),
      sunset: clockFromIso(asArray(daily.sunset)[index]),
    };
  });
  return { city: place.name, days };
}

async function fetchHolidays(year) {
  const list = await fetchJson(`https://brasilapi.com.br/api/feriados/v1/${year}`, {
    timeoutMs: 8000,
    empty: [],
  });
  const map = {};
  asArray(list).forEach((item) => {
    if (item && item.date && item.name) map[item.date] = item.name;
  });
  return map;
}

async function fetchTodayBr() {
  const data = await fetchJson(
    'https://whathappen.today/api/today?tz=America/Sao_Paulo&country=BR',
    { timeoutMs: 8000, empty: {} }
  );
  const json = asObject(data);
  if (!json.date) return null;
  const country = asObject(json.country);
  const moon = asObject(json.moon);
  const next = asObject(country.nextHoliday);
  const weekday = WEEKDAY_PT[json.weekday] || json.weekday || 'hoje';
  const moonText = moonLabel(moon.phase);
  let line = `Hoje é ${weekday}`;
  if (country.isPublicHoliday) {
    const name = asArray(country.holidays)[0];
    line += name ? ` e é ${holidayNamePt(name.name || name)}` : ' e é feriado';
  } else if (json.isWeekend) {
    line += ' — fim de semana';
  }
  line += `. ${moon.emoji || '🌙'} ${moonText}.`;
  if (next.date && next.daysUntil != null) {
    line += ` Próximo feriado: ${holidayNamePt(next.name)} em ${next.daysUntil} dia${next.daysUntil === 1 ? '' : 's'}.`;
  }
  return {
    date: json.date,
    weekday,
    moon: moonText,
    emoji: moon.emoji || '🌙',
    line,
    nextHoliday: next.date ? { date: next.date, name: holidayNamePt(next.name), daysUntil: next.daysUntil } : null,
  };
}

async function fetchSun(place, iso) {
  const slug = citySlug(place && place.name);
  const data = await fetchJson(`https://sunandmoon.app/api/sun/${encodeURIComponent(slug)}?date=${iso}`, {
    timeoutMs: 8000,
    empty: {},
  });
  const sun = asObject(asObject(data).sun);
  const rise = (sun.sunrise && sun.sunrise.local) || '';
  const set = (sun.sunset && sun.sunset.local) || '';
  const evening = asObject(asObject(sun.goldenHour).evening);
  if (!rise && !set) return null;
  return {
    sunrise: rise,
    sunset: set,
    goldenStart: (evening.start && evening.start.local) || minusMinutes(set, 30),
    goldenEnd: (evening.end && evening.end.local) || set,
  };
}

function sunFromForecast(day) {
  if (!day || (!day.sunrise && !day.sunset)) return null;
  return {
    sunrise: day.sunrise || '',
    sunset: day.sunset || '',
    goldenStart: minusMinutes(day.sunset, 30),
    goldenEnd: day.sunset || '',
  };
}

async function fetchAir(place) {
  const data = await fetchJson(
    `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${place.lat}&longitude=${place.lon}&current=us_aqi,pm2_5&timezone=America%2FSao_Paulo`,
    { timeoutMs: 8000, empty: {} }
  );
  const current = asObject(asObject(data).current);
  const aqi = Number(current.us_aqi);
  if (!Number.isFinite(aqi)) return null;
  let label = 'Ar bom';
  let okForPark = true;
  if (aqi >= 151) {
    label = 'Ar ruim';
    okForPark = false;
  } else if (aqi >= 101) {
    label = 'Ar pesado';
    okForPark = false;
  } else if (aqi >= 51) {
    label = 'Ar ok';
    okForPark = true;
  }
  return {
    aqi: Math.round(aqi),
    pm25: current.pm2_5,
    label,
    okForPark,
    tip: okForPark
      ? aqi >= 51
        ? 'Ar aceitável. Parque de manhã ou fim de tarde.'
        : 'Ar bom para rua e parque.'
      : 'Hoje não é dia de parque. Melhor indoor ou janela fechada.',
  };
}

async function fetchAlert(uf) {
  const code = normalizeUf(uf);
  if (!code) return null;
  const data = await fetchJson(`https://radarmeteorologico.com.br/api/v1/alertas?uf=${code}`, {
    // API responde em ~11s: com 8s o alerta nunca chegava
    timeoutMs: 15000,
    empty: {},
  });
  const list = asArray(asObject(data).alertas);
  if (!list.length) return null;
  const sorted = list.slice().sort((a, b) => (Number(b.nivel) || 0) - (Number(a.nivel) || 0));
  const first = asObject(sorted[0]);
  return {
    evento: first.evento || 'Alerta',
    severidade: first.severidade || '',
    inicio: first.inicio || '',
    fim: first.fim || '',
    risco: asArray(first.riscos)[0] || '',
  };
}

async function fetchLongWeekend() {
  const data = await fetchJson('https://caldays.com/api/long-weekends/br', { timeoutMs: 8000, empty: {} });
  const today = todayISO();
  const next = asArray(asObject(data).longWeekends).find((item) => item && item.end >= today);
  if (!next) return null;
  const names = asArray(next.holidays)
    .map((item) => item && item.name)
    .filter(Boolean);
  return {
    start: next.start,
    end: next.end,
    days: next.days,
    names,
    current: next.start <= today && next.end >= today,
  };
}

async function fetchQuote() {
  const raw = await fetchJson('https://api.loving-universe.com/today?category=love&tz=America/Sao_Paulo', {
    timeoutMs: 8000,
    empty: '',
    asText: true,
    headers: { Accept: 'text/plain, application/json' },
  });
  return parseQuote(raw);
}

async function fetchDateIdea(day) {
  const raining = !!(day && (day.kind === 'rain' || day.kind === 'storm' || (day.rainChance || 0) >= 60));
  const data = await fetchJson('https://dateidea.connectorbay.com/v1/tools/', {
    method: 'POST',
    timeoutMs: 8000,
    empty: {},
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      tool: 'date_ideas',
      arguments: {
        location_type: raining ? 'indoor' : 'outdoor',
        budget_tier: 'low',
        interests: ['food'],
      },
    }),
  });
  const json = asObject(data);
  const ideas = asArray(json.ideas || json.results || json.result || (json.data && json.data.ideas));
  const first = asObject(ideas[0]);
  const title = first.title || first.name || first.idea || first.category;
  if (!title) return null;
  return { title: String(title) };
}

async function fetchWaves(place) {
  if (!place || !place.coastal) return null;
  const cities = await fetchJson(`https://brasilapi.com.br/api/cptec/v1/cidade/${encodeURIComponent(place.name)}`, {
    timeoutMs: 8000,
    empty: [],
  });
  const hit = asArray(cities)[0];
  if (!hit || hit.id == null) return null;
  const data = await fetchJson(`https://brasilapi.com.br/api/cptec/v1/ondas/${hit.id}`, {
    timeoutMs: 8000,
    empty: {},
  });
  const json = asObject(data);
  const days = asArray(json.ondas);
  const today = days.find((item) => item && String(item.data || '').slice(0, 10) === todayISO()) || days[0];
  const samples = asArray(today && today.dados_ondas);
  const noon = samples[Math.min(12, Math.max(0, samples.length - 1))] || samples[0];
  if (!noon) return null;
  return {
    city: json.cidade || place.name,
    height: noon.altura_onda,
    wind: noon.vento,
    dir: noon.direcao_onda,
  };
}

export function emptyExtras(cityName) {
  return {
    forecast: { city: cityName || 'São Paulo', days: {} },
    holidays: {},
    todayBr: null,
    sun: null,
    air: null,
    alert: null,
    longWeekend: null,
    quote: null,
    dateIdea: null,
    waves: null,
    place: { name: cityName || 'São Paulo' },
  };
}

export function extrasPendingAll() {
  return {
    quote: true,
    forecast: true,
    holidays: true,
    meta: true,
    alert: true,
    bridge: true,
    idea: true,
  };
}

export function extrasPendingNone() {
  return {
    quote: false,
    forecast: false,
    holidays: false,
    meta: false,
    alert: false,
    bridge: false,
    idea: false,
  };
}

const FALLBACK_QUOTES = [
  { text: 'O amor mora no combinado simples.', author: '' },
  { text: 'Estar no mesmo dia já é um plano.', author: '' },
  { text: 'A gente se encontra no fim de semana — e no meio também.', author: '' },
];

function pickSafeQuote(quote) {
  // a API manda frases em inglês; o app é PT-BR, então inglês cai no fallback
  const looksEnglish = quote && /\b(the|and|is|of|you|your|love|with)\b/i.test(String(quote.text || ''));
  if (quote && quote.text && !looksEnglish && String(quote.text).length <= 180) return quote;
  return FALLBACK_QUOTES[new Date().getDate() % FALLBACK_QUOTES.length];
}

/**
 * Carrega extras por fatia. `onPart(part, patch)` — part: forecast|holidays|quote|meta|alert|bridge|idea|complete
 */
export async function loadExtrasProgressive(cityName, prefs, onPart) {
  const emit = (part, patch) => {
    try {
      if (typeof onPart === 'function') onPart(part, patch);
    } catch (_error) {
      // UI não pode derrubar o fetch
    }
  };

  const fallbackCity = cityName || 'São Paulo';
  const cacheKey = `${fallbackCity}|${prefs && prefs.lat}|${prefs && prefs.lon}|${prefs && prefs.uf}`;
  const now = Date.now();
  if (extrasCache.data && extrasCache.key === cacheKey && now - extrasCache.at < 20 * 60 * 1000) {
    emit('complete', extrasCache.data);
    return extrasCache.data;
  }

  let place = { name: fallbackCity, lat: -23.55, lon: -46.63, uf: 'SP', coastal: false };
  try {
    place = await resolvePlace(fallbackCity, prefs || {});
  } catch (_error) {
    place = { name: fallbackCity, lat: -23.55, lon: -46.63, uf: 'SP', coastal: false };
  }

  const year = new Date().getFullYear();
  const iso = todayISO();
  const forecast = await runSafeAsync(() => fetchForecast(place), { city: place.name, days: {} });
  const todayWeather = asObject(forecast.days)[iso] || null;
  const forecastPatch = {
    forecast: asObject(forecast, { city: place.name, days: {} }),
    place,
  };
  emit('forecast', forecastPatch);

  const settled = { ...emptyExtras(place.name), ...forecastPatch };

  await Promise.all([
    (async () => {
      const holidays = asObject(await runSafeAsync(() => fetchHolidays(year), {}), {});
      settled.holidays = holidays;
      emit('holidays', { holidays });
    })(),
    (async () => {
      const [todayBr, quote] = await Promise.all([
        runSafeAsync(() => fetchTodayBr(), null),
        runSafeAsync(() => fetchQuote(), null),
      ]);
      const safeQuote = pickSafeQuote(quote);
      settled.todayBr = todayBr;
      settled.quote = safeQuote;
      emit('quote', { todayBr, quote: safeQuote });
    })(),
    (async () => {
      const [sunRemote, air] = await Promise.all([
        runSafeAsync(() => fetchSun(place, iso), null),
        runSafeAsync(() => fetchAir(place), null),
      ]);
      const sun = sunRemote || sunFromForecast(todayWeather);
      settled.sun = sun;
      settled.air = air;
      emit('meta', { sun, air });
    })(),
    (async () => {
      const alert = await runSafeAsync(() => fetchAlert(place.uf), null);
      settled.alert = alert;
      emit('alert', { alert });
    })(),
    (async () => {
      const longWeekend = await runSafeAsync(() => fetchLongWeekend(), null);
      settled.longWeekend = longWeekend;
      emit('bridge', { longWeekend });
    })(),
    (async () => {
      const [remoteIdea, waves] = await Promise.all([
        runSafeAsync(() => fetchDateIdea(todayWeather), null),
        runSafeAsync(() => fetchWaves(place), null),
      ]);
      const airForIdea = settled.air;
      const local = pickLocalIdea(todayWeather, place, airForIdea);
      const dateIdea = {
        title: (remoteIdea && remoteIdea.title) || (local && local.title) || 'Um café juntos',
        why: ideaWhy(todayWeather, airForIdea),
      };
      settled.dateIdea = dateIdea;
      settled.waves = waves;
      emit('idea', { dateIdea, waves });
    })(),
  ]);

  extrasCache.key = cacheKey;
  extrasCache.at = Date.now();
  extrasCache.data = settled;
  emit('complete', settled);
  return settled;
}

export async function loadExtras(cityName, prefs) {
  return loadExtrasProgressive(cityName, prefs, null);
}
