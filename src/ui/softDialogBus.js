import { Alert, Platform } from 'react-native';

let showFn = null;

export function registerSoftDialog(fn) {
  showFn = fn;
  return () => {
    if (showFn === fn) showFn = null;
  };
}

/**
 * Diálogo no estilo Nós Dois. Fallback para Alert nativo se o host ainda não montou.
 * @returns {Promise<string|null>} id do botão pressionado
 */
export function softDialog({ title, message, buttons = [{ id: 'ok', label: 'Beleza' }], tone = 'default' }) {
  if (typeof showFn === 'function') {
    return showFn({ title, message, buttons, tone });
  }
  // react-native-web: Alert.alert é no-op e a Promise ficaria pendurada para sempre.
  if (Platform.OS === 'web') {
    const list = buttons || [];
    const text = [title, message].filter(Boolean).join('\n\n') || 'Nós Dois';
    const confirmBtn = list.find((btn) => btn.role !== 'cancel');
    const cancelBtn = list.find((btn) => btn.role === 'cancel');
    if (typeof window === 'undefined') return Promise.resolve(null);
    if (list.length < 2 || !cancelBtn) {
      window.alert(text);
      return Promise.resolve(confirmBtn ? confirmBtn.id : null);
    }
    return Promise.resolve(window.confirm(text) ? (confirmBtn ? confirmBtn.id : null) : cancelBtn.id);
  }
  return new Promise((resolve) => {
    Alert.alert(
      title || 'Nós Dois',
      message || '',
      (buttons || []).map((btn) => ({
        text: btn.label,
        style: btn.role === 'destructive' ? 'destructive' : btn.role === 'cancel' ? 'cancel' : 'default',
        onPress: () => resolve(btn.id),
      })),
      { cancelable: true, onDismiss: () => resolve(null) }
    );
  });
}

export function softAlert(title, message) {
  return softDialog({
    title,
    message,
    buttons: [{ id: 'ok', label: 'Beleza', role: 'primary' }],
  });
}

export function softConfirm(
  title,
  message,
  { confirmLabel = 'Confirmar', cancelLabel = 'Deixa pra lá', destructive = false } = {}
) {
  return softDialog({
    title,
    message,
    tone: destructive ? 'danger' : 'default',
    buttons: [
      { id: 'cancel', label: cancelLabel, role: 'cancel' },
      { id: 'confirm', label: confirmLabel, role: destructive ? 'destructive' : 'primary' },
    ],
  });
}
