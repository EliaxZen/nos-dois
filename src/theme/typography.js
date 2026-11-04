import { Platform } from 'react-native';
import { colors } from './colors';

export const font = Platform.select({
  web: 'Segoe UI',
  ios: 'System',
  android: 'sans-serif',
  default: undefined,
});

export const type = {
  display: {
    fontFamily: font,
    fontSize: 36,
    lineHeight: 42,
    fontWeight: '700',
    letterSpacing: -0.7,
    color: colors.ink,
  },
  title: {
    fontFamily: font,
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '700',
    letterSpacing: -0.4,
    color: colors.ink,
  },
  titleSm: {
    fontFamily: font,
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '700',
    letterSpacing: -0.3,
    color: colors.ink,
  },
  section: {
    fontFamily: font,
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '700',
    letterSpacing: -0.2,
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
    fontWeight: '600',
    color: colors.muted,
  },
};
