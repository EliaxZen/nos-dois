export async function getPermissionsAsync() {
  return { status: 'denied' };
}
export async function requestPermissionsAsync() {
  return { status: 'denied' };
}
export async function setNotificationChannelAsync() {}
/** Registro das chamadas pra testar ordem de cancel/schedule. */
export const __calls = [];
export async function cancelAllScheduledNotificationsAsync() {
  __calls.push('cancel');
}
export async function scheduleNotificationAsync(request) {
  __calls.push(`schedule:${request && request.content && request.content.title}`);
}
export function setNotificationHandler() {}
export const AndroidImportance = { HIGH: 6, MAX: 7 };
export const AndroidNotificationPriority = { MAX: 'max', HIGH: 'high', DEFAULT: 'default' };
export const AndroidNotificationVisibility = { PUBLIC: 1, PRIVATE: 2 };
export const SchedulableTriggerInputTypes = { DATE: 'date' };
export default {
  getPermissionsAsync,
  requestPermissionsAsync,
  setNotificationChannelAsync,
  cancelAllScheduledNotificationsAsync,
  scheduleNotificationAsync,
  setNotificationHandler,
  AndroidImportance,
  AndroidNotificationPriority,
  AndroidNotificationVisibility,
  SchedulableTriggerInputTypes,
};
