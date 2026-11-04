import { colors } from './colors';

export const people = {
  elias: { id: 'elias', name: 'Elias', color: colors.lilac, initial: 'E' },
  erica: { id: 'erica', name: 'Érica', color: colors.rose, initial: 'É' },
};

export function personName(id) {
  return people[id] ? people[id].name : 'Nós dois';
}

export function otherPerson(id) {
  return id === 'elias' ? people.erica : people.elias;
}

export function personColor(id) {
  if (id === 'elias') return colors.lilac;
  if (id === 'erica') return colors.rose;
  return colors.gold;
}

export function greeting() {
  const hour = new Date().getHours();
  if (hour < 5) return 'Boa madrugada';
  if (hour < 12) return 'Bom dia';
  if (hour < 18) return 'Boa tarde';
  return 'Boa noite';
}

/** Segunda linha opcional — só quando o momento pede, sem fofura forçada. */
export function greetingAside() {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 7) return 'cedo, sem pressa';
  if (hour >= 21 || hour < 5) return 'o cantinho ainda está aberto';
  return null;
}
