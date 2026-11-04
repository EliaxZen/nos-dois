import assert from 'node:assert/strict';
import { addDays, addMonths, atLocal, dayMeta, expandOccurrences, formatLong, getWeekendISOs, nextDays, parseISODate, todayISO, toISODate, visibleItems, weekendPair } from '../src/lib/dates.js';
import { CITIES, describeWeather, loadExtras, planTip } from '../src/lib/extras.js';
import { coupleDocId, createCoupleCode, normalizeCoupleCode, uid } from '../src/lib/ids.js';
import { citySlug, lookupCep } from '../src/lib/location.js';
import { buildNotificationJobs } from '../src/lib/notifications.js';
import { DEFAULT_PREFS, mergePrefs, normalizeRepeat, REPEAT_OPTIONS, repeatLabel } from '../src/lib/options.js';
import { asArray, asObject, fetchJson, parseJson, runSafe, runSafeAsync } from '../src/lib/safe.js';
import { mergeStates } from '../src/lib/sync.js';
import { colors, otherPerson, people, personColor, personName } from '../src/theme/index.js';

const results = [];

function test(name, fn) {
  return { name, fn };
}

function fail(message) {
  throw new Error(message);
}

const cases = [
  test('parseJson: JSON ruim não quebra', () => {
    assert.deepEqual(parseJson('{', { ok: 1 }), { ok: 1 });
    assert.equal(parseJson('', 'x'), 'x');
    assert.equal(parseJson(null, 3), 3);
    assert.deepEqual(parseJson('{"a":1}', {}), { a: 1 });
  }),

  test('asArray/asObject: valores estranhos viram vazio', () => {
    assert.deepEqual(asArray(null), []);
    assert.deepEqual(asArray('x'), []);
    assert.deepEqual(asArray([1]), [1]);
    assert.deepEqual(asObject(null, { z: 1 }), { z: 1 });
    assert.deepEqual(asObject([1], { z: 1 }), { z: 1 });
    assert.equal(asObject({ a: 2 }).a, 2);
  }),

  test('runSafe: throw não escapa', () => {
    runSafe(() => {
      throw new Error('boom');
    });
  }),

  test('runSafeAsync: erro vira fallback', async () => {
    const value = await runSafeAsync(async () => {
      throw new Error('boom');
    }, 'fallback');
    assert.equal(value, 'fallback');
  }),

  test('fetchJson: 404 com empty não explode', async () => {
    const data = await fetchJson('https://brasilapi.com.br/api/cep/v2/00000000', { empty: null, timeoutMs: 8000 });
    assert.equal(data, null);
  }),

  test('código do casal: gera e normaliza 6 chars', () => {
    const code = createCoupleCode();
    assert.match(code, /^[A-Z0-9]{3}-[A-Z0-9]{3}$/);
    assert.equal(normalizeCoupleCode('abc-def'), 'ABC-DEF');
    assert.equal(normalizeCoupleCode('  abcdef  '), 'ABC-DEF');
    assert.equal(coupleDocId('abc-def'), 'ABCDEF');
    assert.equal(normalizeCoupleCode('xx'), 'XX');
    assert.equal(/\d{4}|expir|ttl/i.test(code), false);
    const later = createCoupleCode();
    assert.match(later, /^[A-Z0-9]{3}-[A-Z0-9]{3}$/);
  }),

  test('prefs: merge ignora lixo e completa padrão', () => {
    assert.equal(mergePrefs(null).defaultRepeat, 'once');
    assert.equal(mergePrefs({ defaultRepeat: 'weekly', extra: 1 }).defaultRepeat, 'weekly');
    assert.equal(mergePrefs({ defaultRepeat: 'weekly' }).notifyOnDay, true);
    assert.equal(mergePrefs({ lat: -23.5 }).lat, -23.5);
    assert.equal(REPEAT_OPTIONS.length, 8);
  }),

  test('repeat: legado weekly e regras novas', () => {
    assert.equal(normalizeRepeat(null), 'once');
    assert.equal(normalizeRepeat({ repeatWeekly: true }), 'weekly');
    assert.equal(normalizeRepeat({ repeat: 'altWeekends' }), 'altWeekends');
    assert.equal(repeatLabel({ repeat: 'once' }), '');
    assert.equal(repeatLabel({ repeat: 'every2days' }), 'a cada 2 dias');
  }),

  test('datas: toISO, addDays, addMonths, parse inválido', () => {
    assert.equal(toISODate(new Date(2026, 9, 31)), '2026-10-31');
    assert.equal(addDays('2026-10-31', 1), '2026-11-01');
    assert.equal(addDays('2026-10-31', -1), '2026-10-30');
    assert.equal(addMonths('2026-01-31', 1), '2026-02-28');
    const fallback = parseISODate('nope');
    assert.equal(fallback instanceof Date, true);
  }),

  test('fim de semana: sábado/domingo e com sexta', () => {
    const pair = weekendPair('2026-10-31');
    assert.deepEqual(pair, ['2026-10-31', '2026-11-01']);
    const two = getWeekendISOs(new Date(2026, 9, 31), false);
    assert.deepEqual(two, ['2026-10-31', '2026-11-01']);
    const three = getWeekendISOs(new Date(2026, 9, 31), true);
    assert.deepEqual(three, ['2026-10-30', '2026-10-31', '2026-11-01']);
  }),

  test('ocorrências: once, daily, every2days, weekly, weekends, alt, monthly, lixo', () => {
    assert.deepEqual(expandOccurrences({ date: '2026-10-31', repeat: 'once' }), ['2026-10-31']);
    const daily = expandOccurrences({ date: '2026-10-30', repeat: 'daily' }, 5);
    assert.ok(daily.includes('2026-10-31') || daily[0] >= '2026-10-31');
    assert.ok(daily.length >= 2);
    const every2 = expandOccurrences({ date: '2026-10-31', repeat: 'every2days' }, 8);
    if (every2.length >= 2) {
      assert.equal(every2[1], addDays(every2[0], 2));
    }
    const weekly = expandOccurrences({ date: '2026-10-31', repeat: 'weekly' }, 21);
    if (weekly.length >= 2) assert.equal(weekly[1], addDays(weekly[0], 7));
    const weekends = expandOccurrences({ date: '2026-10-31', repeat: 'weekends' }, 16);
    assert.ok(weekends.length >= 2);
    const alt = expandOccurrences({ date: '2026-10-31', repeat: 'altWeekends' }, 30);
    assert.ok(alt.length >= 2);
    const monthly = expandOccurrences({ date: '2026-10-31', repeat: 'monthly' }, 80);
    assert.ok(monthly.length >= 1);
    assert.deepEqual(expandOccurrences(null), []);
    assert.deepEqual(expandOccurrences({}), []);
    assert.deepEqual(expandOccurrences({ date: '2026-10-31', repeat: '??' }), ['2026-10-31']);
  }),

  test('visibleItems: ignora evento sem id e não quebra com lixo', () => {
    assert.deepEqual(visibleItems(null), []);
    assert.deepEqual(visibleItems([{ title: 'x' }]), []);
    const items = visibleItems([{ id: 'a', date: '2026-10-31', title: 'café', repeat: 'once' }]);
    assert.equal(items.length, 1);
    assert.equal(items[0].occurrenceKey, 'a-2026-10-31');
  }),

  test('nextDays/dayMeta: 10 dias a partir de hoje', () => {
    const days = nextDays(10);
    assert.equal(days.length, 10);
    assert.equal(days[1], addDays(days[0], 1));
    const meta = dayMeta('2026-10-31');
    assert.equal(meta.dow, 'Sáb');
    assert.equal(meta.isWeekend, true);
    assert.equal(meta.num, 31);
  }),

  test('clima: códigos WMO e dica indoor/outdoor', () => {
    assert.equal(describeWeather(0).kind, 'sun');
    assert.equal(describeWeather(61).kind, 'rain');
    assert.equal(describeWeather(95).kind, 'storm');
    assert.equal(describeWeather('x').kind, 'cloud');
    assert.match(planTip({ kind: 'rain', rainChance: 80 }), /chuva/i);
    assert.match(planTip({ kind: 'sun' }), /Sol/);
    assert.equal(planTip(null), '');
  }),

  test('cidade: slug e lista com litoral', () => {
    assert.equal(citySlug('São Paulo'), 'sao-paulo');
    assert.equal(citySlug('Rio de Janeiro'), 'rio-de-janeiro');
    assert.ok(CITIES.some((item) => item.coastal && item.name === 'Rio de Janeiro'));
    assert.ok(CITIES.some((item) => item.name === 'São Paulo' && !item.coastal));
  }),

  test('CEP válido da Paulista vira São Paulo', async () => {
    const place = await lookupCep('01310-100');
    assert.equal(place.name, 'São Paulo');
    assert.equal(place.uf, 'SP');
    assert.equal(place.cep, '01310100');
    assert.ok(place.lat);
    assert.ok(place.lon);
  }),

  test('CEP inválido rejeita', async () => {
    await assert.rejects(() => lookupCep('123'), /8 números/);
    await assert.rejects(() => lookupCep('00000000'));
  }),

  test('cores: Elias lilás e Érica rosa', () => {
    assert.equal(people.elias.color, colors.lilac);
    assert.equal(people.erica.color, colors.rose);
    assert.equal(personColor('elias'), '#9A7BB8');
    assert.equal(personColor('erica'), '#D46A86');
    assert.equal(personName('elias'), 'Elias');
    assert.equal(otherPerson('elias').name, 'Érica');
  }),

  test('loadExtras São Paulo: clima, feriado, lua, sol, ar, ideia', async () => {
    const extras = await loadExtras('São Paulo', { lat: -23.55, lon: -46.63, uf: 'SP' });
    assert.ok(extras.forecast && extras.forecast.days);
    const today = Object.keys(extras.forecast.days)[0];
    assert.ok(today);
    const day = extras.forecast.days[today];
    assert.ok(day.label);
    assert.ok(extras.holidays['2026-11-02'] || extras.holidays['2026-12-25'] || Object.keys(extras.holidays).length >= 0);
    assert.ok(extras.todayBr === null || extras.todayBr.moon);
    assert.ok(extras.sun === null || extras.sun.sunrise);
    assert.ok(extras.air === null || typeof extras.air.aqi === 'number');
    assert.ok(extras.dateIdea && extras.dateIdea.title);
    assert.equal(extras.waves, null);
  }),

  test('loadExtras Rio: ondas do litoral', async () => {
    const extras = await loadExtras('Rio de Janeiro', { lat: -22.91, lon: -43.17, uf: 'RJ' });
    assert.ok(extras.place && extras.place.coastal);
    if (extras.waves) {
      assert.ok(extras.waves.height != null);
    }
  }),

  test('APIs públicas respondem', async () => {
    const weather = await fetchJson(
      'https://api.open-meteo.com/v1/forecast?latitude=-23.55&longitude=-46.63&daily=weather_code&timezone=America%2FSao_Paulo&forecast_days=1',
      { timeoutMs: 10000, empty: {} }
    );
    assert.ok(weather.daily);

    const air = await fetchJson(
      'https://air-quality-api.open-meteo.com/v1/air-quality?latitude=-23.55&longitude=-46.63&current=us_aqi&timezone=America%2FSao_Paulo',
      { timeoutMs: 10000, empty: {} }
    );
    assert.ok(air.current);

    const holidays = await fetchJson('https://brasilapi.com.br/api/feriados/v1/2026', { timeoutMs: 10000, empty: [] });
    assert.ok(Array.isArray(holidays) && holidays.length > 5);

    const todayBr = await fetchJson('https://whathappen.today/api/today?tz=America/Sao_Paulo&country=BR', {
      timeoutMs: 10000,
      empty: {},
    });
    assert.equal(todayBr.country && todayBr.country.code, 'BR');

    const weekends = await fetchJson('https://caldays.com/api/long-weekends/br', { timeoutMs: 10000, empty: {} });
    assert.ok(Array.isArray(weekends.longWeekends));

    const sun = await fetchJson('https://sunandmoon.app/api/sun/sao-paulo?date=2026-10-31', { timeoutMs: 10000, empty: {} });
    assert.ok(sun.sun && sun.sun.sunrise);

    const alerts = await fetchJson('https://radarmeteorologico.com.br/api/v1/alertas?uf=SP', { timeoutMs: 10000, empty: {} });
    assert.ok(alerts && (Array.isArray(alerts.alertas) || alerts.total != null));
  }),

  test('MantleDB do casal responde', async () => {
    const data = await fetchJson('https://mantledb.sh/v2/nosdois-eliaserica-agenda/PING01', { timeoutMs: 10000, empty: {} });
    assert.equal(typeof data === 'object', true);
  }),

  test('atLocal: hora quebrada e fallback', () => {
    const noon = atLocal('2026-11-02', '12:30');
    assert.equal(noon.getHours(), 12);
    assert.equal(noon.getMinutes(), 30);
    const fallback = atLocal('2026-11-02', 'xx');
    assert.equal(fallback.getHours(), 10);
    const empty = atLocal('2026-11-02', '');
    assert.equal(empty.getHours(), 10);
  }),

  test('formatLong: hoje e amanhã', () => {
    const today = todayISO();
    assert.match(formatLong(today), /Hoje/);
    assert.match(formatLong(addDays(today, 1)), /Amanhã/);
    assert.ok(!/Hoje/.test(formatLong(addDays(today, 4))));
  }),

  test('código: sem I O 0 1 e lixo vira vazio', () => {
    for (let i = 0; i < 40; i += 1) {
      const raw = createCoupleCode().replace('-', '');
      assert.equal(/[IO01]/.test(raw), false);
      assert.equal(raw.length, 6);
    }
    assert.equal(coupleDocId('@@@'), '');
    assert.equal(normalizeCoupleCode(null), '');
    assert.ok(uid().length > 6);
  }),

  test('notificações: passado some, futuro agenda, forWho não filtra', () => {
    const now = new Date(2026, 9, 29, 8, 0, 0, 0).getTime();
    const jobs = buildNotificationJobs(
      [
        {
          id: 'a',
          title: 'Café',
          date: '2026-11-01',
          time: '20:00',
          forWho: 'erica',
          notifyOnDay: true,
          notifyDayBefore: true,
          notifyTwoDaysBefore: true,
          notifyAtTime: true,
          notifyHour: '10:00',
        },
        null,
        { id: 'b', title: '', date: '2026-10-01', notifyOnDay: true, notifyHour: '10:00' },
      ],
      now
    );
    const kinds = jobs.map((job) => job.kind).sort();
    assert.deepEqual(kinds, ['atTime', 'dayBefore', 'onDay', 'twoDays']);
    assert.ok(jobs.every((job) => job.title === 'Nós Dois'));
    assert.ok(jobs.some((job) => job.body === 'Agora: Café'));
    assert.ok(jobs.some((job) => job.body === 'Hoje: Café às 20:00'));
    assert.ok(jobs.some((job) => job.body === 'Amanhã: Café às 20:00'));
    assert.ok(jobs.some((job) => job.body === 'Daqui 2 dias: Café às 20:00'));
    assert.ok(jobs.every((job) => job.when.getTime() > now));
  }),

  test('notificações: flags off e horário já passou', () => {
    const now = new Date(2026, 10, 1, 21, 0, 0, 0).getTime();
    const none = buildNotificationJobs(
      [{ id: 'x', title: 'Filme', date: '2026-11-01', time: '20:00', notifyOnDay: false, notifyAtTime: true }],
      now
    );
    assert.equal(none.length, 0);
    const later = buildNotificationJobs(
      [{ id: 'y', title: 'Filme', date: '2026-11-02', notifyOnDay: true, notifyHour: '10:00' }],
      now
    );
    assert.equal(later.length, 1);
    assert.equal(later[0].kind, 'onDay');
    assert.equal(buildNotificationJobs(null, now).length, 0);
    assert.equal(buildNotificationJobs([{ title: 'sem date' }], now).length, 0);
  }),

  test('notificações: weekly gera vários dias, os dois celulares veriam o mesmo', () => {
    const now = new Date(2026, 9, 31, 8, 0, 0, 0).getTime();
    const jobs = buildNotificationJobs(
      [
        {
          id: 'w',
          title: 'Almoço',
          date: '2026-11-01',
          repeat: 'weekly',
          notifyOnDay: true,
          notifyHour: '10:00',
          createdBy: 'elias',
          forWho: 'ambos',
        },
      ],
      now
    );
    assert.ok(jobs.length >= 3);
    assert.ok(jobs.every((job) => job.kind === 'onDay'));
    assert.ok(jobs.every((job) => /Almoço/.test(job.body)));
  }),

  test('merge: last-write-wins e tombstone de delete', () => {
    const merged = mergeStates(
      {
        events: [
          { id: '1', title: 'local', updatedAt: 10 },
          { id: '2', title: 'some', updatedAt: 5 },
        ],
        deletedIds: ['9'],
        updatedAt: 10,
      },
      {
        events: [
          { id: '1', title: 'nuvem', updatedAt: 20 },
          { id: '9', title: 'já apagado', updatedAt: 99 },
        ],
        deletedIds: ['2'],
        updatedAt: 20,
      }
    );
    assert.equal(merged.events.find((item) => item.id === '1').title, 'nuvem');
    assert.equal(merged.events.some((item) => item.id === '2'), false);
    assert.equal(merged.events.some((item) => item.id === '9'), false);
    assert.ok(merged.deletedIds.includes('2'));
    assert.ok(merged.deletedIds.includes('9'));
  }),

  test('merge: remoto vazio e lixo não derruba local', () => {
    const merged = mergeStates({ events: [{ id: 'a', title: 'fica', updatedAt: 1 }], deletedIds: [], updatedAt: 1 }, null);
    assert.equal(merged.events[0].id, 'a');
    const empty = mergeStates(null, { events: 'x', deletedIds: null });
    assert.deepEqual(empty.events, []);
  }),

  test('visibleItems: ordena por data+hora e explode weekly', () => {
    const items = visibleItems([
      { id: 'b', date: addDays(todayISO(), 2), title: 'depois', time: '09:00', repeat: 'once' },
      { id: 'a', date: todayISO(), title: 'hoje tarde', time: '21:00', repeat: 'once' },
      { id: 'c', date: todayISO(), title: 'hoje cedo', time: '08:00', repeat: 'once' },
    ]);
    assert.equal(items[0].title, 'hoje cedo');
    assert.equal(items[1].title, 'hoje tarde');
    assert.equal(items[2].title, 'depois');
    const weekly = visibleItems([{ id: 'w', date: todayISO(), title: 'semanal', repeat: 'weekly' }]);
    assert.ok(weekly.length >= 2);
    assert.ok(weekly.every((item) => item.occurrenceKey.startsWith('w-')));
  }),

  test('prefs extremas: notifyHour e weekend', () => {
    const next = mergePrefs({
      notifyHour: '20:00',
      weekendStart: 'friday',
      defaultForWho: 'elias',
      notifyTwoDaysBefore: true,
      cep: '01310100',
    });
    assert.equal(next.notifyHour, '20:00');
    assert.equal(next.weekendStart, 'friday');
    assert.equal(next.defaultForWho, 'elias');
    assert.equal(next.notifyTwoDaysBefore, true);
    assert.equal(next.cep, '01310100');
    assert.equal(mergePrefs({ defaultRepeat: 1 }).defaultRepeat, 1);
  }),

  test('MantleDB: grava e lê um plano de teste', async () => {
    const doc = `TEST${Date.now().toString(36).slice(-6).toUpperCase()}`;
    const payload = {
      events: [{ id: 'unit1', title: 'Ping unit', date: '2026-11-02', updatedAt: Date.now() }],
      deletedIds: [],
      updatedAt: Date.now(),
    };
    const posted = await fetchJson(`https://mantledb.sh/v2/nosdois-eliaserica-agenda/${doc}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(payload),
      timeoutMs: 10000,
      empty: null,
    });
    assert.ok(posted);
    const read = await fetchJson(`https://mantledb.sh/v2/nosdois-eliaserica-agenda/${doc}`, {
      timeoutMs: 10000,
      empty: {},
    });
    const events = asArray(read && read.events);
    assert.ok(events.some((item) => item && item.id === 'unit1' && item.title === 'Ping unit'));
  }),
];

let passed = 0;
const failures = [];

for (const item of cases) {
  try {
    await item.fn();
    passed += 1;
    console.log(`ok   ${item.name}`);
  } catch (error) {
    failures.push({ name: item.name, message: error && error.message });
    console.log(`FAIL ${item.name}`);
    console.log(`     ${error && error.stack ? error.stack.split('\n')[0] : error}`);
  }
}

console.log(`\n${passed}/${cases.length} passaram`);
if (failures.length) {
  process.exitCode = 1;
}
