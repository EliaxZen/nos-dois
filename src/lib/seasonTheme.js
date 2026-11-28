import { colors } from '../theme/colors.js';

/** Tons extras por estação — sem trocar a marca cream/rose. */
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
    autumn: { wash: '#F3E0D0', ink: '#8A5A3A', label: 'outono' },
    winter: { wash: colors.mist, ink: colors.lilac, label: 'inverno' },
    spring: { wash: colors.blush, ink: colors.rose, label: 'primavera' },
    anniversary: { wash: colors.lilacSoft, ink: colors.lilac, label: 'nosso dia' },
  };
  return map[key] || map.spring;
}
