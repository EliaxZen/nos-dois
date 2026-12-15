import AsyncStorage from '@react-native-async-storage/async-storage';

/** DI-01: novidades mostradas uma vez depois de cada atualização (OTA ou APK). Trocar o id a cada release. */
export const NEWS = {
  id: '2.0-ota-4',
  title: 'Novidades no cantinho',
  items: [
    'Toque num plano para ver tudo o que vocês combinaram, num detalhe que dá zoom a partir do card.',
    'Para fechar, é só puxar o detalhe para baixo.',
    'Para editar ou apagar, segure o card (ou toque em Editar dentro do detalhe).',
  ],
};

const KEY = 'nosdois:seenNews';

export function newsMessage(news = NEWS) {
  return news.items.map((line) => `• ${line}`).join('\n');
}

/** true uma vez por id; marca como visto na hora (não reaparece se fechar o app). */
export async function takeUnseenNews(news = NEWS) {
  try {
    const seen = await AsyncStorage.getItem(KEY);
    if (seen === news.id) return false;
    await AsyncStorage.setItem(KEY, news.id);
    return true;
  } catch (_error) {
    return false;
  }
}
