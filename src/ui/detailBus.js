let showFn = null;

export function registerEventDetail(fn) {
  showFn = fn;
  return () => {
    if (showFn === fn) showFn = null;
  };
}

/** Abre o detalhe do plano em zoom a partir do retângulo `rect` ({x,y,w,h} na janela) do card tocado. */
export function openEventDetail(item, rect) {
  if (typeof showFn === 'function') {
    showFn({ item, rect });
    return true;
  }
  return false;
}

let menuFn = null;

export function registerCardMenu(fn) {
  menuFn = fn;
  return () => {
    if (menuFn === fn) menuFn = null;
  };
}

/** Menu de segurar, ancorado no retângulo `rect` do card. `onDelete` (opcional) troca o apagar padrão. */
export function openCardMenu(item, rect, { onDelete } = {}) {
  if (typeof menuFn === 'function') {
    menuFn({ item, rect, onDelete });
    return true;
  }
  return false;
}
