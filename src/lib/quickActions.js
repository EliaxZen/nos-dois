import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import * as QuickActions from 'expo-quick-actions';
import { openEventForm, openTogether } from './navigate';

const ios = Platform.OS === 'ios';
export const QUICK_ACTIONS = [
  { id: 'plan', title: 'Combinar plano', icon: ios ? 'compose' : undefined },
  { id: 'ping', title: 'Dar um toque', icon: ios ? 'love' : undefined },
  { id: 'together', title: 'Cantinho+', icon: ios ? 'favorite' : undefined },
];

/** Executa a ação; devolve false se o id é desconhecido. */
export function runQuickAction(action, nudgePartner) {
  switch (action && action.id) {
    case 'plan':
      openEventForm();
      return true;
    case 'together':
      openTogether();
      return true;
    case 'ping':
      Promise.resolve(nudgePartner()).catch(() => {});
      return true;
    default:
      return false;
  }
}

/** Atalhos do ícone (long-press). Sem módulo nativo (Expo Go/web/APK antigo) o pacote vira no-op. */
export default function QuickActionsHost({ ready, paired, nudgePartner }) {
  const nudgeRef = useRef(nudgePartner);
  useEffect(() => {
    nudgeRef.current = nudgePartner;
  }, [nudgePartner]);
  const handledInitial = useRef(false);

  useEffect(() => {
    if (!ready || !paired) return undefined;
    try {
      QuickActions.setItems(QUICK_ACTIONS).catch(() => {});
      const run = (a) => runQuickAction(a, () => nudgeRef.current());
      if (QuickActions.initial && !handledInitial.current) {
        handledInitial.current = true;
        run(QuickActions.initial);
      }
      const sub = QuickActions.addListener(run);
      return () => sub.remove();
    } catch (_error) {
      return undefined;
    }
  }, [ready, paired]);

  return null;
}
