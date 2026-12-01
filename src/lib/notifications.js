import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { addDays, atLocal, expandOccurrences, isValidISODate } from './dates';
import { personName } from '../theme/people.js';

/** Canal novo: no Android a importância do canal antigo não sobe depois de criado. */
const CHANNEL = 'agenda-max';
/** LE-02: botões "Adiar 10 min" e "Feito" nos avisos de plano. */
const PLAN_CATEGORY = 'plan';
const SNOOZE_MIN = 10;

try {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
      priority: Notifications.AndroidNotificationPriority?.MAX || 'max',
    }),
  });
} catch (_error) {
  // web ou módulo ausente: a agenda segue sem push
}

export async function requestNotificationPermission() {
  if (Platform.OS === 'web') return false;
  try {
    const current = await Notifications.getPermissionsAsync();
    let status = current && current.status;
    if (status !== 'granted') {
      const asked = await Notifications.requestPermissionsAsync();
      status = asked && asked.status;
    }
    await installPlanActions();
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(CHANNEL, {
        name: 'Lembretes urgentes · Nós Dois',
        // eslint-disable-next-line import/namespace -- export existe em runtime; o resolver do plugin não enxerga o re-export
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 220, 120, 220, 120, 220],
        lightColor: '#FF6B57',
        enableLights: true,
        enableVibrate: true,
        bypassDnd: true,
        showBadge: true,
        // eslint-disable-next-line import/namespace -- mesmo falso positivo do re-export acima
        lockscreenVisibility: Notifications.AndroidNotificationVisibility?.PUBLIC ?? 1,
        sound: 'default',
        description: 'Avisos no topo da lista — planos que vocês combinaram',
      });
    }
    return status === 'granted';
  } catch (_error) {
    return false;
  }
}

export function buildNotificationJobs(events, now = Date.now()) {
  const jobs = [];
  for (const event of events || []) {
    if (!event) continue;
    let dates = [];
    try {
      dates = expandOccurrences(event);
    } catch (_error) {
      continue;
    }
    for (const date of dates) {
      // data quebrada cairia em "hoje" via parseISODate e tocaria no dia errado
      if (!isValidISODate(date)) continue;
      addJob(jobs, event, date, date, 'onDay', now);
      addJob(jobs, event, date, addDays(date, -1), 'dayBefore', now);
      addJob(jobs, event, date, addDays(date, -2), 'twoDays', now);
      if (event.time) addJob(jobs, event, date, date, 'atTime', now);
      if (event.time && Number(event.leaveMin) > 0) addJob(jobs, event, date, date, 'leave', now);
    }
  }
  return jobs;
}

function addJob(jobs, event, eventDate, notifyDate, kind, now) {
  const enabled = {
    onDay: event.notifyOnDay,
    dayBefore: event.notifyDayBefore,
    twoDays: event.notifyTwoDaysBefore,
    atTime: event.notifyAtTime && event.time,
    leave: event.time && Number(event.leaveMin) > 0,
  }[kind];
  if (!enabled) return;
  const hour = kind === 'atTime' || kind === 'leave' ? event.time : event.notifyHour || '10:00';
  const at = atLocal(notifyDate, hour);
  // LE-01: "hora de sair" = horário do plano menos o trajeto que vocês marcaram
  const when = at && kind === 'leave' ? new Date(at.getTime() - Number(event.leaveMin) * 60000) : at;
  if (!when || Number.isNaN(when.getTime()) || when.getTime() <= now) return;

  const prefix = {
    onDay: 'É hoje',
    dayBefore: 'Amanhã é o dia',
    twoDays: 'Daqui 2 dias',
    atTime: 'Chegou a hora',
    leave: `Hora de sair · ~${Number(event.leaveMin)} min de trajeto`,
  }[kind];
  const timeBit = event.time && kind !== 'atTime' ? ` · ${event.time}` : '';
  const plan = String(event.title || '').trim() || 'Plano de vocês';
  const whoId = event.createdBy || (event.forWho !== 'ambos' ? event.forWho : null);
  const whoBit = whoId ? `${personName(whoId)} combinou` : 'combinado no cantinho de vocês';
  jobs.push({
    kind,
    eventDate,
    notifyDate,
    when,
    title: `Nós Dois · ${plan}`,
    body: `${prefix}${timeBit} · ${whoBit}`,
    eventId: event.id,
  });
}

function notifContent(title, body, extra) {
  const maxPriority = Notifications.AndroidNotificationPriority?.MAX || 'max';
  return {
    ...(extra || {}),
    title,
    body,
    subtitle: 'Cantinho de vocês',
    sound: true,
    color: '#FF6B57',
    priority: maxPriority,
    interruptionLevel: 'timeSensitive',
    sticky: false,
    autoDismiss: true,
  };
}

/** iOS corta depois de ~64; agenda só os 50 mais próximos e reenche ao voltar pro app. */
const MAX_PENDING = 50;

let syncChain = Promise.resolve();

/** Em fila: duas chamadas juntas intercalavam cancelAll/schedule e duplicavam avisos. */
export function syncNotifications(events) {
  const run = syncChain.then(() => rescheduleAll(events));
  syncChain = run.catch(() => {});
  return run;
}

