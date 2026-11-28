import { Platform } from 'react-native';
import { colors } from '../theme';

// anel de foco = rose a 45% (visível sobre cream e sobre roseDark)
const FOCUS_RING = 'rgba(212, 106, 134, 0.45)';

/** Estilos globais do preview web — focus, seleção, tap, reduced motion. */
export function installWebChrome() {
  if (Platform.OS !== 'web' || typeof document === 'undefined' || !document.head) return;
  const id = 'nosdois-web-chrome';
  const old = document.getElementById(id);
  if (old && old.parentNode) old.parentNode.removeChild(old);

  const style = document.createElement('style');
  style.id = id;
  style.textContent = [
    `html{color-scheme:light;background:${colors.bg};}`,
    `html,body,#root{font-family:"Segoe UI",system-ui,sans-serif;background:${colors.bg};min-height:100%;}`,
    'body{margin:0;-webkit-tap-highlight-color:rgba(212,106,134,0.18);touch-action:manipulation;}',
    'textarea,input,button{font-family:inherit;}',
    `::selection{background:${colors.blush};color:${colors.ink};}`,
    'a,button,[role="button"],[data-focusable="true"]{outline:none;}',
    'a:focus-visible,button:focus-visible,[role="button"]:focus-visible,[data-focusable="true"]:focus-visible{',
    `  box-shadow:0 0 0 3px ${FOCUS_RING};border-radius:12px;`,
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
    opacity: disabled ? 0.55 : pressed ? 0.9 : hovered ? 0.94 : 1,
    boxShadow: focused ? `0 0 0 3px ${FOCUS_RING}` : undefined,
  };
}
