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

/** Gira pela lista dia a dia (soma de dígitos repetia a mesma pergunta em 01 e 10 do mês). */
export function questionForDate(iso) {
  if (!isValidISODate(iso)) return DAILY_QUESTIONS[0];
  const n = daysBetween('2000-01-01', iso);
  return DAILY_QUESTIONS[((n % DAILY_QUESTIONS.length) + DAILY_QUESTIONS.length) % DAILY_QUESTIONS.length];
}
