import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';

/**
 * Texto curto pra Ajustes: se este celular pode receber lembretes/toques.
 */
export async function notificationStatusLine() {
  if (Platform.OS === 'web') {
    return { ok: false, line: 'Avisos só no app do celular' };
  }
  try {
    const current = await Notifications.getPermissionsAsync();
    const status = current && current.status;
    if (status === 'granted') {
      return { ok: true, line: 'Avisos liberados neste celular' };
    }
    if (status === 'denied') {
      return { ok: false, line: 'Avisos bloqueados — libera nas configurações do celular' };
    }
    return { ok: false, line: 'Avisos ainda não liberados neste celular' };
  } catch (_error) {
    return { ok: false, line: 'Não deu pra checar avisos neste celular' };
  }
}
