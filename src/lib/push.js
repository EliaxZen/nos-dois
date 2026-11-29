import { Platform } from 'react-native';
import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { personName } from '../theme/people.js';
import { requestNotificationPermission } from './notifications.js';

const PUSH_URL = 'https://exp.host/--/api/v2/push/send';

function projectId() {
  return (
    (Constants.expoConfig &&
      Constants.expoConfig.extra &&
      Constants.expoConfig.extra.eas &&
      Constants.expoConfig.extra.eas.projectId) ||
    (Constants.easConfig && Constants.easConfig.projectId) ||
    null
  );
}

/** Token Expo Push deste aparelho, ou null se FCM/APNs/permissão falhar. */
export async function registerPushToken() {
  if (Platform.OS === 'web') return null;
  const ok = await requestNotificationPermission();
  if (!ok) return null;
  const id = projectId();
  if (!id) return null;
  try {
    const result = await Notifications.getExpoPushTokenAsync({ projectId: id });
    return (result && result.data) || null;
  } catch (_error) {
    // Android sem FCM no projeto / emulador sem Play: segue só com toque via sync
    return null;
  }
}

/** Envia push remoto pro token do outro. Falha silenciosa → ping local/sync ainda vale. */
export async function sendPartnerPush(token, fromWho) {
  if (!token || typeof token !== 'string') return false;
  try {
    const res = await fetch(PUSH_URL, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Accept-Encoding': 'gzip, deflate',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        to: token,
        sound: 'default',
        priority: 'high',
        channelId: 'agenda-max',
        title: 'Nós Dois · toque',
        body: `${personName(fromWho)} mandou um toque — abre o cantinho quando puder.`,
        data: { type: 'ping', from: fromWho },
      }),
    });
    return res.ok;
  } catch (_error) {
    return false;
  }
}
