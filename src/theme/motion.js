/**
 * Motion tokens — UI sempre < 300ms; reduced motion = estado final sem animar (nas call sites).
 * Regras: press = escala curta em botões / fundo em rows; entrada só em troca de estado ou 1ª vez;
 * loops (pulso, respiração) param com reduced motion.
 */
export const motion = {
  pressMs: 120,
  enterMs: 260,
  sheetMs: 300,
  pressScale: 0.97,
  /** Cards largos e rows: quase nada de squish */
  pressScaleSoft: 0.985,
  enterDistance: 8,
  /** Atraso por item numa lista, com teto — sem "grand entrance" */
  staggerMs: 30,
  staggerMaxMs: 120,
  easeOut: [0.23, 1, 0.32, 1],
  /** Seleção de dia / chip — spring curto, sem bounce */
  selectSpring: { duration: 180, dampingRatio: 1 },
  selectPulse: 1.045,
};
