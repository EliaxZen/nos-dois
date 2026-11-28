import { router } from 'expo-router';

export function openEventForm(params = {}) {
  const next = {};
  if (params.eventId) next.eventId = String(params.eventId);
  if (params.ideaTitle) next.ideaTitle = String(params.ideaTitle);
  if (params.ideaDate) next.ideaDate = String(params.ideaDate);
  router.push({ pathname: '/event-form', params: next });
}

export function openSettings() {
  router.push('/settings');
}

export function openInfo() {
  router.push('/info');
}

export function openTogether() {
  router.push('/together');
}
