import { AppState, Platform } from 'react-native';
import * as Updates from 'expo-updates';
import { Directory, File, Paths } from 'expo-file-system';
import { getContentUriAsync } from 'expo-file-system/legacy';
import * as IntentLauncher from 'expo-intent-launcher';
import { softDialog } from '../ui/softDialogBus';
import { isNewerVersion } from './version';

// APK novo (mudança nativa) sai como GitHub Release: o app vê, baixa e abre o instalador do Android.
const LATEST_URL = 'https://api.github.com/repos/EliaxZen/nos-dois/releases/latest';
const RECHECK_MS = 6 * 60 * 60 * 1000; // API sem token: 60 req/h por IP
const FIRST_CHECK_MS = 4000;

let lastCheck = 0;
let busy = false;
let skippedTag = '';

function installedVersion() {
  // runtimeVersion = appVersion do APK instalado (OTA não muda isso)
  return Updates.runtimeVersion || '';
}

async function installApk(url, tag) {
  const dir = new Directory(Paths.cache, 'apk');
  if (!dir.exists) dir.create({ intermediates: true });
  const target = new File(dir, `nos-dois-${tag}.apk`);
  // sempre baixa de novo: um download cortado no meio deixaria um APK quebrado no cache
  const file = await File.downloadFileAsync(url, target, { idempotent: true });
  const contentUri = await getContentUriAsync(file.uri);
  await IntentLauncher.startActivityAsync('android.intent.action.VIEW', {
    data: contentUri,
    flags: 1, // FLAG_GRANT_READ_URI_PERMISSION
    type: 'application/vnd.android.package-archive',
  });
}

export async function checkForApkUpdate({ manual = false } = {}) {
  if (Platform.OS !== 'android' || __DEV__ || busy) return false;
  if (!manual && Date.now() - lastCheck < RECHECK_MS) return false;
  busy = true;
  lastCheck = Date.now();
  try {
    const res = await fetch(LATEST_URL, { headers: { Accept: 'application/vnd.github+json' } });
    if (!res.ok) return false;
    const release = await res.json();
    const tag = String((release && release.tag_name) || '');
    const asset = ((release && release.assets) || []).find((a) => /\.apk$/i.test(a.name || ''));
    if (!asset || !isNewerVersion(tag, installedVersion())) return manual ? 'uptodate' : false;
    if (!manual && skippedTag === tag) return false;
    const choice = await softDialog({
      title: 'Versão nova do app',
      message: `A ${tag.replace(/^v/i, '')} chegou e mexe no app por dentro: esta versão precisa do APK novo (atualização rápida não chega nela). Baixa aqui mesmo e o Android pede pra instalar por cima — nada se perde.`,
      buttons: [
        { id: 'later', label: 'Depois', role: 'cancel' },
        { id: 'now', label: 'Baixar e instalar', role: 'primary' },
      ],
    });
    if (choice !== 'now') {
      skippedTag = tag;
      return false;
    }
    await installApk(asset.browser_download_url, tag);
    return true;
  } catch (_error) {
    if (manual) {
      await softDialog({
        title: 'Não deu pra baixar',
        message:
          'Confere a internet e tenta de novo. Se o Android pedir, libera "instalar apps desconhecidos" pro Nós Dois.',
        buttons: [{ id: 'ok', label: 'Beleza', role: 'primary' }],
      });
    }
    return false;
  } finally {
    busy = false;
  }
}

export function startApkUpdateChecks() {
  if (Platform.OS !== 'android' || __DEV__) return () => {};
  const timer = setTimeout(() => void checkForApkUpdate(), FIRST_CHECK_MS);
  const sub = AppState.addEventListener('change', (state) => {
    if (state === 'active') void checkForApkUpdate();
  });
  return () => {
    clearTimeout(timer);
    sub.remove();
  };
}
