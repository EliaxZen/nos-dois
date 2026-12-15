import AsyncStorage from '@react-native-async-storage/async-storage';

/** DI-01: novidades mostradas uma vez depois de cada atualização (OTA ou APK). Trocar o id a cada release. */
export const NEWS = {
  id: '2.0-ota-3',
  title: 'Novidades no cantinho',
  items: [
    'Apagou um plano sem querer? Aparece "Desfazer" por 6 segundos.',
    'Pergunta do dia: a resposta vem num envelope — só abre quando os dois responderem.',
    'A sugestão de programa agora muda com o tempo: chuva, calor ou frio.',
    'Em Ajustes, "Buscar atualização" avisa se precisa baixar o app novo (APK).',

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
