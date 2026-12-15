import assert from 'node:assert/strict';
import { Platform } from 'react-native';
import { __calls as notifCalls, __scheduled as notifScheduled } from './shims/expo-notifications.mjs';
import {
  addDays,
  addMonths,
  atLocal,
  dayMeta,
  daysBetween,
  expandOccurrences,
  formatLong,
  getWeekendISOs,
  nextDays,
  parseISODate,
  todayISO,
  toISODate,
  visibleItems,
  weekendPair,
} from '../src/lib/dates.js';
import { flattenSections, groupPlans } from '../src/lib/plansList.js';
import { CITIES, describeWeather, loadExtras, planTip } from '../src/lib/extras.js';
import {
  codeFromInvite,
  coupleDocId,
  coupleKeyId,
  createCoupleCode,
  formatCoupleCode,
  inviteLink,
  isStrongCode,
  normalizeCoupleCode,
  uid,
} from '../src/lib/ids.js';
import { citySlug, lookupCep } from '../src/lib/location.js';
import { emptyIdeaForDate } from '../src/lib/emptyIdeas.js';
import { buildNotificationJobs, handlePlanAction, syncNotifications } from '../src/lib/notifications.js';
import { onThisDay } from '../src/lib/memories.js';
import { NEWS, newsMessage, takeUnseenNews } from '../src/lib/changelog.js';
import { mergeDatePolls, newDatePoll, pollEventId, pollMatches } from '../src/lib/datePolls.js';
import { mergeQuiz, nextQuizQuestion, QUIZ, quizResults, quizWaiting } from '../src/lib/quiz.js';
import { formatSeenAgo, isOnline, presenceLine, shouldAnnouncePing, syncLine } from '../src/lib/presence.js';
import { explainCoupleCode, explainPairNetworkError } from '../src/lib/pairCode.js';
import { answeredHistory, QUESTION_DECKS, questionForDate, questionOfDay } from '../src/lib/dailyQuestions.js';
import { milestoneToday, resolveSeasonKey, seasonAccent, SEASON_KEYS } from '../src/lib/seasonTheme.js';
import {
  dailyStreak,
  daysUntil,
  markRemovedListItems,
  mergeAvatars,
  mergeBag,
  mergeDailyLog,
  newMilestone,
  newPhotoRef,
  nextMilestone,
  splitChunks,
} from '../src/lib/coupleBag.js';
import { freeTogetherDays } from '../src/lib/freeSlots.js';
import { GEO_MAX_REGIONS, GEO_RADIUS_M, pickGeofenceRegions } from '../src/lib/geofenceRegions.js';
import { eventsToIcs } from '../src/lib/ics.js';
import { DEFAULT_PREFS, mergePrefs, normalizeRepeat, REPEAT_OPTIONS, repeatLabel } from '../src/lib/options.js';
import { asArray, asObject, fetchJson, parseJson, runSafe, runSafeAsync } from '../src/lib/safe.js';
import { decryptState, deriveKey, encryptState } from '../src/lib/cryptoSync.js';
import {
  carryCouple,
  copyCouple,
  mergeEvent,
  mergeStates,
  mergeTombstones,
  nextPollDelay,
  patchBag,
  POLL_FAST_MS,
  POLL_IDLE_MS,
  POLL_MAX_MS,
  sameSyncState,
  TOMBSTONE_TTL_MS,
  resyncCouple,
  rotateCouple,
  saveEvent,
  stampEvent,
} from '../src/lib/sync.js';
import {
  colors,
  getScheme,
  otherPerson,
  palettes,
  people,
  personColor,
  personName,
  setScheme,
  solidOf,
  themedStyles,
  type,
} from '../src/theme/index.js';
import { resolveScheme } from '../src/theme/scheme.js';
import { isNewerVersion } from '../src/lib/version.js';

const results = [];

function test(name, fn) {
  return { name, fn };
}

/** Teste que depende de internet: offline/lento vira "skip", não FAIL. NET=0 pula todos. */
function netTest(name, fn) {
  return { name, fn, net: true };
}

