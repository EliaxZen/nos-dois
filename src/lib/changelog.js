import AsyncStorage from '@react-native-async-storage/async-storage';

/** DI-01: novidades mostradas uma vez depois de cada atualização (OTA ou APK). Trocar o id a cada release. */
export const NEWS = {
  id: '2.0-ota-1',
  title: 'Novidades no cantinho',
  items: [
    'Convite por link com chave forte — e dá pra trocar a chave em Ajustes.',
    'Bolinha de sync que diz a verdade: enviando, sincronizado há Xs ou sem internet.',
    'Se os dois editam o mesmo plano, título de um e hora do outro ficam os dois.',
    'Pergunta do dia em decks (leves, apimentadas, futuro, memórias) e respostas antigas lado a lado.',
    '"Quanto eu te conheço" e "Quando fica bom?" (votação de datas) no Cantinho+.',
    'Aviso de "hora de sair" e botões Adiar 10 min / Feito nas notificações.',
    '"Neste dia" na Home lembra o que vocês fizeram há 1 ano ou mais.',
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
