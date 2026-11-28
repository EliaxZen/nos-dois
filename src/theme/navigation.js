import { DefaultTheme } from '@react-navigation/native';
import { colors } from './colors';

/** Tema claro fixo — ignora modo noturno do celular. */
export const nosDoisNavigationTheme = {
  ...DefaultTheme,
  dark: false,
  colors: {
    ...DefaultTheme.colors,
    primary: colors.rose,
    background: colors.bg,
    card: colors.bg,
    text: colors.ink,
    border: colors.border,
    notification: colors.rose,
  },
};
