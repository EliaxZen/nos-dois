import { colors, themedTokens } from './colors';

/**
 * Elevação em `boxShadow` (RN 0.76+ / nova arquitetura, igual no web).
 * Sombra dura deslocada, sem blur — cara de adesivo/recorte de papel. No escuro a sombra é clara (cor da linha).
 */
export const shadow = themedTokens(() => ({
  card: { boxShadow: `3px 3px 0px ${colors.line}` },
  raised: { boxShadow: `6px 6px 0px ${colors.line}` },
  fab: { boxShadow: `4px 4px 0px ${colors.line}` },
}));

/** Sombra dura avulsa no tema ativo: hardShadow(4) → '4px 4px 0px <linha>'. */
export function hardShadow(size = 3, color) {
  return `${size}px ${size}px 0px ${color || colors.line}`;
}
