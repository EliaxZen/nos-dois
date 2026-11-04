import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { addDays, atLocal, expandOccurrences } from './dates';

const CHANNEL = 'agenda';

try {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
} catch (error) {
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
        name: 'Agenda do casal',
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 180, 120, 180],
        lightColor: '#C45C6A',
      });
    }
    return status === 'granted';
  } catch (error) {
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
    } catch (error) {
      continue;
    }
    for (const date of dates) {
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
    onDay: 'Hoje',
    dayBefore: 'Amanhã',
    twoDays: 'Daqui 2 dias',
    atTime: 'Agora',
  }[kind];
  const timeBit = event.time && kind !== 'atTime' ? ` às ${event.time}` : '';
  jobs.push({
    kind,
    eventDate,
    notifyDate,
    when,
    title: 'Nós Dois',
    body: `${prefix}: ${event.title || 'Plano'}${timeBit}`,
  });
}

export async function syncNotifications(events) {
  if (Platform.OS === 'web') return;
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
    const jobs = buildNotificationJobs(events, Date.now());
    for (const job of jobs) {
      try {
        const waitMs = job.when.getTime() - Date.now();
        await Notifications.scheduleNotificationAsync({
          content: {
            title: job.title,
            body: job.body,
            sound: true,
          },
          trigger:
            waitMs <= 15000
              ? null
              : {
                  type: Notifications.SchedulableTriggerInputTypes.DATE,
                  date: job.when,
                  channelId: CHANNEL,
                },
        });
      } catch (error) {
        // um horário ruim não cancela os outros
      }
    }
  } catch (error) {
    // sem permissão ou módulo: a agenda continua
  }
}
