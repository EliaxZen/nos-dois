import AsyncStorage from '@react-native-async-storage/async-storage';

/** DI-01: novidades mostradas uma vez depois de cada atualização (OTA ou APK). Trocar o id a cada release. */
export const NEWS = {
  id: '2.0-ota-2',
  title: 'Novidades no cantinho',
  items: [
    'Tema escuro: em Ajustes › Aparência, escolha Claro, Escuro ou Automático (escuro das 19h às 6h).',
    'Tema da estação de verdade: cada estação pinta o topo, o fundo e os títulos com cores próprias.',
    'No dia de uma data especial de vocês, o app entra sozinho no tema "nosso dia".',
    'O seletor de estação no Cantinho+ mostra a cor de cada tema antes de escolher.',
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
