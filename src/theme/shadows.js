import { Platform } from 'react-native';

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
    web: { boxShadow: '0 14px 28px rgba(176, 74, 104, 0.38)' },
    default: {
      shadowColor: '#B04A68',
      shadowOpacity: 0.36,
      shadowRadius: 14,
      shadowOffset: { width: 0, height: 8 },
      elevation: 7,
    },
  }),
};
