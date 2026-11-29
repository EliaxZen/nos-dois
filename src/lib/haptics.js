import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';

// HIG: vibração tem que ser opcional — Ajustes liga/desliga via prefs.haptics
let enabled = true;

export function setHapticsEnabled(value) {
  enabled = value !== false;
}

/** Escolha (dia, chip, pessoa). */
export function hapticSelect() {
  if (!enabled || Platform.OS === 'web') return;
  Haptics.selectionAsync().catch(() => {});
}

/** Ação clara (confirmar, combinar, atualizar). */
export function hapticTap() {
  if (!enabled || Platform.OS === 'web') return;
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
}
