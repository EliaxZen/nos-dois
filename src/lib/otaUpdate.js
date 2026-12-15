import { AppState, Platform } from 'react-native';
import * as Updates from 'expo-updates';
import { softDialog } from '../ui/softDialogBus';

let checking = false;
let fetching = false;
let deferredUntil = 0;
let prompting = false;
let downloaded = false;
let appStateSub = null;
let pollTimer = null;
let startTimer = null;

const DEFER_MS = 6 * 60 * 60 * 1000;
const POLL_MS = 3 * 60 * 1000;
const FIRST_CHECK_MS = 1500;

function canCheck() {
  if (Platform.OS === 'web') return false;
  if (__DEV__) return false;
  if (!Updates.isEnabled) return false;
  return true;
}

function stopPolling() {
  if (pollTimer) {
    clearInterval(pollTimer);
    pollTimer = null;
  }
}

function startPolling() {
  stopPolling();
  if (!canCheck()) return;
  pollTimer = setInterval(() => {
    if (AppState.currentState !== 'active') return;
    void checkForOtaUpdate();
  }, POLL_MS);
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Baixa a update com retries — rede instável costuma falhar na 1ª. */
async function downloadUpdate() {
  if (downloaded) return true;
  if (fetching) {
    while (fetching) await sleep(400);
    return downloaded;
  }
  fetching = true;
  try {
    let lastError = null;
    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        await Updates.fetchUpdateAsync();
        downloaded = true;
        return true;
      } catch (error) {
        lastError = error;
        await sleep(900 * (attempt + 1));
      }
    }
    if (lastError) throw lastError;
    return false;
  } finally {
    fetching = false;
  }
}

async function applyUpdate() {
  for (let round = 0; round < 2; round += 1) {
    try {
      if (round > 0) downloaded = false;
      // download em paralelo que falhou devolve false sem lançar: reload aí só reabria a versão velha
      if (!(await downloadUpdate())) throw new Error('update não baixou');
      await Updates.reloadAsync();
      return;
    } catch (_error) {
      if (round === 0) {
        const choice = await softDialog({
          title: 'Ainda não baixou',
          message:
            'A versão nova não entrou neste celular. Confere o Wi‑Fi, toca em Tentar de novo, ou fecha o app por completo e abre outra vez.',
          buttons: [
            { id: 'ok', label: 'Beleza', role: 'cancel' },
            { id: 'retry', label: 'Tentar de novo', role: 'primary' },
          ],
        });
        if (choice !== 'retry') return;
        continue;
      }
      await softDialog({
        title: 'Ainda não baixou',
        message:
          'Não rolou de novo. Fecha o Nós Dois nos apps recentes, liga no Wi‑Fi e abre outra vez. Se insistir, reinstala o APK que o Elias mandar.',
        buttons: [{ id: 'ok', label: 'Beleza', role: 'primary' }],
      });
    }
  }
}

async function promptUpdate() {
  if (prompting) return;
  prompting = true;
  // Baixa enquanto o diálogo está aberto — “Atualizar” só aplica.
  void downloadUpdate().catch(() => {});
  try {
    const choice = await softDialog({
      title: 'Tem um carinho novo pra vocês',
      message: 'Uma versão mais fofinha do Nós Dois chegou. Atualiza agora ou deixa pra depois?',
      buttons: [
        { id: 'later', label: 'Depois, amor', role: 'cancel' },
        { id: 'now', label: 'Atualizar agora', role: 'primary' },
      ],
    });
    if (choice === 'now') {
      await applyUpdate();
    } else if (choice === 'later') {
      deferredUntil = Date.now() + DEFER_MS;
    }
  } finally {
    prompting = false;
  }
}

export async function checkForOtaUpdate({ force = false } = {}) {
  if (!canCheck() || checking || prompting) return false;
  if (!force && Date.now() < deferredUntil) return false;

  checking = true;
  try {
    const result = await Updates.checkForUpdateAsync();
    if (result.isAvailable) {
      await promptUpdate();
      return true;
    }
  } catch (_error) {
    // offline / servidor: silencioso
  } finally {
    checking = false;
  }
  return false;
}

/** Checa ao abrir, em primeiro plano de tempos em tempos, e ao voltar do segundo plano. */
export function startOtaUpdateChecks() {
  if (!canCheck()) return () => {};

  if (startTimer) clearTimeout(startTimer);
  startTimer = setTimeout(() => {
    void checkForOtaUpdate();
  }, FIRST_CHECK_MS);

  if (AppState.currentState === 'active') {
    startPolling();
  }

  if (appStateSub) {
    appStateSub.remove();
  }
  appStateSub = AppState.addEventListener('change', (state) => {
    if (state === 'active') {
      void checkForOtaUpdate();
      startPolling();
    } else {
      stopPolling();
    }
  });

  return () => {
    if (startTimer) {
      clearTimeout(startTimer);
      startTimer = null;
    }
    stopPolling();
    if (appStateSub) {
      appStateSub.remove();
      appStateSub = null;
    }
  };
}
