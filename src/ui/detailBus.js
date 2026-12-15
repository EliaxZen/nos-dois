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
