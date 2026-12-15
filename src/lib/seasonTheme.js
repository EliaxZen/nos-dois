import { colors, getScheme } from '../theme/colors.js';

/**
 * Tema da estação (escolhido pelo casal, sincroniza pelo bag): pinta o topo da Home, as manchas do fundo
 * de todas as telas e o marca-texto dos títulos — sem trocar a marca papel/coral nem as cores de cada pessoa.
 * Cada estação tem versão clara e escura (o tema claro/escuro é do celular; a estação é do casal).
 */
export const SEASON_KEYS = ['auto', 'summer', 'autumn', 'winter', 'spring', 'anniversary'];

const SEASONS = {
  summer: {
    label: 'verão',
    light: {
      hero: ['#FFC83D', '#FF9B7A'],
      mark: '#FFC83D',
      blobs: ['rgba(255, 107, 87, 0.20)', 'rgba(255, 200, 61, 0.30)', 'rgba(255, 155, 122, 0.24)'],
    },
    dark: {
      hero: ['#6E4C05', '#80301F'],
      mark: 'rgba(255, 200, 61, 0.42)',
      blobs: ['rgba(255, 107, 87, 0.14)', 'rgba(255, 200, 61, 0.12)', 'rgba(255, 155, 122, 0.10)'],
    },
  },
  autumn: {
    label: 'outono',
    light: {
      hero: ['#FFB347', '#E0875E'],
      mark: '#FFB347',
      blobs: ['rgba(224, 135, 94, 0.24)', 'rgba(184, 115, 51, 0.16)', 'rgba(255, 179, 71, 0.30)'],
    },
    dark: {
      hero: ['#6A3A12', '#3B2A14'],
      mark: 'rgba(255, 179, 71, 0.42)',
      blobs: ['rgba(224, 135, 94, 0.14)', 'rgba(184, 115, 51, 0.14)', 'rgba(255, 179, 71, 0.10)'],
    },
  },
  winter: {
    label: 'inverno',
    light: {
      hero: ['#C9D6FF', '#8FA6FF'],
      mark: '#B8C8FF',
      blobs: ['rgba(91, 124, 255, 0.20)', 'rgba(143, 166, 255, 0.22)', 'rgba(17, 128, 106, 0.12)'],
    },
    dark: {
      hero: ['#1E2B5E', '#2A2152'],
      mark: 'rgba(143, 166, 255, 0.42)',
      blobs: ['rgba(91, 124, 255, 0.16)', 'rgba(143, 166, 255, 0.10)', 'rgba(78, 211, 177, 0.08)'],
    },
  },
  spring: {
    label: 'primavera',
    light: {
      hero: ['#FFC2D6', '#B5EBC8'],
      mark: '#FFC2D6',
      blobs: ['rgba(255, 143, 177, 0.22)', 'rgba(17, 128, 106, 0.14)', 'rgba(255, 200, 61, 0.24)'],
    },
    dark: {
      hero: ['#4A2138', '#163D2E'],
      mark: 'rgba(255, 143, 177, 0.40)',
      blobs: ['rgba(255, 143, 177, 0.14)', 'rgba(78, 211, 177, 0.10)', 'rgba(255, 200, 61, 0.08)'],
    },
  },
  anniversary: {
    label: 'nosso dia',
    light: {
      hero: ['#FF9AAE', '#B9A2FF'],
      mark: '#FFB3C1',
      blobs: ['rgba(255, 107, 87, 0.22)', 'rgba(185, 162, 255, 0.26)', 'rgba(255, 154, 174, 0.24)'],
    },
    dark: {
      hero: ['#57203A', '#33275E'],
      mark: 'rgba(255, 154, 174, 0.42)',
      blobs: ['rgba(255, 107, 87, 0.16)', 'rgba(185, 162, 255, 0.14)', 'rgba(255, 154, 174, 0.10)'],
    },
  },
};

/** Estação do hemisfério sul pelo mês. */
export function seasonForDate(date = new Date()) {
  const m = date.getMonth();
  if (m >= 11 || m <= 1) return 'summer';
  if (m >= 2 && m <= 4) return 'autumn';
  if (m >= 5 && m <= 7) return 'winter';
  return 'spring';
}

function isoOf(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Marco que cai hoje: a própria data, ou o "mesmo dia" de um marco de amor que já passou (aniversário de namoro).
 * Devolve o marco ou null.
 */
export function milestoneToday(milestones, date = new Date()) {
  const today = isoOf(date);
  const monthDay = today.slice(5);
  const list = Array.isArray(milestones) ? milestones : [];
  return (
    list.find((m) => {
      if (!m || m.deleted || typeof m.date !== 'string') return false;
      if (m.date === today) return true;
      return (m.kind || 'love') === 'love' && m.date < today && m.date.slice(5) === monthDay;
    }) || null
  );
}

/** Chave efetiva: 'auto' vira a estação do mês, ou 'anniversary' no dia de um marco de vocês. */
export function resolveSeasonKey(theme = 'auto', date = new Date(), milestones = null) {
  if (theme && theme !== 'auto' && SEASONS[theme]) return theme;
  if (milestoneToday(milestones, date)) return 'anniversary';
  return seasonForDate(date);
}

/**
 * Tons da estação no tema ativo.
 * { key, label, hero: [de, até], mark, blobs: [3], wash, ink }
 * `wash`/`ink` ficam por compatibilidade (wash = 2ª cor do topo; ink = cor de destaque para texto).
 */
export function seasonAccent(theme = 'auto', date = new Date(), milestones = null) {
  const key = resolveSeasonKey(theme, date, milestones);
  const season = SEASONS[key] || SEASONS.spring;
  const scheme = getScheme() === 'dark' ? 'dark' : 'light';
  const tones = season[scheme];
  const inkByKey = {
    summer: colors.roseDark,
    autumn: colors.goldDark,
    winter: colors.lilacDark,
    spring: colors.teal,
    anniversary: colors.roseDark,
  };
  return {
    key,
    label: season.label,
    hero: tones.hero,
    mark: tones.mark,
    blobs: tones.blobs,
    wash: tones.hero[1],
    ink: inkByKey[key] || colors.roseDark,
  };
}

/** Rótulo do chip do seletor. */
export function seasonChipLabel(key) {
  return key === 'auto' ? 'auto' : (SEASONS[key] || SEASONS.spring).label;
}
