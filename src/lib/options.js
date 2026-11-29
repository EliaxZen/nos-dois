export const DEFAULT_PREFS = {
  defaultRepeat: 'once',
  defaultForWho: 'ambos',
  notifyOnDay: true,
  notifyDayBefore: true,
  notifyTwoDaysBefore: false,
  notifyAtTime: false,
  notifyHour: '10:00',
  weekendStart: 'saturday',
  cep: '',
  uf: '',
  lat: null,
  lon: null,
  placeSource: '',
  haptics: true,
  geoReminders: false,
};

export const REPEAT_OPTIONS = [
  { id: 'once', label: 'Uma vez' },
  { id: 'daily', label: 'Todo dia' },
  { id: 'every2days', label: 'A cada 2 dias' },
  { id: 'weekly', label: 'Toda semana' },
  { id: 'biweekly', label: 'A cada 2 semanas' },
  { id: 'weekends', label: 'Todo fim de semana' },
  { id: 'altWeekends', label: 'Fim de semana sim, outro não' },
  { id: 'monthly', label: 'Todo mês' },
];

export const REPEAT_SHORT = {
  once: '',
  daily: 'todo dia',
  every2days: 'a cada 2 dias',
  weekly: 'toda semana',
  biweekly: 'a cada 2 semanas',
  weekends: 'fins de semana',
  altWeekends: 'fim de semana sim/não',
  monthly: 'todo mês',
};

export const WEEKEND_OPTIONS = [
  { id: 'saturday', label: 'Sábado e domingo' },
  { id: 'friday', label: 'Sexta a domingo' },
];

export function mergePrefs(raw) {
  const next = { ...DEFAULT_PREFS };
  if (!raw || typeof raw !== 'object') return next;
  Object.keys(DEFAULT_PREFS).forEach((key) => {
    if (raw[key] !== undefined && raw[key] !== null) next[key] = raw[key];
  });
  return next;
}

export function normalizeRepeat(event) {
  if (!event) return 'once';
  if (event.repeat && REPEAT_SHORT[event.repeat] !== undefined) return event.repeat;
  if (event.repeatWeekly) return 'weekly';
  return 'once';
}

export function repeatLabel(event) {
  return REPEAT_SHORT[normalizeRepeat(event)] || '';
}
