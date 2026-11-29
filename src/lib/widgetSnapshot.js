import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { addDays, todayISO, visibleItems } from './dates';
import { daysUntil, nextMilestone } from './coupleBag';

export const WIDGET_NAME = 'HojeADois';
export const WIDGET_KEY = 'nosdois:widget:v1';

// Só títulos/datas: sem código do casal nem segredos.
export function buildSnapshot(events, bag, today = todayISO()) {
  const limit = addDays(today, 3);
  const plans = visibleItems(events)
    .filter((e) => !e.deleted && e.date >= today && e.date <= limit)
    .slice(0, 6)
    .map((e) => ({ title: String(e.title || 'Plano'), date: e.date, time: e.time || '' }));
  const m = nextMilestone(bag && bag.milestones, today);
  return {
    plans,
    milestone: m ? { title: String(m.title || 'Data especial'), date: m.date } : null,
    updatedAt: Date.now(),
  };
}

// Derivados na hora de desenhar: o widget pode ficar horas sem o app abrir.
export function widgetView(snap, today = todayISO()) {
  if (!snap) return null;
  const tomorrow = addDays(today, 1);
  const plans = (snap.plans || []).filter((p) => p.date === today || p.date === tomorrow).slice(0, 3);
  const m = snap.milestone;
  return { plans, today, milestone: m ? { title: m.title, days: daysUntil(m.date, today) } : null };
}

export async function readSnapshot() {
  try {
    const raw = await AsyncStorage.getItem(WIDGET_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (error) {
    return null;
  }
}

// Seguro em Expo Go / web / APK antigo: qualquer falha nativa é engolida.
export async function pushWidgetSnapshot(events, bag) {
  if (Platform.OS !== 'android') return;
  try {
    const snap = buildSnapshot(events, bag);
    await AsyncStorage.setItem(WIDGET_KEY, JSON.stringify(snap));
    const lib = require('react-native-android-widget');
    const { renderHoje } = require('../widget/HojeADois');
    await lib.requestWidgetUpdate({
      widgetName: WIDGET_NAME,
      renderWidget: () => renderHoje(widgetView(snap)),
      widgetNotFound: () => {},
    });
  } catch (error) {
    // binário sem o módulo nativo: ignora
  }
}
