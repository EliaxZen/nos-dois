import { Platform } from 'react-native';
import { colors, themedTokens } from './colors';

export const font = Platform.select({
  web: 'Segoe UI',
  ios: 'System',
  android: 'sans-serif',
  default: undefined,
});

/** Display (Bricolage Grotesque, carregada em app/_layout). Peso vem do arquivo, não de fontWeight. */
export const displayFont = 'BricolageGrotesque_800ExtraBold';
export const displayFontBold = 'BricolageGrotesque_700Bold';

/** Escala de texto; a cor acompanha o tema ativo. */
export const type = themedTokens(() => ({
  display: {
    fontFamily: displayFont,
    fontSize: 42,
    lineHeight: 46,
    letterSpacing: -1.4,
    color: colors.ink,
  },
  title: {
    fontFamily: displayFont,
    fontSize: 30,
    lineHeight: 34,
    letterSpacing: -0.9,
    color: colors.ink,
  },
  titleSm: {
    fontFamily: displayFont,
    fontSize: 22,
    lineHeight: 28,
    letterSpacing: -0.5,
    color: colors.ink,
  },
  section: {
    fontFamily: displayFontBold,
    fontSize: 19,
    lineHeight: 24,
    letterSpacing: -0.3,
    color: colors.ink,
  },
  body: {
    fontFamily: font,
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '400',
    color: colors.ink,
  },
  bodyMuted: {
    fontFamily: font,
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '400',
    color: colors.muted,
  },
  label: {
    fontFamily: font,
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '600',
    color: colors.ink,
  },
  meta: {
    fontFamily: font,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '400',
    color: colors.muted,
  },
  caption: {
    fontFamily: font,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '700',
    letterSpacing: 0.6,
    color: colors.muted,
  },
  /** Texto de botão — 16 bold, sem quebrar o alvo de 48dp */
  button: {
    fontFamily: font,
    fontSize: 16,
    lineHeight: 20,
    fontWeight: '800',
    letterSpacing: 0.2,
    color: colors.ink,
  },
  /** Chips e pills — 13 em vez de 12: legível no Android sem escalar o layout */
  chip: {
    fontFamily: font,
    fontSize: 13,
    lineHeight: 17,
    fontWeight: '600',
    color: colors.ink,
  },
  /** Números de calendário (faixa de dias) */
  numeral: {
    fontFamily: font,
    fontSize: 18,
    lineHeight: 22,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    color: colors.ink,
  },
  /** Código do casal (ABC-DEF) — grande, espaçado, tabular */
  code: {
    fontFamily: displayFont,
    fontSize: 34,
    lineHeight: 40,
    letterSpacing: 4,
    fontVariant: ['tabular-nums'],
    color: colors.ink,
  },
}));
