import AsyncStorage from '@react-native-async-storage/async-storage';

/** DI-01: novidades mostradas uma vez depois de cada atualização (OTA ou APK). Trocar o id a cada release. */
export const NEWS = {
  id: '2.0-ota-7',
  title: 'Novidades no cantinho',
  items: [
    'No detalhe do plano: Duplicar (cria uma cópia numa data nova) e Compartilhar (manda o plano para o calendário).',
    'Planos com fotos de lembrança mostram a foto grande no detalhe.',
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
