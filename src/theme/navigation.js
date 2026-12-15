import { DarkTheme, DefaultTheme } from '@react-navigation/native';
import { colors } from './colors';

/** Tema do React Navigation no tema ativo (claro ou escuro do app — não segue o modo noturno do celular). */
export function nosDoisNavigationTheme(scheme = 'light') {
  const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
  return {
    ...base,
    dark: scheme === 'dark',
    colors: {
      ...base.colors,
      primary: colors.rose,
      background: colors.bg,
      card: colors.bg,
      text: colors.ink,
      border: colors.border,
      notification: colors.rose,
    },
  };
}
