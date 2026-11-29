/**
 * Brand palette — neo-brutalista pop: papel creme, tinta preta, cores vivas chapadas.
 * Érica = coral, Elias = cobalto, Nós dois = amarelo. Bordas e sombras duras em `line`.
 */
export const colors = {
  bg: '#FFF4E0',
  card: '#FFFFFF',
  ink: '#141210',
  muted: '#57514A',
  /** Linha forte (bordas grossas e sombra dura) */
  line: '#141210',
  rose: '#FF6B57',
  /** Texto/fundo forte da marca: ≥4.5:1 com branco e sobre todos os washes (blush, peach, alertSoft). */
  roseDark: '#C2341F',
  lilac: '#5B7CFF',
  /** Cobalto com contraste AA (texto branco em cima, ou texto sobre lilacSoft). */
  lilacDark: '#2F49C9',
  teal: '#11806A',
  gold: '#FFC83D',
  /** Dourado com contraste AA — "Nós dois" selecionado. */
  goldDark: '#7A5200',
  border: '#141210',
  white: '#FFFFFF',
  danger: '#C21F1F',
  peach: '#FFE2B8',
  soft: '#FFF9EE',
  mist: '#E4E9FF',
  blush: '#FFE0D9',
  lilacSoft: '#E1E7FF',
  /** Feedback washes — keep tinted, never raw gray */
  alertSoft: '#FFD9D2',
  okSoft: '#D3F2E8',
  warnSoft: '#FFEFB0',
  warnInk: '#6B4A00',
  roseLine: '#FFAE9F',
  /** Linha pressionada (fundo de row ao tocar) e véu de diálogo */
  pressed: 'rgba(20, 18, 16, 0.06)',
  scrim: 'rgba(20, 18, 16, 0.55)',
};

/** Cor de identidade → versão sólida com texto branco AA (chips ativos, nomes sobre wash). */
export function solidOf(color) {
  if (color === colors.rose) return colors.roseDark;
  if (color === colors.lilac) return colors.lilacDark;
  if (color === colors.gold) return colors.goldDark;
  return color;
}
