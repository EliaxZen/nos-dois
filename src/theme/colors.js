/**
 * Brand palette — neo-brutalista pop: papel creme, tinta preta, cores vivas chapadas.
 * Érica = coral, Elias = cobalto, Nós dois = amarelo. Bordas e sombras duras em `line`.
 *
 * Duas paletas com as MESMAS chaves: `light` (papel creme) e `dark` (papel escuro, tinta creme, sombra clara).
 * `colors` lê sempre a paleta ativa (getters), então `colors.ink` dentro de `themedStyles(() => …)`
 * ou no render já sai na cor certa. Troque com `setScheme` (src/theme/scheme.js cuida do modo escolhido).
 *
 * Regras de uso:
 * - `ink` / `muted` / `line`: texto e borda sobre papel (`bg`, `card`, washes).
 * - `onPop`: texto/ícone em cima de cor viva chapada (coral, amarelo, cobalto) — escuro nos dois temas.
 * - `inkOn`: texto em cima de um bloco pintado de `ink` (invertido).
 * - `roseDark` / `lilacDark` / `goldDark` / `teal` / `danger` / `warnInk`: cor de destaque para TEXTO e ícone
 *   (clareiam no escuro). Para FUNDO sólido com texto branco use `*Solid` (iguais nos dois temas) ou `solidOf`.
 */
export const palettes = {
  light: {
    bg: '#FFF4E0',
    card: '#FFFFFF',
    /** Folhas e diálogos acima dos cards: no escuro um degrau mais claro (elevação por claridade) */
    raised: '#FFFFFF',
    ink: '#141210',
    muted: '#57514A',
    /** Linha forte (bordas grossas e sombra dura) */
    line: '#141210',
    rose: '#FF6B57',
    /** Texto/ícone de destaque coral: ≥4.5:1 sobre papel e washes. */
    roseDark: '#B52F1B',
    lilac: '#5B7CFF',
    /** Texto/ícone de destaque cobalto. */
    lilacDark: '#2F49C9',
    /** Texto/ícone verde (4.5:1 no papel creme) */
    teal: '#0D735F',
    gold: '#FFC83D',
    /** Texto dourado com contraste AA. */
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
    /** Texto em cima de cor viva (coral, amarelo, cobalto) */
    onPop: '#141210',
    /** Texto em cima de bloco `ink` */
    inkOn: '#FFFFFF',
    /** Fundos sólidos com texto branco (AA) — iguais nos dois temas */
    roseSolid: '#C2341F',
    lilacSolid: '#2F49C9',
    goldSolid: '#7A5200',
    tealSolid: '#11806A',
    dangerSolid: '#C21F1F',
    /** Bloco do código do casal (sempre escuro) */
    codeBg: '#141210',
    /** Marca-texto atrás de títulos de seção */
    mark: '#FFC83D',
    /** Dia desabilitado no calendário */
    disabledInk: '#141210',
    /** Ícone sobre o dia ativo (bloco `ink`) */
    activeIcon: '#FFC83D',
    /** Anel de foco no web */
    focus: 'rgba(47, 73, 201, 0.6)',
  },
  dark: {
    bg: '#17140F',
    card: '#231E18',
    raised: '#2E2820',
    ink: '#FFF4E0',
    muted: '#C2B8A6',
    line: '#E9DCC3',
    rose: '#F4806F',
    roseDark: '#FF9483',
    lilac: '#7F95F2',
    lilacDark: '#A8B7FF',
    teal: '#4ED3B1',
    gold: '#FFC83D',
    goldDark: '#FFD46E',
    border: '#E9DCC3',
    white: '#FFFFFF',
    danger: '#FF8075',
    peach: '#3D2D17',
    soft: '#1E1A15',
    mist: '#1E2442',
    blush: '#3D221C',
    lilacSoft: '#252D52',
    alertSoft: '#4D211B',
    okSoft: '#16362D',
    warnSoft: '#3D3311',
    warnInk: '#FFD46E',
    roseLine: '#8A443A',
    pressed: 'rgba(255, 244, 224, 0.08)',
    scrim: 'rgba(0, 0, 0, 0.66)',
    onPop: '#141210',
    inkOn: '#141210',
    roseSolid: '#C2341F',
    lilacSolid: '#2F49C9',
    goldSolid: '#7A5200',
    tealSolid: '#11806A',
    dangerSolid: '#C21F1F',
    codeBg: '#0B0A08',
    mark: 'rgba(255, 200, 61, 0.42)',
    disabledInk: '#6B6255',
    activeIcon: '#C2341F',
    focus: 'rgba(168, 183, 255, 0.7)',
  },
};

