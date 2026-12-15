import { Platform } from 'react-native';
import { colors, getScheme, subscribeScheme } from '../theme';

// anel de foco = cobalto (visível sobre creme, coral e tinta); no escuro, cobalto claro
let unsubscribeScheme = null;

/** Estilos globais do preview web — focus, seleção, tap, reduced motion. */
export function installWebChrome() {
  if (Platform.OS !== 'web' || typeof document === 'undefined' || !document.head) return;
  // refaz o CSS global quando o tema troca (fundo da página, seleção, foco)
  if (!unsubscribeScheme) unsubscribeScheme = subscribeScheme(() => installWebChrome());
  const id = 'nosdois-web-chrome';
  const old = document.getElementById(id);
  if (old && old.parentNode) old.parentNode.removeChild(old);

  const style = document.createElement('style');
  style.id = id;
  style.textContent = [
    `html{color-scheme:${getScheme()};background:${colors.bg};}`,
    `html,body,#root{font-family:"Segoe UI",system-ui,sans-serif;background:${colors.bg};min-height:100%;}`,
    'body{margin:0;-webkit-tap-highlight-color:rgba(255,107,87,0.18);touch-action:manipulation;}',
    'textarea,input,button{font-family:inherit;}',
    `::selection{background:${colors.blush};color:${colors.ink};}`,
    'a,button,[role="button"],[data-focusable="true"]{outline:none;}',
    'a:focus-visible,button:focus-visible,[role="button"]:focus-visible,[data-focusable="true"]:focus-visible{',
    `  outline:3px solid ${colors.focus} !important;outline-offset:3px;`,
    '}',
    '@media (prefers-reduced-motion: reduce){',
    '  *,*::before,*::after{animation-duration:0.01ms !important;animation-iteration-count:1 !important;transition-duration:0.01ms !important;}',
    '}',
    '@media (pointer: fine){',
    '  body{overscroll-behavior-y:none;}',
    '}',
  ].join('');
  document.head.appendChild(style);

  try {
    document.documentElement.lang = 'pt-BR';
  } catch (_e) {
    // ignore
  }
}

export function webPressStyle({ hovered, focused, pressed }, disabled) {
  if (Platform.OS !== 'web') return null;
  return {
    cursor: disabled ? 'default' : 'pointer',
    outlineStyle: 'none',
    transitionProperty: 'opacity, box-shadow, transform',
    transitionDuration: '120ms',
    opacity: disabled ? 0.85 : 1,
    // hover levanta 1px (a sombra parece crescer); press afunda em ui/motion
    ...(hovered && !pressed && !disabled ? { transform: [{ translateX: -1 }, { translateY: -1 }] } : null),
    ...(focused ? { outlineStyle: 'solid', outlineWidth: 3, outlineColor: colors.focus, outlineOffset: 3 } : null),
  };
}
