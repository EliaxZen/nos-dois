/** Motion tokens — keep UI under 300ms; honor reduced motion at call sites */
export const motion = {
  pressMs: 120,
  enterMs: 280,
  sheetMs: 300,
  pressScale: 0.97,
  enterDistance: 10,
  easeOut: [0.23, 1, 0.32, 1],
  /** Seleção de dia / chip — spring curto, sem bounce */
  selectSpring: { duration: 180, dampingRatio: 1 },
  selectPulse: 1.045,
};
