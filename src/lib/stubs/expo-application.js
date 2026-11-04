/**
 * Stub seguro para Expo Go quando o módulo nativo ExpoApplication
 * não está registrado (evita derrubar o app no import de expo-notifications).
 */
export const nativeApplicationVersion = null;
export const nativeBuildVersion = null;
export const applicationName = 'Nós Dois';
export const applicationId = 'com.eliaserica.nosdois';

export function getAndroidId() {
  return 'expo-go-stub';
}

export async function getInstallReferrerAsync() {
  return '';
}

export async function getIosIdForVendorAsync() {
  return null;
}

export async function getIosApplicationReleaseTypeAsync() {
  return 0;
}

export async function getIosPushNotificationServiceEnvironmentAsync() {
  return null;
}

export async function getInstallationTimeAsync() {
  return null;
}

export async function getLastUpdateTimeAsync() {
  return null;
}

export default {
  nativeApplicationVersion,
  nativeBuildVersion,
  applicationName,
  applicationId,
};
