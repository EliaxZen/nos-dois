import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { addDays, atLocal, expandOccurrences, isValidISODate } from './dates';
import { personName } from '../theme/people.js';

/** Canal novo: no Android a importância do canal antigo não sobe depois de criado. */
const CHANNEL = 'agenda-max';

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
  }[kind];
  if (!enabled) return;
  const hour = kind === 'atTime' ? event.time : event.notifyHour || '10:00';
  const when = atLocal(notifyDate, hour);
  if (!when || Number.isNaN(when.getTime()) || when.getTime() <= now) return;

  const prefix = {
    onDay: 'É hoje',
    dayBefore: 'Amanhã é o dia',
    twoDays: 'Daqui 2 dias',
    atTime: 'Chegou a hora',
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
  });
}

function notifContent(title, body) {
  const maxPriority = Notifications.AndroidNotificationPriority?.MAX || 'max';
  return {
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
          content: notifContent(job.title, job.body),
          trigger:
            waitMs <= 15000
              ? null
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
        trigger: null,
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
        trigger: null,
      });
      sent = 1;
    } catch (_error) {
      return 0;
    }
  }
  await syncNotifications(events);
  return sent;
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
      trigger: null,
    });
    return true;
  } catch (_error) {
    return false;
  }
}
