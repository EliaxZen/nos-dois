import { asObject } from './safe.js';

/** JO-02: "quanto eu te conheço" — cada um responde por si e chuta o outro. */
export const QUIZ = [
  { id: 'delivery', q: 'Delivery de sexta?', options: ['Pizza', 'Japonês', 'Hambúrguer', 'Comida de mãe'] },
  {
    id: 'domingo',
    q: 'Domingo perfeito?',
    options: ['Sofá e filme', 'Rolê na rua', 'Praia/parque', 'Dormir até tarde'],
  },
  { id: 'viagem', q: 'Viagem dos sonhos?', options: ['Praia', 'Montanha', 'Cidade grande', 'Interior'] },
  { id: 'carinho', q: 'Carinho que mais pega?', options: ['Abraço', 'Bilhete', 'Comidinha', 'Tempo junto'] },
  { id: 'briga', q: 'Depois de uma briguinha, precisa de…', options: ['Espaço', 'Conversa já', 'Abraço', 'Comida'] },
  { id: 'filme', q: 'Filme pra hoje?', options: ['Comédia', 'Romance', 'Terror', 'Documentário'] },
  { id: 'manha', q: 'De manhã você é…', options: ['Acorda rindo', 'Não fala comigo', 'Café primeiro', 'Soneca x5'] },
  {
    id: 'presente',
    q: 'Presente que acerta sempre?',
    options: ['Experiência', 'Algo feito à mão', 'Comida boa', 'Livro/jogo'],
  },
  { id: 'festa', q: 'Numa festa você…', options: ['Dança tudo', 'Fica no cantinho', 'Faz amizade', 'Vai embora cedo'] },
  { id: 'medo', q: 'Medo bobo?', options: ['Barata', 'Altura', 'Escuro', 'Ligação de número desconhecido'] },
];

function pick(a, b) {
  if (!a) return b || undefined;
  if (!b) return a;
  return (b.at || 0) >= (a.at || 0) ? b : a;
}

/** Por pergunta e por pessoa, o mais novo vence — um nunca apaga a resposta do outro. */
export function mergeQuiz(left, right) {
  const l = asObject(left, {});
  const r = asObject(right, {});
  const out = {};
  new Set([...Object.keys(l), ...Object.keys(r)]).forEach((id) => {
    const a = asObject(l[id], {});
    const b = asObject(r[id], {});
    const row = {};
    ['elias', 'erica'].forEach((p) => {
      const v = pick(a[p], b[p]);
      if (v) row[p] = v;
    });
    out[id] = row;
  });
  return out;
}

const done = (e) => !!(e && e.self != null && e.guess != null);

/** Próxima pergunta que `who` ainda não respondeu (ou null se fez todas). */
export function nextQuizQuestion(quiz, who) {
  const q = asObject(quiz, {});
  return QUIZ.find((item) => !done(asObject(q[item.id], {})[who])) || null;
}

/** Só revela quando os dois responderam a pergunta. Acerto = meu chute bate com a resposta do outro. */
export function quizResults(quiz, who, other) {
  const q = asObject(quiz, {});
  return QUIZ.filter((item) => done(asObject(q[item.id], {})[who]) && done(asObject(q[item.id], {})[other])).map(
    (item) => {
      const me = q[item.id][who];
      const them = q[item.id][other];
      return {
        id: item.id,
        q: item.q,
        myGuess: item.options[me.guess],
        theirSelf: item.options[them.self],
        theirGuess: item.options[them.guess],
        mySelf: item.options[me.self],
        iGotIt: me.guess === them.self,
        theyGotIt: them.guess === me.self,
      };
    }
  );
}

/** Quantas eu já respondi e o outro ainda não (pra dizer "esperando"). */
export function quizWaiting(quiz, who, other) {
  const q = asObject(quiz, {});
  return QUIZ.filter((item) => done(asObject(q[item.id], {})[who]) && !done(asObject(q[item.id], {})[other])).length;
}
