import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';

// HIG: vibração tem que ser opcional — Ajustes liga/desliga via prefs.haptics
let enabled = true;

export function setHapticsEnabled(value) {
  enabled = value !== false;
}

function run(fn) {
  if (!enabled || Platform.OS === 'web') return;
  try {
    const out = fn();
    if (out && out.catch) out.catch(() => {});
  } catch (_error) {
    // aparelho sem motor de vibração
  }
}

/** Escolha (dia, chip, pessoa). */
export function hapticSelect() {
  run(() => Haptics.selectionAsync());
}

/** Ação clara (confirmar, combinar, atualizar). */
export function hapticTap() {
  run(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light));
}

/** Toque macio: dedo encostou num botão principal, card levantou. */
export function hapticSoft() {
  run(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft));
}

/** Toque firme: long-press abriu menu, arraste passou do ponto de ação. */
export function hapticRigid() {
  run(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Rigid));
}

/** Deu certo (plano salvo, voto contado). */
export function hapticSuccess() {
  run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success));
}

/** Atenção (apagar, ação destrutiva). */
export function hapticWarning() {
  run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning));
}