function isNetworkError(error) {
  const text = `${(error && error.name) || ''} ${(error && error.message) || ''} ${(error && error.cause && error.cause.code) || ''}`;
  return /abort|fetch failed|network|ENOTFOUND|ECONNRE|ETIMEDOUT|EAI_AGAIN|http 5\d\d|http 429/i.test(text);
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

  netTest('fetchJson: 404 com empty não explode', async () => {
    const data = await fetchJson('https://brasilapi.com.br/api/cep/v2/00000000', { empty: null, timeoutMs: 8000 });
    assert.equal(data, null);
  }),

  test('código curto legado: só normaliza (casais antigos seguem lendo o doc)', () => {
    assert.equal(normalizeCoupleCode('abc-def'), 'ABC-DEF');
    assert.equal(normalizeCoupleCode('  abcdef  '), 'ABC-DEF');
    assert.equal(coupleDocId('abc-def'), 'ABCDEF');
    assert.equal(normalizeCoupleCode('xx'), 'XX');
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
    assert.match(planTip({ kind: 'rain', rainChance: 80 }), /chuva|chover/i);
    assert.match(planTip({ kind: 'sun' }), /Sol/);
    assert.equal(planTip(null), '');
    assert.match(planTip({ kind: 'sun', max: 35 }, '2026-12-14'), /calor|Sol forte/);
    assert.match(planTip({ kind: 'sun', max: 12 }, '2026-12-14'), /frio|fresquinho/i);
    assert.equal(planTip({ kind: 'rain' }, '2026-12-14'), planTip({ kind: 'rain' }, '2026-12-14'));
  }),

  test('cidade: slug e lista com litoral', () => {
    assert.equal(citySlug('São Paulo'), 'sao-paulo');
    assert.equal(citySlug('Rio de Janeiro'), 'rio-de-janeiro');
    assert.ok(CITIES.some((item) => item.coastal && item.name === 'Rio de Janeiro'));
    assert.ok(CITIES.some((item) => item.name === 'São Paulo' && !item.coastal));
  }),

  netTest('CEP válido da Paulista vira São Paulo', async () => {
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
    assert.equal(personColor('elias'), colors.lilac);
    assert.equal(personColor('erica'), colors.rose);
    assert.equal(personName('elias'), 'Elias');
    assert.equal(otherPerson('elias').name, 'Érica');
  }),

  netTest('loadExtras São Paulo: clima, feriado, lua, sol, ar, ideia', async () => {
    const extras = await loadExtras('São Paulo', { lat: -23.55, lon: -46.63, uf: 'SP' });
    assert.ok(extras.forecast && extras.forecast.days);
    const today = Object.keys(extras.forecast.days)[0];
    assert.ok(today);
    const day = extras.forecast.days[today];
    assert.ok(day.label);
    assert.ok(
      extras.holidays['2026-11-02'] || extras.holidays['2026-12-25'] || Object.keys(extras.holidays).length >= 0
    );
    assert.ok(extras.todayBr === null || extras.todayBr.moon);
    assert.ok(extras.sun === null || extras.sun.sunrise);
    assert.ok(extras.air === null || typeof extras.air.aqi === 'number');
    assert.ok(extras.dateIdea && extras.dateIdea.title);
    assert.equal(extras.waves, null);
  }),

  netTest('loadExtras Rio: ondas do litoral', async () => {
    const extras = await loadExtras('Rio de Janeiro', { lat: -22.91, lon: -43.17, uf: 'RJ' });
    assert.ok(extras.place && extras.place.coastal);
    if (extras.waves) {
      assert.ok(extras.waves.height != null);
    }
  }),

  netTest('APIs públicas respondem', async () => {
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

    const sun = await fetchJson('https://sunandmoon.app/api/sun/sao-paulo?date=2026-10-31', {
      timeoutMs: 10000,
      empty: {},
    });
    assert.ok(sun.sun && sun.sun.sunrise);
  }),

  netTest('Radar meteorológico: alertas do INMET (SP)', async () => {
    // serviço de terceiros: fora do ar, bloqueado ou resposta que não é JSON vira "skip", não FAIL
    let alerts;
    try {
      alerts = await fetchJson('https://radarmeteorologico.com.br/api/v1/alertas?uf=SP', {
        timeoutMs: 15000,
        empty: {},
      });
    } catch (error) {
      if (isNetworkError(error) || /^http \d{3}$/.test((error && error.message) || '')) return 'skip';
      throw error;
    }
    if (!alerts || typeof alerts !== 'object' || Object.keys(alerts).length === 0) return 'skip';
    assert.ok(Array.isArray(alerts.alertas) || alerts.total != null, 'formato de alertas mudou');
  }),

  netTest('MantleDB do casal responde', async () => {
    const data = await fetchJson('https://mantledb.sh/v2/nosdois-eliaserica-agenda/PING01', {
      timeoutMs: 10000,
      empty: {},
    });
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
      assert.equal(/[IO01]/.test(createCoupleCode()), false);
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
          createdBy: 'elias',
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
    assert.ok(jobs.every((job) => job.title === 'Nós Dois · Café'));
    assert.ok(jobs.some((job) => job.body === 'Chegou a hora · Elias combinou'));
    assert.ok(jobs.some((job) => job.body === 'É hoje · 20:00 · Elias combinou'));
    assert.ok(jobs.some((job) => job.body === 'Amanhã é o dia · 20:00 · Elias combinou'));
    assert.ok(jobs.some((job) => job.body === 'Daqui 2 dias · 20:00 · Elias combinou'));
    assert.ok(jobs.every((job) => job.when.getTime() > now));
  }),

  test('presença: online, visto há pouco e linha do casal', () => {
    const now = Date.now();
    assert.equal(isOnline({ lastSeenAt: now, onlineUntil: now + 10_000 }, now), true);
    assert.equal(isOnline({ lastSeenAt: now - 120_000, onlineUntil: now - 1000 }, now), false);
    assert.equal(formatSeenAgo({ lastSeenAt: now, onlineUntil: now + 10_000 }, now), 'aqui agora');
    assert.ok(/há 5 min/.test(formatSeenAgo({ lastSeenAt: now - 5 * 60_000, onlineUntil: now - 1000 }, now)));
    assert.equal(
      presenceLine(
        'elias',
        {
          elias: { lastSeenAt: now, onlineUntil: now + 10_000 },
          erica: { lastSeenAt: now, onlineUntil: now + 10_000 },
        },
        now
      ),
      'os dois aqui agora'
    );
  }),

  test('merge: presença, ping e push token não se perdem', () => {
    const merged = mergeStates(
      {
        events: [{ id: '1', title: 'a', updatedAt: 2 }],
        deletedIds: [],
        presence: { elias: { lastSeenAt: 100, onlineUntil: 200 } },
        pushTokens: { elias: { token: 'tok-e', updatedAt: 50 } },
        ping: { id: 'p1', from: 'elias', at: 50 },
        updatedAt: 2,
      },
      {
        events: [{ id: '1', title: 'a', updatedAt: 1 }],
        deletedIds: [],
        presence: { erica: { lastSeenAt: 300, onlineUntil: 400 }, elias: { lastSeenAt: 90, onlineUntil: 190 } },
        pushTokens: { erica: { token: 'tok-r', updatedAt: 80 }, elias: { token: 'tok-old', updatedAt: 10 } },
        ping: { id: 'p2', from: 'erica', at: 80 },
        updatedAt: 3,
      }
    );
    assert.equal(merged.presence.elias.lastSeenAt, 100);
    assert.equal(merged.presence.erica.lastSeenAt, 300);
    assert.equal(merged.pushTokens.elias.token, 'tok-e');
    assert.equal(merged.pushTokens.erica.token, 'tok-r');
    assert.equal(merged.ping.id, 'p2');
  }),

  test('bag: pergunta do dia, streak e merge sem perder resposta', () => {
    const ans = (text, at) => ({ text, at });
    const phoneE = {
      dailyLog: { '2026-11-26': { elias: ans('a', 1) }, '2026-11-27': { elias: ans('b', 2), erica: ans('c', 3) } },
    };
    const phoneR = { dailyLog: { '2026-11-26': { erica: ans('d', 4) }, '2026-11-27': { erica: ans('c2', 9) } } };
    const merged = mergeBag(phoneE, phoneR).dailyLog;
    assert.equal(merged['2026-11-26'].elias.text, 'a');
    assert.equal(merged['2026-11-26'].erica.text, 'd');
    assert.equal(merged['2026-11-27'].erica.text, 'c2');
    assert.deepEqual(mergeDailyLog(merged, phoneE.dailyLog), merged);
    // hoje (28) em aberto não quebra: 26 e 27 completos = 2
    assert.equal(dailyStreak(merged, '2026-11-28'), 2);
    assert.equal(dailyStreak({ ...merged, '2026-11-28': { elias: ans('x', 5), erica: ans('y', 6) } }, '2026-11-28'), 3);
    assert.equal(dailyStreak(merged, '2026-12-05'), 0);
    assert.equal(dailyStreak({}, '2026-11-28'), 0);
  }),

  test('bag: milestone, livres e ics', () => {
    const bag = mergeBag(
      { milestones: [newMilestone({ title: 'A', date: '2099-01-01' })] },
      { milestones: [newMilestone({ title: 'B', date: '2099-02-01' })] }
    );
    assert.equal(bag.milestones.length, 2);
    const next = nextMilestone(bag.milestones, '2026-11-06');
    assert.ok(next && next.date);
    assert.ok(daysUntil('2026-11-08', '2026-11-06') === 2);
    const free = freeTogetherDays([{ id: '1', date: '2026-11-06', forWho: 'ambos' }], '2026-11-06', 3);
    assert.ok(!free.includes('2026-11-06'));
    assert.ok(free.includes('2026-11-07'));
    const ics = eventsToIcs([{ id: 'x', date: '2026-11-10', title: 'Pizza', time: '20:00' }]);
    assert.ok(ics.includes('BEGIN:VEVENT'));
    assert.ok(ics.includes('Pizza'));
  }),

  test('empty idea: estável por dia e com título pra pré-preencher', () => {
    const a = emptyIdeaForDate('2026-11-06');
    const b = emptyIdeaForDate('2026-11-06');
    assert.equal(a.title, b.title);
    assert.ok(a.title && a.label && a.icon);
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
    assert.ok(jobs.every((job) => job.title === 'Nós Dois · Almoço'));
    assert.ok(jobs.every((job) => /Elias combinou/.test(job.body)));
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
    assert.equal(
      merged.events.some((item) => item.id === '2'),
      false
    );
    assert.equal(
      merged.events.some((item) => item.id === '9'),
      false
    );
    assert.ok(merged.deletedIds.includes('2'));
    assert.ok(merged.deletedIds.includes('9'));
  }),

  test('merge: remoto vazio e lixo não derruba local', () => {
    const merged = mergeStates(
      { events: [{ id: 'a', title: 'fica', updatedAt: 1 }], deletedIds: [], updatedAt: 1 },
      null
    );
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

  // grava na nuvem real do casal: só roda com NET_WRITE=1
  netTest('MantleDB: grava e lê um plano de teste', async () => {
    if (process.env.NET_WRITE !== '1') return 'skip';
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

  test('recorrência: série antiga não fica presa no passado', () => {
    const today = todayISO();
    const daily = expandOccurrences({ date: addDays(today, -400), repeat: 'daily' }, 5);
    assert.equal(daily[0], today);
    const every2 = expandOccurrences({ date: addDays(today, -401), repeat: 'every2days' }, 10);
    assert.ok(every2[0] >= today);
    assert.equal(daysBetween(addDays(today, -401), every2[0]) % 2, 0);
    const weekly = expandOccurrences({ date: addDays(today, -3000), repeat: 'weekly' }, 14);
    assert.ok(weekly.length >= 2 && weekly[0] >= today);
    assert.equal(daysBetween(addDays(today, -3000), weekly[0]) % 7, 0);
  }),

  test('recorrência: mensal dia 31 não encolhe pra 28 depois de fevereiro', () => {
    const start = `${Number(todayISO().slice(0, 4)) - 1}-01-31`;
    const monthly = expandOccurrences({ date: start, repeat: 'monthly' }, 400);
    assert.ok(monthly.length >= 10);
    const long = monthly.filter((iso) => [1, 3, 5, 7, 8, 10, 12].includes(Number(iso.slice(5, 7))));
    assert.ok(long.length >= 5);
    assert.ok(long.every((iso) => iso.endsWith('-31')));
  }),

  test('recorrência: fim de semana começando num domingo não inclui o sábado antes', () => {
    let sunday = addDays(todayISO(), 7);
    while (parseISODate(sunday).getDay() !== 0) sunday = addDays(sunday, 1);
    const dates = expandOccurrences({ date: sunday, repeat: 'weekends' }, 30);
    assert.equal(dates[0], sunday);
    assert.equal(dates[1], addDays(sunday, 6));
    assert.deepEqual(expandOccurrences({ date: '2026-13-01', repeat: 'daily' }), []);
  }),

  test('daysBetween: virada de mês, ano e sinal', () => {
    assert.equal(daysBetween('2026-10-31', '2026-11-01'), 1);
    assert.equal(daysBetween('2026-02-21', '2026-02-22'), 1);
    assert.equal(daysBetween('2026-01-01', '2027-01-01'), 365);
    assert.equal(daysBetween('2026-11-08', '2026-11-06'), -2);
  }),

  test('notificações: data quebrada não toca hoje', () => {
    const now = new Date(2026, 10, 1, 8, 0, 0, 0).getTime();
    const jobs = buildNotificationJobs([{ id: 'z', title: 'x', date: '2026-02-30', notifyOnDay: true }], now);
    assert.equal(jobs.length, 0);
  }),

  test('notificações: sync em fila não intercala cancel/schedule', async () => {
    const prevOS = Platform.OS;
    Platform.OS = 'android';
    try {
      notifCalls.length = 0;
      const date = addDays(todayISO(), 3);
      await Promise.all([
        syncNotifications([{ id: 'a', title: 'A', date, notifyOnDay: true }]),
        syncNotifications([{ id: 'b', title: 'B', date, notifyOnDay: true }]),
      ]);
      assert.deepEqual(notifCalls, ['cancel', 'schedule:Nós Dois · A', 'cancel', 'schedule:Nós Dois · B']);
    } finally {
      Platform.OS = prevOS;
    }
  }),

  test('presença: minuto não arredonda pra cima e ping velho/visto não toca', () => {
    const now = Date.now();
    assert.equal(formatSeenAgo({ lastSeenAt: now - 59.6 * 60_000 }, now), 'há 59 min');
    assert.equal(formatSeenAgo({ lastSeenAt: now - 23.6 * 3600_000 }, now), 'há 23 h');
    const ping = { id: 'p', from: 'erica', at: now - 1000 };
    assert.equal(shouldAnnouncePing(ping, 'elias', new Set(), now), true);
    assert.equal(shouldAnnouncePing(ping, 'erica', new Set(), now), false);
    assert.equal(shouldAnnouncePing(ping, 'elias', new Set(['p']), now), false);
    assert.equal(shouldAnnouncePing({ ...ping, at: now - 2 * 86400_000 }, 'elias', new Set(), now), false);
    assert.equal(shouldAnnouncePing(null, 'elias', new Set(), now), false);
  }),

  test('pairCode: valida código e timeout vira "sem internet"', () => {
    assert.equal(explainCoupleCode('').ok, false);
    assert.match(explainCoupleCode('abc').message, /faltam 23/);
    assert.equal(explainCoupleCode('abc-def-g').ok, false);
    const legacy = explainCoupleCode(' abc def ');
    assert.equal(legacy.ok, false);
    assert.match(legacy.message, /código antigo/);
    const strong = createCoupleCode();
    assert.deepEqual(explainCoupleCode(inviteLink(strong)), { ok: true, code: strong, message: '' });
    assert.match(explainPairNetworkError({ message: 'This operation was aborted' }, 'Érica'), /Sem internet/);
    assert.match(explainPairNetworkError({ message: 'Network request failed' }), /Sem internet/);
    assert.match(explainPairNetworkError(null, 'Érica'), /Érica/);
  }),

  test('livres: plano semanal "ambos" ocupa as semanas seguintes', () => {
    const today = todayISO();
    const free = freeTogetherDays([{ id: 'w', date: today, forWho: 'ambos', repeat: 'weekly' }], today, 15);
    assert.ok(!free.includes(today));
    assert.ok(!free.includes(addDays(today, 7)));
    assert.ok(!free.includes(addDays(today, 14)));
    assert.ok(free.includes(addDays(today, 1)));
    const solo = freeTogetherDays([{ id: 's', date: today, forWho: 'elias', repeat: 'daily' }], today, 3);
    assert.equal(solo.length, 3);
  }),

  test('ics: escapa texto, DTSTAMP e RRULE', () => {
    const ics = eventsToIcs(
      [
        { id: 'x', date: '2026-11-10', title: 'Pizza, vinho; filme', notes: 'linha1\nlinha2', repeat: 'weekly' },
        { id: 'y', date: '2026-11-11', title: 'Só uma vez', time: '9:05' },
        { id: 'z', date: 'lixo', title: 'fora' },
      ],
      'Nós Dois',
      new Date(Date.UTC(2026, 10, 1, 12, 0, 0))
    );
    assert.ok(ics.includes('SUMMARY:Pizza\\, vinho\\; filme'));
    assert.ok(ics.includes('DESCRIPTION:linha1\\nlinha2'));
    assert.ok(ics.includes('RRULE:FREQ=WEEKLY'));
    assert.ok(ics.includes('DTSTAMP:20261101T120000Z'));
    assert.ok(ics.includes('DTSTART:20261111T090500'));
    assert.equal(ics.split('BEGIN:VEVENT').length - 1, 2);
    assert.equal(ics.split('RRULE').length - 1, 1);
  }),

  test('pergunta do dia: 10 dias seguidos, 10 perguntas', () => {
    const seen = new Set(Array.from({ length: 10 }, (_, i) => questionForDate(addDays('2026-11-01', i))));
    assert.equal(seen.size, 10);
    assert.equal(questionForDate('x'), questionForDate(null));
  }),

  test('estação: hemisfério sul', () => {
    assert.equal(seasonAccent('auto', new Date(2026, 0, 10)).label, 'verão');
    assert.equal(seasonAccent('auto', new Date(2026, 6, 10)).label, 'inverno');
    assert.equal(seasonAccent('anniversary').label, 'nosso dia');
  }),

  test('estação: cada uma tem cor própria (topo, fundo e marca-texto), no claro e no escuro', () => {
    const keys = SEASON_KEYS.filter((k) => k !== 'auto');
    try {
      for (const scheme of ['light', 'dark']) {
        setScheme(scheme);
        const sigs = keys.map((k) => JSON.stringify(seasonAccent(k).hero));
        assert.equal(new Set(sigs).size, keys.length, `topos repetidos no ${scheme}`);
        const marks = keys.map((k) => seasonAccent(k).mark);
        assert.equal(new Set(marks).size, keys.length, `marca-texto repetido no ${scheme}`);
        keys.forEach((k) => assert.equal(seasonAccent(k).blobs.length, 3));
      }
    } finally {
      setScheme('light');
    }
  }),

  test('estação: "nosso dia" entra sozinho no dia de um marco', () => {
    const date = new Date(2027, 2, 14, 10);
    const love = [{ id: 'a', title: 'Namoro', date: '2024-03-14', kind: 'love' }];
    assert.equal(resolveSeasonKey('auto', date, love), 'anniversary');
    assert.equal(milestoneToday(love, date).title, 'Namoro');
    // data exata de um marco qualquer também vale
    assert.equal(
      resolveSeasonKey('auto', date, [{ title: 'Viagem', date: '2027-03-14', kind: 'trip' }]),
      'anniversary'
    );
    // marco de outro tipo não repete todo ano; apagado não conta
    assert.equal(resolveSeasonKey('auto', date, [{ title: 'Viagem', date: '2025-03-14', kind: 'trip' }]), 'autumn');
    assert.equal(resolveSeasonKey('auto', date, [{ ...love[0], deleted: true }]), 'autumn');
    // escolha manual vence o automático
    assert.equal(resolveSeasonKey('winter', date, love), 'winter');
  }),

  test('VT-01: automático escurece das 19h às 6h', () => {
    assert.equal(resolveScheme('auto', new Date(2026, 11, 14, 18, 59)), 'light');
    assert.equal(resolveScheme('auto', new Date(2026, 11, 14, 19, 0)), 'dark');
    assert.equal(resolveScheme('auto', new Date(2026, 11, 15, 5, 59)), 'dark');
    assert.equal(resolveScheme('auto', new Date(2026, 11, 15, 6, 0)), 'light');
    assert.equal(resolveScheme('dark', new Date(2026, 11, 14, 12)), 'dark');
    assert.equal(resolveScheme('light', new Date(2026, 11, 14, 23)), 'light');
    assert.equal(resolveScheme('qualquer', new Date(2026, 11, 14, 12)), 'light');
  }),

  test('PL-01: Nossos planos — filtros, mês, busca sem acento e ordem estável', () => {
    const ev = (id, date, title, extra = {}) => ({ id, date, title, ...extra });
    const list = [
      ev('a', '2026-12-20', 'Jantar japonês', { time: '20:00' }),
      ev('b', '2026-11-02', 'Cinema', { place: 'Shopping São Paulo' }),
      ev('c', '2026-12-14', 'Hoje é dia'),
      ev('d', '2027-01-05', 'Viagem'),
      ev('e', '2026-12-20', 'Café', { time: '09:00' }),
      { id: 'x' },
      null,
    ];
    const today = '2026-12-14';
    const up = groupPlans(list, { filter: 'upcoming', today });
    assert.deepEqual(
      up.map((s) => [s.key, s.data.map((e) => e.id)]),
      [
        ['2026-12', ['c', 'e', 'a']],
        ['2027-01', ['d']],
      ]
    );
    assert.equal(up[0].title, 'dezembro de 2026');
    const past = groupPlans(list, { filter: 'past', today });
    assert.deepEqual(
      past.map((s) => s.data.map((e) => e.id)),
      [['b']]
    );
    const all = groupPlans(list, { filter: 'all', today });
    assert.deepEqual(
      all.map((s) => s.key),
      ['2027-01', '2026-12', '2026-11']
    );
    assert.deepEqual(
      groupPlans(list, { filter: 'all', today, query: 'JANTAR' })[0].data.map((e) => e.id),
      ['a']
    );
    assert.deepEqual(
      groupPlans(list, { filter: 'all', today, query: 'sao paulo' })[0].data.map((e) => e.id),
      ['b']
    );
    assert.deepEqual(groupPlans(null, { today }), []);
    const rows = flattenSections(up);
    assert.deepEqual(
      rows.map((r) => r.type),
      ['header', 'item', 'item', 'item', 'header', 'item']
    );
    assert.equal(new Set(rows.map((r) => r.key)).size, rows.length);
  }),

  test('VT-01: cores, texto e estilos acompanham o tema ativo', () => {
    const sheet = themedStyles(() => ({ box: { backgroundColor: colors.bg, color: type.body.color } }));
    try {
      setScheme('light');
      assert.equal(sheet.box.backgroundColor, palettes.light.bg);
      assert.equal(sheet.box.color, palettes.light.ink);
      setScheme('dark');
      assert.equal(getScheme(), 'dark');
      assert.equal(colors.ink, palettes.dark.ink);
      assert.equal(sheet.box.backgroundColor, palettes.dark.bg);
      assert.equal(sheet.box.color, palettes.dark.ink);
      assert.deepEqual(Object.keys({ ...sheet }), ['box']);
      // cor de cada pessoa é a mesma nos dois temas; fundo sólido continua com texto branco AA
      assert.equal(people.elias.color, colors.lilac);
      assert.equal(solidOf(colors.teal), palettes.dark.tealSolid);
      assert.equal(solidOf(colors.roseDark), palettes.dark.roseSolid);
    } finally {
      setScheme('light');
    }
    assert.deepEqual(Object.keys(palettes.dark).sort(), Object.keys(palettes.light).sort());
  }),

  test('VT-01: contraste AA nos dois temas (texto, destaques, botões e topo de cada estação)', () => {
    const lum = (hex) => {
      const n = hex.replace('#', '');
      const [r, g, b] = [0, 2, 4].map((i) => parseInt(n.slice(i, i + 2), 16) / 255);
      const f = (c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
      return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
    };
    const ratio = (a, b) => {
      const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
      return (x + 0.05) / (y + 0.05);
    };
    const bad = [];
    const need = (fg, bg, min, why) => {
      const r = ratio(fg, bg);
      if (r < min) bad.push(`${why}: ${fg} sobre ${bg} = ${r.toFixed(2)}`);
    };
    try {
      for (const scheme of ['light', 'dark']) {
        setScheme(scheme);
        const p = palettes[scheme];
        const papers = ['bg', 'card', 'soft', 'blush', 'peach', 'mist', 'lilacSoft', 'okSoft', 'alertSoft', 'warnSoft'];
        papers.forEach((bg) => need(p.ink, p[bg], 7, `${scheme} ink/${bg}`));
        ['bg', 'card', 'soft'].forEach((bg) => need(p.muted, p[bg], 4.5, `${scheme} muted/${bg}`));
        ['roseDark', 'lilacDark', 'teal', 'goldDark', 'warnInk', 'danger'].forEach((fg) =>
          ['bg', 'card'].forEach((bg) => need(p[fg], p[bg], 4.5, `${scheme} ${fg}/${bg}`))
        );
        need(p.roseDark, p.blush, 4.5, `${scheme} roseDark/blush`);
        need(p.teal, p.okSoft, 4.5, `${scheme} teal/okSoft`);
        need(p.warnInk, p.warnSoft, 4.5, `${scheme} warnInk/warnSoft`);
        need(p.danger, p.alertSoft, 4.5, `${scheme} danger/alertSoft`);
        ['roseSolid', 'lilacSolid', 'goldSolid', 'tealSolid', 'dangerSolid'].forEach((bg) =>
          need(p.white, p[bg], 4.5, `${scheme} branco/${bg}`)
        );
        ['rose', 'gold', 'lilac'].forEach((bg) => need(p.onPop, p[bg], 4.5, `${scheme} onPop/${bg}`));
        need(p.inkOn, p.ink, 7, `${scheme} inkOn/ink`);
        need(p.gold, p.codeBg, 7, `${scheme} código`);
        SEASON_KEYS.filter((k) => k !== 'auto').forEach((k) =>
          seasonAccent(k).hero.forEach((c) => need(p.ink, c, 4.5, `${scheme} topo ${k}`))
        );
      }
    } finally {
      setScheme('light');
    }
    assert.equal(bad.length, 0, bad.join('\n'));
  }),

  test('bag: item apagado não ressuscita com a cópia velha do outro', () => {
    const m = newMilestone({ title: 'A', date: '2099-01-01' });
    const deleted = { ...m, deleted: true, updatedAt: m.updatedAt + 10 };
    const afterDelete = mergeBag({ milestones: [m] }, { milestones: [deleted] });
    assert.equal(afterDelete.milestones.length, 0);
    assert.ok(afterDelete.deletedIds.includes(m.id));
    const stale = mergeBag(afterDelete, { milestones: [m] });
    assert.equal(stale.milestones.length, 0);
  }),

  test('bag: foto de perfil por pessoa, mais nova vence e remoção não ressuscita', () => {
    const old = { photoId: 'v1', updatedAt: 10 };
    const next = { photoId: 'v2', updatedAt: 20 };
    const gone = { photoId: null, updatedAt: 30 };
    assert.deepEqual(mergeBag({ avatars: { elias: old } }, { avatars: { elias: next } }).avatars.elias, next);
    assert.deepEqual(mergeBag({ avatars: { elias: next } }, { avatars: { elias: old } }).avatars.elias, next);
    // pessoas independentes: o celular da Érica não derruba a foto do Elias
    const both = mergeBag({ avatars: { elias: next } }, { avatars: { erica: old } });
    assert.equal(both.avatars.elias.photoId, 'v2');
    assert.equal(both.avatars.erica.photoId, 'v1');
    // remoção propaga e a cópia velha não volta
    const removed = mergeBag({ avatars: { elias: next } }, { avatars: { elias: gone } });
    assert.deepEqual(removed.avatars.elias, gone);
    assert.deepEqual(mergeBag(removed, { avatars: { elias: next } }).avatars.elias, gone);
    // bag antigo (sem avatars) e lixo não quebram
    assert.deepEqual(mergeBag({}, { milestones: [] }).avatars, { elias: null, erica: null });
    assert.deepEqual(mergeAvatars({ elias: 'x', erica: { photoId: 5, updatedAt: 1 } }, null), {
      elias: null,
      erica: { photoId: null, updatedAt: 1 },
    });
  }),

  test('bag: fotos adicionadas nos dois celulares se juntam e a remoção vira lápide', () => {
    const a = newPhotoRef({ id: 'pa', eventId: 'e1', by: 'elias', n: 2 });
    const b = newPhotoRef({ id: 'pb', eventId: 'e1', by: 'erica' });
    const merged = mergeBag({ photos: [a] }, { photos: [b] });
    assert.deepEqual(merged.photos.map((p) => p.id).sort(), ['pa', 'pb']);
    assert.deepEqual(
      mergeBag({ photos: [b] }, { photos: [a] })
        .photos.map((p) => p.id)
        .sort(),
      ['pa', 'pb']
    );
    // bag antigo (sem photos) de um celular sem a feature não derruba as fotos do outro
    assert.equal(mergeBag({ milestones: [] }, merged).photos.length, 2);
    const gone = mergeBag(merged, { photos: [{ ...a, deleted: true, updatedAt: a.updatedAt + 5 }] });
    assert.deepEqual(
      gone.photos.map((p) => p.id),
      ['pb']
    );
    assert.equal(mergeBag(gone, { photos: [a] }).photos.length, 1);
  }),

  test('fotos: splitChunks fatia em pedaços ≤ limite sem perder bytes', () => {
    const bytes = new Uint8Array(100000).map((_, i) => i % 251);
    const parts = splitChunks(bytes);
    assert.equal(parts.length, 3);
    assert.ok(parts.every((p) => p.length <= 40000));
    assert.deepEqual(Uint8Array.from(parts.flatMap((p) => [...p])), bytes);
  }),

  test('bag: itens de lista adicionados nos dois celulares se juntam por id', () => {
    const base = { id: 'L', title: 'Mercado', items: [{ id: 'i0', text: 'pão', updatedAt: 1 }], updatedAt: 1 };
    const phoneA = { ...base, updatedAt: 5, items: [...base.items, { id: 'iA', text: 'café', updatedAt: 5 }] };
    const phoneB = { ...base, updatedAt: 6, items: [...base.items, { id: 'iB', text: 'leite', updatedAt: 6 }] };
    const merged = mergeBag({ lists: [phoneA] }, { lists: [phoneB] });
    assert.deepEqual(merged.lists[0].items.map((i) => i.id).sort(), ['i0', 'iA', 'iB']);
    const toggled = {
      ...phoneA,
      items: phoneA.items.map((i) => (i.id === 'i0' ? { ...i, done: true, updatedAt: 9 } : i)),
    };
    const again = mergeBag(merged, { lists: [toggled] });
    assert.equal(again.lists[0].items.find((i) => i.id === 'i0').done, true);
  }),

  test('bag: "limpar feitos" vira lápide e o item não volta', () => {
    const list = {
      id: 'L',
      items: [
        { id: 'a', done: true, updatedAt: 1 },
        { id: 'b', done: false, updatedAt: 1 },
      ],
      updatedAt: 1,
    };
    const prev = mergeBag({ lists: [list] }, null);
    const next = { ...prev, lists: [{ ...list, updatedAt: 2, items: list.items.filter((i) => !i.done) }] };
    const saved = mergeBag(prev, markRemovedListItems(prev, next));
    assert.deepEqual(
      saved.lists[0].items.map((i) => i.id),
      ['b']
    );
    const stale = mergeBag(saved, { lists: [list] });
    assert.deepEqual(
      stale.lists[0].items.map((i) => i.id),
      ['b']
    );
  }),

  test('merge: ordem estável nos dois sentidos (sem regravar a cada pull)', () => {
    const a = {
      events: [
        { id: 'b', date: '2026-11-01', updatedAt: 1 },
        { id: 'a', date: '2026-11-01', updatedAt: 1 },
      ],
    };
    const b = { events: [{ id: 'c', date: '2026-11-01', updatedAt: 1 }] };
    const ids = (s) => s.events.map((e) => e.id).join(',');
    assert.equal(ids(mergeStates(a, b)), ids(mergeStates(b, a)));
  }),

  test('sync: pull lento não apaga plano salvo no meio e save não pisa na nuvem', async () => {
    const realFetch = globalThis.fetch;
    const docs = new Map();
    let posts = 0;
    let hold = null;
    let garbage = false;
    globalThis.fetch = async (url, opts = {}) => {
      const id = String(url).split('/').pop();
      if (opts.method === 'POST') {
        posts += 1;
        docs.set(id, opts.body);
        return { status: 200, ok: true, text: async () => '{}' };
      }
      const snapshot = docs.get(id);
      if (hold) await hold;
      if (garbage) return { status: 200, ok: true, text: async () => '<html>erro</html>' };
      if (!snapshot) return { status: 404, ok: false, text: async () => '' };
      return { status: 200, ok: true, text: async () => snapshot };
    };
    const remoteIds = async (code) => {
      const id = code.replace('-', '');
      const state = decryptState(await deriveKey(id), JSON.parse(docs.get(id)));
      return state.events.map((e) => e.id).sort();
    };
    try {
      const code = 'RAC-EAA';
      let release;
      hold = new Promise((resolve) => {
        release = resolve;
      });
      const slow = resyncCouple(code);
      await new Promise((resolve) => setTimeout(resolve, 0));
      hold = null;
      await saveEvent(code, { id: 'e1', title: 'Café', date: '2026-11-02', updatedAt: 5 });
      release();
      await slow;
      const after = await resyncCouple(code);
      assert.ok(after.events.some((e) => e.id === 'e1'));
      assert.deepEqual(await remoteIds(code), ['e1']);

      const key = await deriveKey('RACEAA');
      const partner = decryptState(key, JSON.parse(docs.get('RACEAA')));
      partner.events.push({ id: 'p1', title: 'Do outro', date: '2026-11-03', updatedAt: 6 });
      docs.set('RACEAA', JSON.stringify(encryptState(key, partner)));
      await saveEvent(code, { id: 'e2', title: 'Meu', date: '2026-11-04', updatedAt: 7 });
      assert.deepEqual(await remoteIds(code), ['e1', 'e2', 'p1']);

      garbage = true;
      const before = posts;
      const offline = await resyncCouple(code);
      assert.equal(posts, before);
      assert.equal(offline.events.length, 3);
      garbage = false;

      await patchBag(code, (prev) => ({ ...prev, milestones: [newMilestone({ title: 'Nós', date: '2020-01-01' })] }));
      const next = await copyCouple(code, 'NEW-CAA');
      assert.equal(next.bag.milestones.length, 1);
      assert.equal(decryptState(await deriveKey('NEWCAA'), JSON.parse(docs.get('NEWCAA'))).bag.milestones.length, 1);
    } finally {
      globalThis.fetch = realFetch;
    }
  }),
  test('SY-04: lista em ordem diferente nos dois celulares não regrava a nuvem para sempre', () => {
    const run = (a, b) => {
      let remote = { events: [], deletedIds: [] };
      let posts = 0;
      const devices = [a, b];
      for (let round = 0; round < 10; round += 1) {
        for (let i = 0; i < 2; i += 1) {
          devices[i] = mergeStates(devices[i], remote);
          if (!sameSyncState(devices[i], remote)) {
            remote = JSON.parse(JSON.stringify(devices[i]));
            posts += 1;
          }
        }
      }
      return posts;
    };
    // cada um apagou uma coisa offline
    assert.ok(run({ events: [], deletedIds: ['x'] }, { events: [], deletedIds: ['y'] }) <= 2);
    // cada um adicionou um desejo offline
    const wish = (id) => ({ events: [], deletedIds: [], bag: { wishlist: [{ id, title: id, updatedAt: 1 }] } });
    assert.ok(run(wish('w1'), wish('w2')) <= 2);
    // mudança de verdade ainda sobe
    assert.equal(sameSyncState({ events: [{ id: 'a', title: '1' }] }, { events: [{ id: 'a', title: '2' }] }), false);
  }),

  test('SY-04: lápide vale 90 dias, não some depois de 80 exclusões', () => {
    const now = Date.UTC(2026, 11, 4);
    const day = 24 * 60 * 60 * 1000;
    const tombstones = {};
    for (let i = 0; i < 120; i += 1) tombstones[`e${i}`] = now - i * 60_000;
    const mine = { events: [], deletedIds: [], tombstones };
    // celular que ficou dias offline ainda tem o 1º plano apagado
    const stale = { events: [{ id: 'e119', title: 'apagado faz tempo', updatedAt: 1 }], deletedIds: [] };
    const merged = mergeStates(mine, stale, now);
    assert.equal(merged.events.length, 0, 'não ressuscita');
    assert.equal(Object.keys(merged.tombstones).length, 120);
    assert.deepEqual(merged.deletedIds, [...merged.deletedIds].sort(), 'ordem fixa');

    const old = mergeTombstones({ tombstones: { a: now - 89 * day, b: now - 91 * day } }, null, now);
    assert.deepEqual(Object.keys(old), ['a'], 'vence depois de 90 dias');
    assert.ok(TOMBSTONE_TTL_MS === 90 * day);
  }),

  test('SY-04: deletedIds da versão antiga ganha data uma vez e a mais antiga vence', () => {
    const t0 = 1_000_000;
    const legacy = mergeTombstones({ deletedIds: ['x'] }, { deletedIds: ['x', 'y'] }, t0);
    assert.deepEqual(legacy, { x: t0, y: t0 });
    // versão antiga regravou só deletedIds: a data que já conhecemos não é renovada
    const again = mergeTombstones({ tombstones: legacy }, { deletedIds: ['x', 'y'] }, t0 + 5000);
    assert.deepEqual(again, { x: t0, y: t0 });
    // mesma lápide com datas diferentes nos dois: os dois ficam com a menor
    assert.deepEqual(mergeTombstones({ tombstones: { z: 5 + t0 } }, { tombstones: { z: 3 + t0 } }, t0), { z: 3 + t0 });
  }),

  test('SY-05: polling rápido depois de mudança, lento parado, backoff offline', () => {
    assert.equal(nextPollDelay({ status: 'online', sinceActivity: 1000 }), POLL_FAST_MS);
    assert.equal(nextPollDelay({ status: 'online', sinceActivity: 120_000 }), POLL_IDLE_MS);
    assert.equal(nextPollDelay({ status: 'offline', failures: 1 }), 8000);
    assert.equal(nextPollDelay({ status: 'offline', failures: 2 }), 16000);
    assert.equal(nextPollDelay({ status: 'error', failures: 9 }), POLL_MAX_MS);
    assert.equal(nextPollDelay({ status: 'moved' }), POLL_MAX_MS);
  }),

  test('QA-01: crypto ida e volta, chave errada e adulteração falham (curto e forte)', async () => {
    const state = { events: [{ id: 'a', title: 'jantar ❤ à luz de vela' }], deletedIds: [], bag: {} };
    for (const code of ['ABC-234', createCoupleCode()]) {
      const key = await deriveKey(coupleKeyId(code));
      assert.equal(await deriveKey(coupleKeyId(code)), key, 'cache');
      const env = encryptState(key, state);
      assert.equal(env.v, 2);
      assert.ok(!JSON.stringify(env).includes('jantar'), 'sem texto puro');
      assert.deepEqual(decryptState(key, env), state);
      assert.notEqual(encryptState(key, state).enc, env.enc, 'nonce novo a cada escrita');
      const wrong = await deriveKey(coupleKeyId(code) + 'X');
      assert.throws(() => decryptState(wrong, env));
      const flip = env.enc.slice(0, 40) + (env.enc[40] === 'A' ? 'B' : 'A') + env.enc.slice(41);
      assert.throws(() => decryptState(key, { v: 2, enc: flip }));
    }
  }),

  test('ME-02: neste dia pega planos únicos e datas de anos anteriores', () => {
    const list = onThisDay(
      [
        { id: 'a', title: 'Primeiro jantar', date: '2024-11-29' },
        { id: 'b', title: 'Cinema', date: '2025-11-29', repeat: 'once' },
        { id: 'c', title: 'Toda semana', date: '2023-11-29', repeat: 'weekly' },
        { id: 'd', title: 'Hoje', date: '2026-11-29' },
        { id: 'e', title: 'Rascunho', date: '2025-11-29', privateDraft: true },
        { id: 'f', title: 'Outro dia', date: '2025-11-28' },
      ],
      [
        { id: 'm', title: 'Namoro', date: '2022-11-29' },
        { id: 'x', title: 'quebrada', date: '2022-13-29' },
      ],
      '2026-11-29'
    );
    assert.deepEqual(
      list.map((m) => [m.id, m.yearsAgo]),
      [
        ['b', 1],
        ['a', 2],
        ['m', 4],
      ]
    );
    assert.deepEqual(onThisDay(null, undefined, '2026-01-01'), []);
  }),

  test('JO-01: decks, pergunta fixa depois da 1ª resposta, histórico só com os dois e merge do deck', () => {
    assert.equal(questionForDate('2026-03-01'), questionForDate('2026-03-01', 'leves'), 'leves = deck da 1.0');
    assert.ok(QUESTION_DECKS.futuro.questions.includes(questionForDate('2026-03-01', 'futuro')));
    assert.equal(questionForDate('2026-03-01', 'inexistente'), questionForDate('2026-03-01'));
    const day = { erica: { text: 'oi', at: 1, q: 'Pergunta X?' } };
    assert.equal(questionOfDay(day, '2026-03-01', 'futuro'), 'Pergunta X?');
    assert.equal(questionOfDay({}, '2026-03-01', 'futuro'), questionForDate('2026-03-01', 'futuro'));
    const log = {
      '2026-02-27': { elias: { text: 'a', q: 'Q1' }, erica: { text: 'b' } },
      '2026-02-28': { elias: { text: 'só eu' } },
      '2026-03-01': { elias: { text: 'hoje' }, erica: { text: 'hoje2' } },
    };
    assert.deepEqual(answeredHistory(log, '2026-03-01'), [{ date: '2026-02-27', q: 'Q1', elias: 'a', erica: 'b' }]);
    const a = { qDeck: { id: 'futuro', updatedAt: 5 } };
    const b = { qDeck: { id: 'memorias', updatedAt: 9 } };
    assert.equal(mergeBag(a, b).qDeck.id, 'memorias');
    assert.equal(mergeBag(b, a).qDeck.id, 'memorias');
    assert.equal(mergeBag(a, {}).qDeck.id, 'futuro', 'bag sem qDeck (1.0) não apaga a escolha');
    assert.equal(mergeBag({}, a).qDeck.id, 'futuro');
    // resposta com q sobrevive ao merge
    const m = mergeBag({ dailyLog: { d: { elias: { text: 'x', at: 2, q: 'Q' } } } }, { dailyLog: { d: {} } });
    assert.equal(m.dailyLog.d.elias.q, 'Q');
  }),

  test('JO-02: quiz — merge por pessoa não perde resposta, revela só com os dois', () => {
    const id = QUIZ[0].id;
    const e = { [id]: { elias: { self: 0, guess: 1, at: 10 } } };
    const r = { [id]: { erica: { self: 1, guess: 2, at: 11 } } };
    const m = mergeBag({ quiz: e }, { quiz: r }).quiz;
    assert.deepEqual(m[id], { elias: e[id].elias, erica: r[id].erica });
    assert.deepEqual(mergeQuiz(r, e), mergeQuiz(e, r));
    assert.deepEqual(mergeBag({ quiz: e }, {}).quiz, e, 'bag da 1.0 sem quiz não apaga');
    const newer = { [id]: { elias: { self: 3, guess: 3, at: 20 } } };
    assert.equal(mergeQuiz(newer, e)[id].elias.self, 3);
    assert.equal(quizResults(e, 'elias', 'erica').length, 0, 'sem o outro não revela');
    assert.equal(quizWaiting(e, 'elias', 'erica'), 1);
    const res = quizResults(m, 'elias', 'erica');
    assert.equal(res.length, 1);
    assert.equal(res[0].iGotIt, true, 'Elias chutou 1, Érica respondeu 1');
    assert.equal(res[0].theyGotIt, false);
    assert.equal(nextQuizQuestion(m, 'elias').id, QUIZ[1].id);
    assert.equal(nextQuizQuestion(null, 'erica').id, QUIZ[0].id);
  }),

  test('AG-01: votação de datas — votos dos dois se juntam, fechar não reabre, apagar não ressuscita', () => {
    const poll = newDatePoll({
      title: 'Cinema',
      by: 'elias',
      options: [{ date: '2026-12-05', time: '19:30' }, { date: '2026-12-06' }, { date: 'lixo' }],
    });
    assert.equal(poll.options.length, 2, 'data inválida fica de fora');
    const [o1, o2] = poll.options;
    const phoneE = { ...poll, votes: { elias: { picks: { [o1.id]: true }, at: 10 } } };
    const phoneR = { ...poll, votes: { erica: { picks: { [o1.id]: true, [o2.id]: true }, at: 11 } } };
    const m1 = mergeBag({ datePolls: [phoneE] }, { datePolls: [phoneR] }).datePolls;
    const m2 = mergeBag({ datePolls: [phoneR] }, { datePolls: [phoneE] }).datePolls;
    assert.deepEqual(m1, m2, 'comutativo');
    assert.ok(m1[0].votes.elias && m1[0].votes.erica, 'nenhum voto perdido');
    assert.deepEqual(
      pollMatches(m1[0]).map((o) => o.id),
      [o1.id]
    );
    const closed = { ...m1[0], closed: { optionId: o1.id, by: 'erica', at: 20 } };
    const stale = { ...m1[0], votes: { ...m1[0].votes, elias: { picks: {}, at: 30 } } };
    const m3 = mergeDatePolls([closed], [stale])[0];
    assert.equal(m3.closed.optionId, o1.id, 'cópia velha sem closed não reabre');
    assert.deepEqual(m3.votes.elias.picks, {}, 'voto mais novo vale');
    assert.equal(pollEventId(poll), `poll-${poll.id}`, 'fechar nos dois = mesmo plano');
    const gone = mergeBag({ datePolls: [{ ...poll, deleted: true, updatedAt: 99 }] }, { datePolls: [poll] });
    assert.equal(gone.datePolls.length, 0);
    assert.ok(gone.deletedIds.includes(poll.id));
    assert.equal(mergeBag(gone, { datePolls: [poll] }).datePolls.length, 0, 'lápide segura');
    assert.equal(mergeBag({ datePolls: [poll] }, {}).datePolls.length, 1, 'bag da 1.0 não apaga');
  }),

  test('LE-01/LE-02: aviso de sair antes do trajeto; Adiar reagenda 10 min e Feito só dispensa', async () => {
    const date = addDays(todayISO(), 3);
    const jobs = buildNotificationJobs([{ id: 'l', title: 'Show', date, time: '20:00', leaveMin: 45 }], 0);
    const leave = jobs.find((j) => j.kind === 'leave');
    assert.ok(leave, 'tem aviso de sair');
    assert.equal(leave.when.getTime(), atLocal(date, '20:00').getTime() - 45 * 60000);
    assert.match(leave.body, /Hora de sair · ~45 min/);
    assert.equal(leave.eventId, 'l');
    assert.ok(!buildNotificationJobs([{ id: 'x', title: 'a', date, leaveMin: 30 }], 0).some((j) => j.kind === 'leave'));
    const notification = {
      request: { identifier: 'n1', content: { title: 'Nós Dois · Show', body: 'É hoje', data: { eventId: 'l' } } },
    };
    notifScheduled.length = 0;
    assert.equal(await handlePlanAction({ actionIdentifier: 'done', notification }), 'done');
    assert.equal(notifScheduled.length, 0);
    assert.equal(await handlePlanAction({ actionIdentifier: 'snooze', notification }), 'snooze');
    assert.equal(notifScheduled[0].trigger.seconds, 600);
    assert.equal(notifScheduled[0].content.categoryIdentifier, 'plan');
    assert.match(notifScheduled[0].content.body, /adiado$/);
    assert.equal(await handlePlanAction({ actionIdentifier: 'default', notification }), null);
  }),

  test('DI-01: novidades aparecem uma vez por versão', async () => {
    assert.equal(await takeUnseenNews({ id: 'teste-1', items: [] }), true);
    assert.equal(await takeUnseenNews({ id: 'teste-1', items: [] }), false);
    assert.equal(await takeUnseenNews({ id: 'teste-2', items: [] }), true);
    assert.ok(newsMessage(NEWS).startsWith('• '));
  }),

  test('SY-01: merge por campo — título de um e hora do outro sobrevivem; 1.0 continua LWW', () => {
    const base = stampEvent(null, { id: 'f', title: 'Jantar', time: '19:00', notes: '' }, 100);
    const a = stampEvent(base, { ...base, title: 'Jantar japonês' }, 200);
    const b = stampEvent(base, { ...base, time: '20:30' }, 300);
    for (const m of [mergeEvent(a, b), mergeEvent(b, a)]) {
      assert.equal(m.title, 'Jantar japonês');
      assert.equal(m.time, '20:30');
      assert.equal(m.updatedAt, 300);
    }
    assert.deepEqual(mergeEvent(a, b), mergeEvent(b, a), 'comutativo');
    assert.deepEqual(mergeEvent(mergeEvent(a, b), b), mergeEvent(a, b), 'idempotente');
    // mesmo campo nos dois: o mais novo ganha
    const c = stampEvent(base, { ...base, title: 'Pizza' }, 250);
    assert.equal(mergeEvent(a, c).title, 'Pizza');
    // celular na 1.0 grava { ...item, ...payload } com fieldAt velho: vale inteiro no updatedAt dele
    const legacy = { ...a, title: 'Do celular velho', time: '18:00', updatedAt: 400 };
    const m = mergeEvent(b, legacy);
    assert.equal(m.title, 'Do celular velho');
    assert.equal(m.time, '18:00');
    // eventos antigos sem fieldAt: igual ao LWW de antes
    const o1 = { id: 'o', title: 'velho', updatedAt: 1 };
    const o2 = { id: 'o', title: 'novo', updatedAt: 2 };
    assert.equal(mergeEvent(o1, o2).title, 'novo');
    assert.equal(mergeEvent(o2, o1).title, 'novo');
    const st = mergeStates({ events: [a] }, { events: [b] });
    assert.equal(st.events[0].title, 'Jantar japonês');
    assert.equal(st.events[0].time, '20:30');
  }),

  test('SY-02: frase do sync por estado', () => {
    const now = 1_000_000;
    assert.equal(syncLine('sending', 0, now), 'conectando…');
    assert.equal(syncLine('sending', now - 1, now), 'enviando…');
    assert.equal(syncLine('online', now - 3000, now), 'sincronizado agora');
    assert.equal(syncLine('online', now - 42_000, now), 'sincronizado há 42s');
    assert.equal(syncLine('online', now - 130_000, now), 'sincronizado há 2 min');
    assert.match(syncLine('offline', now, now), /sem internet/);
    assert.match(syncLine('error', now, now), /nuvem/);
    assert.match(syncLine('moved', now, now), /código mudou/);
  }),

  test('PR-01: código forte — 130 bits, docId não entrega a chave, convite ida e volta', () => {
    const seen = new Set();
    for (let i = 0; i < 30; i += 1) {
      const c = createCoupleCode();
      assert.match(c, /^[A-Z2-9]{26}$/);
      seen.add(c);
    }
    assert.equal(seen.size, 30, 'sem repetição');
    const code = createCoupleCode();
    assert.ok(isStrongCode(code) && !isStrongCode('ABC-DEF'));
    const id = coupleDocId(code);
    assert.match(id, /^k[0-9a-f]{32}$/);
    assert.ok(!id.toUpperCase().includes(code.slice(0, 6)), 'URL não contém o segredo');
    assert.equal(coupleKeyId(code), code, 'chave vem do segredo');
    assert.equal(coupleKeyId('abc-def'), 'ABCDEF', 'legado continua igual à 1.0');
    assert.equal(normalizeCoupleCode(formatCoupleCode(code)), code);
    assert.equal(normalizeCoupleCode(formatCoupleCode(code).toLowerCase()), code);
    assert.equal(codeFromInvite(inviteLink(code)), code);
    assert.equal(codeFromInvite(`Vem pro cantinho: ${inviteLink(code)}\n\nou ${formatCoupleCode(code)}`), code);
    assert.equal(codeFromInvite(`cola isso: ${formatCoupleCode(code)} beijo`), code);
    assert.deepEqual(explainCoupleCode(inviteLink(code)), { ok: true, code, message: '' });
    assert.equal(explainCoupleCode('ABCD-EFGH-JKLM').ok, false);
  }),

  test('PR-02: trocar chave aposenta o doc velho, o outro não ressuscita e nada offline se perde', async () => {
    const realFetch = globalThis.fetch;
    const docs = new Map();
    globalThis.fetch = async (url, opts = {}) => {
      const id = String(url).split('/').pop();
      if (opts.method === 'POST') {
        docs.set(id, opts.body);
        return { status: 200, ok: true, text: async () => '{}' };
      }
      const snapshot = docs.get(id);
      if (!snapshot) return { status: 404, ok: false, text: async () => '' };
      return { status: 200, ok: true, text: async () => snapshot };
    };
    try {
      const old = 'ROT-AAA';
      await saveEvent(old, { id: 'r1', title: 'antes', date: '2026-05-01', updatedAt: 1 });
      const { code, retired } = await rotateCouple(old, { lateCheckMs: 0 });
      assert.ok(retired && isStrongCode(code));
      assert.deepEqual(JSON.parse(docs.get('ROTAAA')).moved, true);
      assert.ok(!docs.get('ROTAAA').includes('enc'), 'doc velho sem dado');
      const fresh = JSON.parse(docs.get(coupleDocId(code)));
      const state = decryptState(await deriveKey(coupleKeyId(code)), fresh);
      assert.deepEqual(
        state.events.map((e) => e.id),
        ['r1']
      );
      await assert.rejects(
        deriveKey(coupleDocId(code)).then((k) => decryptState(k, fresh)),
        'docId não abre'
      );
      // outro celular (ainda no código velho) cria plano offline e sincroniza: não pode regravar o doc velho
      await saveEvent(old, { id: 'r2', title: 'offline', date: '2026-05-02', updatedAt: 2 });
      await new Promise((r) => setTimeout(r, 5));
      assert.equal(JSON.parse(docs.get('ROTAAA')).moved, true, 'marcador continua');
      const merged = await carryCouple(old, code);
      assert.deepEqual(merged.events.map((e) => e.id).sort(), ['r1', 'r2']);
      const after = decryptState(await deriveKey(coupleKeyId(code)), JSON.parse(docs.get(coupleDocId(code))));
      assert.deepEqual(after.events.map((e) => e.id).sort(), ['r1', 'r2']);
    } finally {
      globalThis.fetch = realFetch;
    }
  }),

  test('DATA-01: trocar chave sem internet falha antes de aposentar o doc velho; ICS com hora ruim vira dia inteiro', async () => {
    const realFetch = globalThis.fetch;
    const docs = new Map();
    let down = false;
    globalThis.fetch = async (url, opts = {}) => {
      const id = String(url).split('/').pop();
      if (down && opts.method === 'POST') throw new Error('network');
      if (opts.method === 'POST') {
        docs.set(id, opts.body);
        return { status: 200, ok: true, text: async () => '{}' };
      }
      const snap = docs.get(id);
      return snap
        ? { status: 200, ok: true, text: async () => snap }
        : { status: 404, ok: false, text: async () => '' };
    };
    try {
      await saveEvent('OFF-AAA', { id: 'o1', title: 'x', date: '2026-05-01', updatedAt: 1 });
      down = true;
      await assert.rejects(rotateCouple('OFF-AAA', { lateCheckMs: 0 }), /internet/);
      down = false;
      assert.ok(!JSON.parse(docs.get('OFFAAA')).moved, 'doc velho segue vivo');
    } finally {
      globalThis.fetch = realFetch;
    }
    const ics = eventsToIcs([{ id: 'y', date: '2026-11-10', title: 'P', time: 'tarde' }]);
    assert.ok(ics.includes('DTSTART;VALUE=DATE:20261110'));
  }),

  test('LE-14: pickGeofenceRegions só escolhe plano com lugar, limita e ordena por data', () => {
    const today = todayISO();
    const at = (n) => addDays(today, n);
    const place = { place: 'Cinema', placeLat: -23.5, placeLon: -46.6 };
    const events = [
      { id: 'sem', date: at(1), title: 'sem lugar', repeat: 'once' },
      { id: 'ruim', date: at(1), title: 'coord ruim', repeat: 'once', place: 'X', placeLat: 999, placeLon: 'a' },
      { id: 'longe', date: at(40), title: 'longe', repeat: 'once', ...place },
      { id: 'c', date: at(3), title: 'C', repeat: 'once', ...place },
      { id: 'a', date: at(1), title: 'A', repeat: 'once', ...place },
      { id: 'b', date: today, title: '', repeat: 'once', ...place },
    ];
    const picks = pickGeofenceRegions(events, today);
    assert.deepEqual(
      picks.map((p) => p.identifier),
      [`b|${today}`, `a|${at(1)}`, `c|${at(3)}`]
    );
    assert.equal(picks[0].region.radius, GEO_RADIUS_M);
    assert.equal(picks[0].region.notifyOnExit, false);
    assert.equal(picks[0].meta.title, 'Plano de vocês');
    assert.equal(pickGeofenceRegions(events, today, { max: 2 }).length, 2);
    assert.deepEqual(pickGeofenceRegions(events, 'lixo'), []);
    const many = Array.from({ length: 30 }, (_, i) => ({
      id: `e${i}`,
      date: at(1 + (i % 10)),
      repeat: 'once',
      ...place,
    }));
    assert.equal(pickGeofenceRegions(many, today).length, GEO_MAX_REGIONS);
    const daily = pickGeofenceRegions([{ id: 'd', date: today, repeat: 'daily', title: 'D', ...place }], today, {
      max: 100,
    });
    assert.ok(daily.length >= 14 && daily.length <= 15, 'série diária cabe só no horizonte');
  }),
  test('UP-01: versão do release do GitHub compara número a número', () => {
    assert.equal(isNewerVersion('v2.0.10', '2.0.9'), true);
    assert.equal(isNewerVersion('v2.0.1', '2.0.1'), false);
    assert.equal(isNewerVersion('v2.0.0', '2.0.1'), false);
    assert.equal(isNewerVersion('2.1', '2.0.9'), true);
    assert.equal(isNewerVersion('', '2.0.1'), false);
  }),
];

let passed = 0;
let skipped = 0;
const failures = [];

for (const item of cases) {
  try {
    if (item.net && process.env.NET === '0') throw Object.assign(new Error('NET=0'), { name: 'AbortError' });
    const outcome = await item.fn();
    if (outcome === 'skip') {
      skipped += 1;
      console.log(`skip ${item.name}`);
      continue;
    }
    passed += 1;
    console.log(`ok   ${item.name}`);
  } catch (error) {
    if (item.net && isNetworkError(error)) {
      skipped += 1;
      console.log(`skip ${item.name} (rede: ${error && error.message})`);
      continue;
    }
    failures.push({ name: item.name, message: error && error.message });
    console.log(`FAIL ${item.name}`);
    console.log(`     ${error && error.stack ? error.stack.split('\n')[0] : error}`);
  }
}

console.log(`\n${passed}/${cases.length} passaram${skipped ? `, ${skipped} pulados (rede)` : ''}`);
if (failures.length) {
  process.exitCode = 1;
}
