/** Brand palette — cream / rose / lilac. Do not replace with generic SaaS purple. */
export const colors = {
  bg: '#F8F1EA',
  card: '#FFFCFA',
  ink: '#2F2723',
  muted: '#6B5A54',
  rose: '#D46A86',
  /** Texto/fundo forte da marca: ≥4.5:1 com branco e sobre todos os washes (blush, peach, alertSoft). */
  roseDark: '#A9445F',
  lilac: '#9A7BB8',
  /** Lilás com contraste AA (texto branco em cima, ou texto sobre lilacSoft). */
  lilacDark: '#76589A',
  teal: '#3D6B66',
  gold: '#D4A05A',
  /** Dourado com contraste AA — "Nós dois" selecionado. */
  goldDark: '#86601F',
  border: '#EBDCD2',
  white: '#FFFFFF',
  danger: '#B42318',
  peach: '#F6E2D6',
  soft: '#FFF7F2',
  mist: '#F3E6F0',
  blush: '#FBE8EE',
  lilacSoft: '#EEE4F5',
  /** Feedback washes — keep tinted, never raw gray */
  alertSoft: '#F8E4E6',
  okSoft: '#E7F0EE',
  warnSoft: '#FFF4D6',
  warnInk: '#7A5B14',
  roseLine: '#E8B8C4',
  /** Linha pressionada (fundo de row ao tocar) e véu de diálogo */
  pressed: 'rgba(169, 68, 95, 0.08)',
  scrim: 'rgba(47, 39, 35, 0.42)',
};

/** Cor de identidade → versão sólida com texto branco AA (chips ativos, nomes sobre wash). */
export function solidOf(color) {
  if (color === colors.rose) return colors.roseDark;
  if (color === colors.lilac) return colors.lilacDark;
  if (color === colors.gold) return colors.goldDark;
  return color;
}
