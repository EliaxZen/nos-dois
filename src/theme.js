import { Platform } from 'react-native';

export const colors = {
  bg: '#F8F1EA',
  card: '#FFFCFA',
  ink: '#2F2723',
  muted: '#8A766E',
  rose: '#D46A86',
  roseDark: '#B04A68',
  lilac: '#9A7BB8',
  teal: '#3D6B66',
  gold: '#D4A05A',
  border: '#EBDCD2',
  white: '#FFFFFF',
  danger: '#B42318',
  peach: '#F6E2D6',
  soft: '#FFF7F2',
  mist: '#F3E6F0',
  blush: '#FBE8EE',
  lilacSoft: '#EEE4F5',
};

export const font = Platform.select({
  web: 'Segoe UI',
  ios: 'System',
  android: 'sans-serif',
  default: undefined,
});

export const shadow = {
  card: Platform.select({
    web: { boxShadow: '0 12px 28px rgba(154, 123, 184, 0.12)' },
    default: {
      shadowColor: '#9A7BB8',
      shadowOpacity: 0.14,
      shadowRadius: 14,
      shadowOffset: { width: 0, height: 6 },
      elevation: 3,
    },
  }),
  fab: Platform.select({
    web: { boxShadow: '0 14px 28px rgba(212, 106, 134, 0.38)' },
    default: {
      shadowColor: '#D46A86',
      shadowOpacity: 0.36,
      shadowRadius: 14,
      shadowOffset: { width: 0, height: 8 },
      elevation: 7,
    },
  }),
};

export function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'bom dia';
  if (hour < 18) return 'boa tarde';
  return 'boa noite';
}

export const people = {
  elias: { id: 'elias', name: 'Elias', color: '#9A7BB8', initial: 'E' },
  erica: { id: 'erica', name: 'Érica', color: '#D46A86', initial: 'É' },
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
