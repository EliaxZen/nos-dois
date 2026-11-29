import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { todayISO } from './dates';
import { pickGeofenceRegions } from './geofenceRegions';
import { fireLocalNotice, requestNotificationPermission } from './notifications';
import { parseJson } from './safe';

/**
 * LE-14 · Lembrete por lugar (opcional, desligado por padrão, só neste celular).
 * Só as coordenadas do LUGAR do plano sincronizam; a posição do celular nunca sai daqui.
 */
export const GEOFENCE_TASK = 'nosdois-geofence';
const STORE_KEY = 'nosdois:geofences';
const ENTER = 1; // GeofencingEventType.Enter

/** Lê o que o app guardou das regiões ativas: { [identifier]: { place, title, fired? } }. */
async function readStore() {
  try {
    return parseJson(await AsyncStorage.getItem(STORE_KEY), {}) || {};
  } catch (_error) {
    return {};
  }
}

// A tarefa precisa existir no topo do módulo (o SO pode acordar o JS só para ela).
// Web, Expo Go e APK antigo sem o módulo nativo: o try deixa o app seguir.
try {
  if (Platform.OS !== 'web') {
    const TaskManager = require('expo-task-manager');
    TaskManager.defineTask(GEOFENCE_TASK, async ({ data, error }) => {
      try {
        if (error || !data || data.eventType !== ENTER || !data.region) return;
        const id = String(data.region.identifier || '');
        if (id.split('|')[1] !== todayISO()) return; // só no dia do plano
        const store = await readStore();
        const item = store[id];
        if (!item || item.fired) return;
        store[id] = { ...item, fired: true }; // o Android pode repetir "entrou" na borda do raio
        await AsyncStorage.setItem(STORE_KEY, JSON.stringify(store));
        await fireLocalNotice(`Nós Dois · ${item.place}`, `Chegou perto de ${item.place}: ${item.title}`);
      } catch (_error) {
        // sem aviso é melhor que tarefa quebrada
      }
    });
  }
} catch (_error) {
  // módulo nativo ausente
}

async function loadLocation() {
  if (Platform.OS === 'web') return null;
  try {
    return await import('expo-location');
  } catch (_error) {
    return null;
  }
}

let chain = Promise.resolve();

/** Em fila, como syncNotifications: liga/atualiza (enabled) ou para tudo (!enabled). */
export function syncGeofences(events, enabled) {
  const run = chain.then(() => apply(events, !!enabled));
  chain = run.catch(() => {});
  return run;
}

async function apply(events, enabled) {
  if (Platform.OS === 'web') return 0;
  try {
    const store = await readStore();
    if (!enabled && !Object.keys(store).length) return 0; // nunca ligou: nem carrega o módulo
    const Location = await loadLocation();
    if (!Location) return 0;
    const stop = async () => {
      if (await Location.hasStartedGeofencingAsync(GEOFENCE_TASK)) await Location.stopGeofencingAsync(GEOFENCE_TASK);
      await AsyncStorage.removeItem(STORE_KEY);
    };
    if (!enabled) {
      await stop();
      return 0;
    }
    const bg = await Location.getBackgroundPermissionsAsync();
    if (!bg || bg.status !== 'granted') {
      await stop(); // permissão revogada nas configurações do celular
      return 0;
    }
    const picks = pickGeofenceRegions(events, todayISO());
    if (!picks.length) {
      await stop();
      return 0;
    }
    const next = {};
    picks.forEach((p) => {
      next[p.identifier] = { ...p.meta, fired: !!(store[p.identifier] && store[p.identifier].fired) };
    });
    await AsyncStorage.setItem(STORE_KEY, JSON.stringify(next));
    await Location.startGeofencingAsync(
      GEOFENCE_TASK,
      picks.map((p) => p.region)
    );
    return picks.length;
  } catch (_error) {
    return 0;
  }
}

/** Liga: pede localização com o app aberto, depois "sempre". Devolve { ok, reason }. */
export async function enableGeoReminders() {
  const Location = await loadLocation();
  if (!Location) return { ok: false, reason: 'unsupported' };
  try {
    const fg = await Location.requestForegroundPermissionsAsync();
    if (!fg || fg.status !== 'granted') return { ok: false, reason: 'foreground' };
    const bg = await Location.requestBackgroundPermissionsAsync();
    if (!bg || bg.status !== 'granted') return { ok: false, reason: 'background' };
    await requestNotificationPermission();
    return { ok: true, reason: '' };
  } catch (_error) {
    return { ok: false, reason: 'unsupported' };
  }
}

/** Desliga: para todas as regiões e esquece o que guardou. */
export function disableGeoReminders() {
  return syncGeofences([], false);
}
