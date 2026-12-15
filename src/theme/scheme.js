import { useSyncExternalStore } from 'react';
import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getScheme, getThemeKey, setScheme, subscribeScheme } from './colors';

/**
 * VT-01 — modo do tema, escolhido em cada celular (não sincroniza: cada um usa o seu).
 * 'auto' = escuro à noite (19h às 6h), 'light' = sempre claro, 'dark' = sempre escuro.
 * O APK atual trava o Android em modo claro (userInterfaceStyle: light), então o "auto" segue o relógio,
 * não o modo noturno do sistema — funciona por OTA.
 */
export const THEME_MODE_KEY = 'nosdois:themeMode';
export const THEME_MODES = [
  { id: 'auto', label: 'Automático', hint: 'Escuro das 19h às 6h' },
  { id: 'light', label: 'Claro', hint: 'Papel creme o dia todo' },
  { id: 'dark', label: 'Escuro', hint: 'Papel escuro o dia todo' },
];
export const NIGHT_START_HOUR = 19;
export const NIGHT_END_HOUR = 6;

let mode = 'auto';
const modeListeners = new Set();
let timer = null;
let appStateSub = null;

export function normalizeThemeMode(raw) {
  return raw === 'light' || raw === 'dark' ? raw : 'auto';
}

/** Tema que um modo pinta num dado horário. */
export function resolveScheme(themeMode, date = new Date()) {
  const m = normalizeThemeMode(themeMode);
  if (m !== 'auto') return m;
  const hour = date.getHours();
  return hour >= NIGHT_START_HOUR || hour < NIGHT_END_HOUR ? 'dark' : 'light';
}

function apply() {
  setScheme(resolveScheme(mode));
}

function stopClock() {
  if (timer) clearInterval(timer);
  timer = null;
  if (appStateSub) appStateSub.remove();
  appStateSub = null;
}

/** No automático, confere o relógio a cada minuto e ao voltar pro app. */
function startClock() {
  stopClock();
  if (mode !== 'auto') return;
  timer = setInterval(apply, 60 * 1000);
  try {
    appStateSub = AppState.addEventListener('change', (state) => {
      if (state === 'active') apply();
    });
  } catch (_error) {
    appStateSub = null;
  }
}

export function getThemeMode() {
  return mode;
}

export function setThemeMode(next, { persist = true } = {}) {
  mode = normalizeThemeMode(next);
  apply();
  startClock();
  modeListeners.forEach((fn) => fn(mode));
  if (persist) AsyncStorage.setItem(THEME_MODE_KEY, mode).catch(() => {});
}

/** Lê o modo salvo antes do primeiro paint (o _layout espera isto junto com as fontes). */
export async function loadThemeMode() {
  let saved = null;
  try {
    saved = await AsyncStorage.getItem(THEME_MODE_KEY);
  } catch (_error) {
    saved = null;
  }
  setThemeMode(saved, { persist: false });
  return mode;
}

function subscribeMode(fn) {
  modeListeners.add(fn);
  return () => modeListeners.delete(fn);
}

/** 'light' | 'dark' — re-renderiza quando o tema troca. Chame no topo de cada tela. */
export function useScheme() {
  useSyncExternalStore(subscribeScheme, getThemeKey, getThemeKey);
  return getScheme();
}

/** Modo escolhido ('auto' | 'light' | 'dark') e o setter, para os Ajustes. */
export function useThemeMode() {
  const current = useSyncExternalStore(subscribeMode, getThemeMode, getThemeMode);
  return [current, setThemeMode];
}
