// Auditoria WCAG das paletas: node --experimental-detect-module scripts/contrast-audit.mjs
import { palettes, paletteFor, SEASON_PAPER } from '../src/theme/colors.js';

function rgba(c) {
  const m = String(c).match(/rgba?\(([^)]+)\)/);
  if (m) {
    const [r, g, b, a = 1] = m[1].split(',').map(Number);
    return [r, g, b, a];
  }
  const h = c.replace('#', '');
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)).concat(1);
}
function over(fg, bg) {
  const [r, g, b, a] = rgba(fg);
  const [br, bgc, bb] = rgba(bg);
  return [r * a + br * (1 - a), g * a + bgc * (1 - a), b * a + bb * (1 - a)];
}
function lum([r, g, b]) {
  const f = (v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}
export function ratio(fg, bg) {
  const base = rgba(bg).slice(0, 3);
  const a = lum(over(fg, bg));
  const b = lum(base);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

// [texto, fundo, mínimo, descrição]
const TEXT_ON = [
  'bg',
  'card',
  'raised',
  'soft',
  'peach',
  'blush',
  'mist',
  'lilacSoft',
  'okSoft',
  'warnSoft',
  'alertSoft',
];
const rules = [];
TEXT_ON.forEach((s) => {
  rules.push(['ink', s, 7, 'texto principal']);
  rules.push(['muted', s, 4.5, 'texto secundário']);
});
['bg', 'card', 'raised', 'soft'].forEach((s) => {
  ['roseDark', 'lilacDark', 'teal', 'goldDark', 'danger'].forEach((c) => rules.push([c, s, 4.5, `destaque ${c}`]));
});
rules.push(['white', 'roseSolid', 4.5, 'botão coral']);
rules.push(['white', 'lilacSolid', 4.5, 'botão cobalto']);
rules.push(['white', 'goldSolid', 4.5, 'botão dourado']);
rules.push(['white', 'tealSolid', 4.5, 'botão verde']);
rules.push(['white', 'dangerSolid', 4.5, 'botão perigo']);
['rose', 'lilac', 'gold'].forEach((c) => rules.push(['onPop', c, 4.5, `texto sobre ${c} vivo`]));
rules.push(['warnInk', 'warnSoft', 4.5, 'aviso']);
rules.push(['inkOn', 'ink', 7, 'texto invertido']);
rules.push(['line', 'bg', 3, 'borda sobre papel']);
rules.push(['line', 'card', 3, 'borda sobre card']);

const fails = [];
let total = 0;
// base + o papel de cada estação (mesmas regras sobre as superfícies tingidas)
for (const tone of ['', ...Object.keys(SEASON_PAPER)]) {
  for (const scheme of ['light', 'dark']) {
    const p = paletteFor(scheme, tone);
    for (const [fg, bg, min, what] of rules) {
      total += 1;
      const r = ratio(p[fg], p[bg]);
      if (r < min) {
        fails.push(
          `${scheme}/${tone || 'base'}: ${what} — ${fg} ${p[fg]} sobre ${bg} ${p[bg]} = ${r.toFixed(2)} (< ${min})`
        );
      }
    }
  }
}
console.log(`${total - fails.length}/${total} pares OK`);
fails.forEach((f) => console.log('FALHA', f));

// ---- estações: texto do topo (ink/muted) sobre cada ponta do gradiente, e título sobre o marca-texto
const { setScheme } = await import('../src/theme/colors.js');
const { seasonAccent, SEASON_KEYS } = await import('../src/lib/seasonTheme.js');
const sFails = [];
let sTotal = 0;
for (const scheme of ['light', 'dark']) {
  setScheme(scheme);
  const p = palettes[scheme];
  for (const key of SEASON_KEYS.filter((k) => k !== 'auto')) {
    const s = seasonAccent(key);
    s.hero.forEach((stop, i) => {
      [['ink', 4.5]].forEach(([fg, min]) => {
        sTotal += 1;
        const r = ratio(p[fg], stop);
        if (r < min) sFails.push(`${scheme}/${key}: ${fg} sobre topo[${i}] ${stop} = ${r.toFixed(2)} (< ${min})`);
      });
    });
    sTotal += 2;
    // t�tulo � negrito grande: AA de texto grande ou 4.5 sobre o marca-texto
    const rm = ratio(
      p.ink,
      over(s.mark, p.bg)
        .map(Math.round)
        .reduce((a, v) => a + v.toString(16).padStart(2, '0'), '#')
    );
    if (rm < 4.5) sFails.push(`${scheme}/${key}: título sobre marca-texto = ${rm.toFixed(2)} (< 4.5)`);
    const ri = ratio(s.ink, p.bg);
    if (ri < 4.5) sFails.push(`${scheme}/${key}: destaque ${s.ink} sobre bg = ${ri.toFixed(2)} (< 4.5)`);
  }
}
console.log(`estações: ${sTotal - sFails.length}/${sTotal} OK`);
sFails.forEach((f) => console.log('FALHA', f));
