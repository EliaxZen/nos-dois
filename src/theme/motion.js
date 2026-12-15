/**
 * Motion tokens, no espírito das molas do iOS (SwiftUI .smooth / .snappy / .bouncy).
 * Molas com `duration` (tempo percebido) + `dampingRatio` (1 = sem quique, < 1 = quica).
 * Regras: press afunda na sombra e volta com quique curto; entrada só em troca de estado ou 1ª vez;
 * reduced motion = estado final sem animar (nas call sites); loops param com reduced motion.
 */
export const motion = {
  pressMs: 120,
  enterMs: 260,
  exitMs: 180,
  sheetMs: 300,
  pressScale: 0.97,
  /** Cards largos e rows: quase nada de squish */
  pressScaleSoft: 0.985,
  enterDistance: 10,
  /** Atraso por item numa lista, com teto — sem "grand entrance" */
  staggerMs: 35,
  staggerMaxMs: 175,
  easeOut: [0.23, 1, 0.32, 1],
  /** Curva de saída do iOS (rápida no começo, some sem arrastar) */
  easeIn: [0.4, 0, 1, 1],
  spring: {
    /** .smooth — entradas, troca de conteúdo, reacomodar listas */
    smooth: { duration: 420, dampingRatio: 1 },
    /** .snappy — seleção, indicador que desliza, diálogos */
    snappy: { duration: 340, dampingRatio: 0.86 },
    /** .bouncy — celebração, carimbo do dia, coração */
    bouncy: { duration: 480, dampingRatio: 0.62 },
    /** dedo encostou: afunda rápido, sem quique */
    press: { duration: 200, dampingRatio: 1 },
    /** dedo soltou: volta e passa um tiquinho do ponto (quique de borracha) */
    release: { duration: 420, dampingRatio: 0.58 },
    /** folhas e cards que levantam no long-press */
    lift: { duration: 380, dampingRatio: 0.78 },
  },
  /** Seleção de dia / chip — spring curto, sem bounce */
  selectSpring: { duration: 340, dampingRatio: 0.86 },
  selectPulse: 1.06,
};