async function rescheduleAll(events) {
  if (Platform.OS === 'web') return;
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
    const jobs = buildNotificationJobs(events, Date.now())
      .sort((a, b) => a.when.getTime() - b.when.getTime())
      .slice(0, MAX_PENDING);
    for (const job of jobs) {
      try {
        const waitMs = job.when.getTime() - Date.now();
        await Notifications.scheduleNotificationAsync({
          content: notifContent(job.title, job.body, planExtra(job)),
          trigger:
            waitMs <= 15000
              ? { channelId: CHANNEL }
              : {
                  type: Notifications.SchedulableTriggerInputTypes.DATE,
                  date: job.when,
                  channelId: CHANNEL,
                },
        });
      } catch (_error) {
        // um horário ruim não cancela os outros
      }
    }
  } catch (_error) {
    // sem permissão ou módulo: a agenda continua
  }
}

/** Dispara agora os lembretes de hoje neste celular (não chega no outro aparelho). */
export async function fireRemindersNow(events) {
  if (Platform.OS === 'web') return 0;
  const ok = await requestNotificationPermission();
  if (!ok) return 0;
  const today = new Date();
  const y = today.getFullYear();
  const m = String(today.getMonth() + 1).padStart(2, '0');
  const d = String(today.getDate()).padStart(2, '0');
  const iso = `${y}-${m}-${d}`;
  const jobs = buildNotificationJobs(events, Date.now() - 86400000).filter(
    (job) => job.eventDate === iso || job.notifyDate === iso
  );
  const unique = [];
  const seen = new Set();
  for (const job of jobs) {
    const key = `${job.title}|${job.body}`;
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push(job);
  }
  let sent = 0;
  for (const job of unique.slice(0, 5)) {
    try {
      await Notifications.scheduleNotificationAsync({
        content: notifContent(job.title, `${job.body} · tocado agora`),
        trigger: { channelId: CHANNEL },
      });
      sent += 1;
    } catch (_error) {
      // segue os outros
    }
  }
  if (sent === 0) {
    try {
      await Notifications.scheduleNotificationAsync({
        content: notifContent(
          'Nós Dois',
          'Teste de aviso neste celular — se você viu isso, as notificações estão liberadas aqui.'
        ),
        trigger: { channelId: CHANNEL },
      });
      sent = 1;
    } catch (_error) {
      return 0;
    }
  }
  await syncNotifications(events);
  return sent;
}

function planExtra(job) {
  return { categoryIdentifier: PLAN_CATEGORY, data: { kind: 'plan', eventId: job.eventId || null } };
}

let actionsInstalled = false;

/** Categoria com os botões. Idempotente; chamada junto da permissão. */
async function installPlanActions() {
  if (actionsInstalled || Platform.OS === 'web' || !Notifications.setNotificationCategoryAsync) return;
  actionsInstalled = true;
  try {
    await Notifications.setNotificationCategoryAsync(PLAN_CATEGORY, [
      { identifier: 'snooze', buttonTitle: `Adiar ${SNOOZE_MIN} min`, options: { opensAppToForeground: false } },
      { identifier: 'done', buttonTitle: 'Feito', options: { opensAppToForeground: false } },
    ]);
  } catch (_error) {
    actionsInstalled = false;
  }
}

/**
 * Responde aos botões. shortcut: com o app fechado de vez, o Android pode não acordar o JS
 * pra "Adiar" (sem headless task); funciona com o app aberto ou em segundo plano.
 */
export function listenPlanActions() {
  if (Platform.OS === 'web' || !Notifications.addNotificationResponseReceivedListener) return () => {};
  const sub = Notifications.addNotificationResponseReceivedListener((response) => {
    handlePlanAction(response).catch(() => {});
  });
  return () => sub && sub.remove && sub.remove();
}

export async function handlePlanAction(response) {
  const action = response && response.actionIdentifier;
  const request = response && response.notification && response.notification.request;
  if (!request || (action !== 'snooze' && action !== 'done')) return null;
  try {
    await Notifications.dismissNotificationAsync(request.identifier);
  } catch (_error) {
    // já sumiu
  }
  if (action === 'done') return 'done';
  const c = request.content || {};
  await Notifications.scheduleNotificationAsync({
    content: notifContent(c.title || 'Nós Dois', `${String(c.body || '').replace(/ · adiado$/, '')} · adiado`, {
      categoryIdentifier: PLAN_CATEGORY,
      data: c.data || {},
    }),
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: SNOOZE_MIN * 60,
      channelId: CHANNEL,
    },
  });
  return 'snooze';
}

/** Aviso imediato sem pedir permissão (usado em segundo plano, ex.: geofence). */
export async function fireLocalNotice(title, body) {
  if (Platform.OS === 'web') return false;
  try {
    await Notifications.scheduleNotificationAsync({
      content: notifContent(title, body),
      trigger: { channelId: CHANNEL },
    });
    return true;
  } catch (_error) {
    return false;
  }
}

export async function firePartnerPing(fromName) {
  if (Platform.OS === 'web') return false;
  const ok = await requestNotificationPermission();
  if (!ok) return false;
  try {
    await Notifications.scheduleNotificationAsync({
      content: notifContent(
        'Nós Dois · toque',
        `${fromName || 'Seu amor'} mandou um toque — abre o cantinho quando puder.`
      ),
      trigger: { channelId: CHANNEL },
    });
    return true;
  } catch (_error) {
    return false;
  }
}
