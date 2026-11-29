import { daysBetween, isValidISODate } from './dates.js';

/** Perguntas leves — uma por dia, revelam quando os dois respondem. */
export const DAILY_QUESTIONS = [
  'O que te deixou quentinho hoje?',
  'Qual plano simples a gente ainda não fez?',
  'Uma comida que você topa dividir agora?',
  'Onde você se sente mais em casa comigo?',
  'Uma música nossa pra hoje?',
  'O que você quer lembrar deste mês?',
  'Um “obrigado” pequeno que ainda não saiu?',
  'Qual canto da cidade a gente deveria revisitar?',
  'Se o sábado fosse só nosso, o que rola?',
  'Uma coisa bobinha que eu faço e você gosta?',
];

/** JO-01: decks. `leves` é o deck de sempre (mesma ordem = mesma pergunta pra quem está na 1.0). */
export const QUESTION_DECKS = {
  leves: { label: 'Leves', icon: 'sunny-outline', questions: DAILY_QUESTIONS },
  apimentadas: {
    label: 'Apimentadas',
    icon: 'flame-outline',
    questions: [
      'Qual foi a última vez que eu te deixei sem graça (do jeito bom)?',
      'Uma roupa minha que você adora?',
      'Qual detalhe meu você repara e nunca falou?',
      'Um encontro surpresa que você toparia agora?',
      'O que te dá vontade de me beijar do nada?',
      'Qual lembrança nossa ainda te arrepia?',
      'Um elogio que você guarda pra hora certa?',
      'Onde seria o encontro perfeito só nosso?',
      'Qual mensagem minha você releu?',
      'O que eu faço que é charme sem eu perceber?',
    ],
  },
  futuro: {
    label: 'Futuro',
    icon: 'rocket-outline',
    questions: [
      'Uma viagem que a gente tem que fazer nos próximos anos?',
      'Como seria nosso domingo ideal daqui a 5 anos?',
      'Um hábito que você quer que a gente crie junto?',
      'Qual cidade você toparia morar comigo?',
      'Uma meta pequena nossa pra este ano?',
      'O que você quer que a gente aprenda juntos?',
      'Como você imagina nossa casa um dia?',
      'Um ritual nosso que você quer manter pra sempre?',
      'Que festa a gente ainda vai dar?',
      'O que você quer que eu lembre de você daqui a 10 anos?',
    ],
  },
  memorias: {
    label: 'Memórias',
    icon: 'images-outline',
    questions: [
      'Qual foi o primeiro momento que você pensou “é ela/ele”?',
      'Um rolê nosso que deu tudo errado e virou história?',
      'Qual foto nossa você mais gosta?',
      'Uma comida que lembra a gente?',
      'O dia em que você mais riu comigo?',
      'Uma música que toca e você lembra de mim?',
      'Qual foi nosso melhor fim de semana até agora?',
      'Uma conversa nossa que mudou algo em você?',
      'O que você lembra do nosso primeiro encontro?',
      'Um presente (qualquer) que marcou?',
    ],
  },
};

export function deckOf(id) {
  return QUESTION_DECKS[id] || QUESTION_DECKS.leves;
}

/** Gira pela lista dia a dia (soma de dígitos repetia a mesma pergunta em 01 e 10 do mês). */
export function questionForDate(iso, deckId = 'leves') {
  const list = deckOf(deckId).questions;
  if (!isValidISODate(iso)) return list[0];
  const n = daysBetween('2000-01-01', iso);
  return list[((n % list.length) + list.length) % list.length];
}

/**
 * Pergunta do dia: a que alguém já respondeu hoje fica fixa (trocar de deck no meio do dia
 * não deixa cada um respondendo uma coisa); senão a do deck escolhido.
 */
export function questionOfDay(day, iso, deckId) {
  const answered = ['elias', 'erica'].map((id) => day && day[id] && day[id].q).find(Boolean);
  return answered || questionForDate(iso, deckId);
}

/** JO-01: histórico lado a lado — só dias em que os dois responderam (resposta só revela assim). */
export function answeredHistory(log, todayIso, limit = 30) {
  return Object.keys(log || {})
    .filter((d) => d < todayIso && log[d] && log[d].elias && log[d].elias.text && log[d].erica && log[d].erica.text)
    .sort((a, b) => b.localeCompare(a))
    .slice(0, limit)
    .map((date) => ({
      date,
      q: log[date].elias.q || log[date].erica.q || questionForDate(date),
      elias: log[date].elias.text,
      erica: log[date].erica.text,
    }));
}
