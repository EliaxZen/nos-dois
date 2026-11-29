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
export const __scheduled = [];
export async function scheduleNotificationAsync(request) {
  __calls.push(`schedule:${request && request.content && request.content.title}`);
  __scheduled.push(request);
}
export function setNotificationHandler() {}
export async function setNotificationCategoryAsync(id) {
  __calls.push(`category:${id}`);
}
export async function dismissNotificationAsync(id) {
  __calls.push(`dismiss:${id}`);
}
export function addNotificationResponseReceivedListener() {
  return { remove() {} };
}
export const AndroidImportance = { HIGH: 6, MAX: 7 };
export const AndroidNotificationPriority = { MAX: 'max', HIGH: 'high', DEFAULT: 'default' };
export const AndroidNotificationVisibility = { PUBLIC: 1, PRIVATE: 2 };
export const SchedulableTriggerInputTypes = { DATE: 'date', TIME_INTERVAL: 'timeInterval' };
export default {
  getPermissionsAsync,
  requestPermissionsAsync,
  setNotificationChannelAsync,
  cancelAllScheduledNotificationsAsync,
  scheduleNotificationAsync,
  setNotificationHandler,
  setNotificationCategoryAsync,
  dismissNotificationAsync,
  addNotificationResponseReceivedListener,
  AndroidImportance,
  AndroidNotificationPriority,
  AndroidNotificationVisibility,
  SchedulableTriggerInputTypes,
};
