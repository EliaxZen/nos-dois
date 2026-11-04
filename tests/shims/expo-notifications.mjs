export async function getPermissionsAsync() {
  return { status: 'denied' };
}
export async function requestPermissionsAsync() {
  return { status: 'denied' };
}
export async function setNotificationChannelAsync() {}
export async function cancelAllScheduledNotificationsAsync() {}
export async function scheduleNotificationAsync() {}
export function setNotificationHandler() {}
export const AndroidImportance = { HIGH: 4 };
export default {
  getPermissionsAsync,
  requestPermissionsAsync,
  setNotificationChannelAsync,
  cancelAllScheduledNotificationsAsync,
  scheduleNotificationAsync,
  setNotificationHandler,
  AndroidImportance,
};
