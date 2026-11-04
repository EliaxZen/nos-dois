export const Accuracy = { Highest: 6 };
export async function getForegroundPermissionsAsync() {
  return { status: 'denied' };
}
export async function requestForegroundPermissionsAsync() {
  return { status: 'denied' };
}
export async function getCurrentPositionAsync() {
  throw new Error('sem gps no teste');
}
export default {
  Accuracy,
  getForegroundPermissionsAsync,
  requestForegroundPermissionsAsync,
  getCurrentPositionAsync,
};
