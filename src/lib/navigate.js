import { router } from 'expo-router';
import { openEventDetail } from '../ui/detailBus';

export function openEventForm(params = {}) {
  const next = {};
  if (params.eventId) next.eventId = String(params.eventId);
  if (params.copyId) next.copyId = String(params.copyId);
  if (params.ideaTitle) next.ideaTitle = String(params.ideaTitle);
  if (params.ideaDate) next.ideaDate = String(params.ideaDate);
  router.push({ pathname: '/event-form', params: next });
}

/** Toque no card: detalhe em zoom; sem o host montado, cai no formulário. */
export function viewEvent(item, rect) {
  if (!openEventDetail(item, rect)) openEventForm({ eventId: item.id });
}

export function openSettings() {
  router.push('/settings');
}

export function openInfo() {
  router.push('/info');
}

export function openPlans() {
  router.push('/plans');
}

export function openTogether() {
  router.push('/together');
}
