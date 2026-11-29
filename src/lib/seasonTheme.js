import { colors } from '../theme/colors.js';

/** Tons extras por estação — sem trocar a marca papel/coral. */
export function seasonAccent(theme = 'auto', date = new Date()) {
  let key = theme;
  if (!key || key === 'auto') {
    const m = date.getMonth();
    if (m >= 11 || m <= 1) key = 'summer';
    else if (m >= 2 && m <= 4) key = 'autumn';
    else if (m >= 5 && m <= 7) key = 'winter';
    else key = 'spring';
  }
  const map = {
    summer: { wash: colors.peach, ink: colors.roseDark, label: 'verão' },
    autumn: { wash: colors.peach, ink: colors.goldDark, label: 'outono' },
    winter: { wash: colors.mist, ink: colors.lilacDark, label: 'inverno' },
    spring: { wash: colors.blush, ink: colors.roseDark, label: 'primavera' },
    anniversary: { wash: colors.lilacSoft, ink: colors.lilacDark, label: 'nosso dia' },
  };
  return map[key] || map.spring;
}