/**
 * Papel por estação: só as superfícies (fundo, cards, `soft`) ganham o matiz da estação; tinta, bordas e as
 * cores de cada pessoa não mudam. Neutros com pouco croma no matiz da estação, sem sair do L do papel de base.
 * Contraste conferido por `npm run audit:contrast`.
 */
export const SEASON_PAPER = {
  summer: {
    light: { bg: '#FFF2DA', soft: '#FFF8E8' },
    dark: { bg: '#1A1510', card: '#261E16', raised: '#302820', soft: '#211B14' },
  },
  autumn: {
    light: { bg: '#FBEAD3', soft: '#FDF2E3' },
    dark: { bg: '#1A130E', card: '#281C14', raised: '#32241A', soft: '#221812' },
  },
  winter: {
    light: { bg: '#EDF0FB', soft: '#F5F7FD' },
    dark: { bg: '#12151D', card: '#1B2030', raised: '#242A3E', soft: '#171B27' },
  },
  spring: {
    light: { bg: '#F4F4E3', soft: '#F9FAEE' },
    dark: { bg: '#131811', card: '#1C241A', raised: '#242F21', soft: '#182016' },
  },
  anniversary: {
    light: { bg: '#FBEDF1', soft: '#FDF4F7' },
    dark: { bg: '#1A1319', card: '#271B26', raised: '#32232F', soft: '#211622' },
  },
};

let current = 'light';
let toneKey = '';
const listeners = new Set();

/** Paleta efetiva (base + papel da estação) — usada pelos getters e pela auditoria. */
export function paletteFor(scheme, tone = '') {
  const paper = tone && SEASON_PAPER[tone] ? SEASON_PAPER[tone][scheme] : null;
  return paper ? { ...palettes[scheme], ...paper } : palettes[scheme];
}

/** Chave que muda quando o tema OU a estação muda (re-render e cache de estilos). */
export function getThemeKey() {
  return `${current}|${toneKey}`;
}

/** Estação que tinge o papel ('' = papel de base). */
export function setSeasonTone(next) {
  const key = next && SEASON_PAPER[next] ? next : '';
  if (key === toneKey) return;
  toneKey = key;
  listeners.forEach((fn) => {
    try {
      fn(current);
    } catch (_error) {
      // um ouvinte quebrado não derruba a troca
    }
  });
}

/** 'light' | 'dark' — o tema que está pintando a tela agora. */
export function getScheme() {
  return current;
}

export function setScheme(next) {
  const scheme = next === 'dark' ? 'dark' : 'light';
  if (scheme === current) return;
  current = scheme;
  listeners.forEach((fn) => {
    try {
      fn(scheme);
    } catch (_error) {
      // um ouvinte quebrado não derruba a troca
    }
  });
}

export function subscribeScheme(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** Paleta viva: cada leitura devolve a cor do tema ativo. */
export const colors = {};
Object.keys(palettes.light).forEach((key) => {
  Object.defineProperty(colors, key, {
    enumerable: true,
    get: () => paletteFor(current, toneKey)[key],
  });
});

/** Cor de identidade → versão sólida com texto branco AA (chips ativos, nomes sobre wash). */
export function solidOf(color) {
  if (color === colors.rose || color === colors.roseDark) return colors.roseSolid;
  if (color === colors.lilac || color === colors.lilacDark) return colors.lilacSolid;
  if (color === colors.gold || color === colors.goldDark) return colors.goldSolid;
  if (color === colors.teal) return colors.tealSolid;
  if (color === colors.danger) return colors.dangerSolid;
  return color;
}

/**
 * Estilos que acompanham o tema: `const styles = themedStyles(() => ({ … }))`.
 * A fábrica roda uma vez por tema (cache) e `styles.x` devolve o estilo do tema ativo.
 */
export function themedStyles(factory) {
  const cache = {};
  const sheet = () => {
    const id = getThemeKey();
    if (!cache[id]) cache[id] = factory();
    return cache[id];
  };
  return new Proxy(
    {},
    {
      get: (_target, prop) => sheet()[prop],
      has: (_target, prop) => prop in sheet(),
      ownKeys: () => Reflect.ownKeys(sheet()),
      getOwnPropertyDescriptor: (_target, prop) => {
        const value = sheet()[prop];
        return value === undefined ? undefined : { value, enumerable: true, configurable: true, writable: false };
      },
    }
  );
}

/** Objeto de tokens que acompanha o tema (ex.: `type`, `shadow`): getters com cache por tema. */
export function themedTokens(factory) {
  return themedStyles(factory);
}
