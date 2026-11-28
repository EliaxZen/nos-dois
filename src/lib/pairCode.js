import { normalizeCoupleCode } from './ids';

/**
 * Valida e explica código do casal em PT-BR acionável.
 * Retorna { ok, code, message }.
 */
export function explainCoupleCode(raw) {
  const typed = String(raw || '').trim();
  if (!typed) {
    return {
      ok: false,
      code: '',
      message: 'Falta o código. Pede para a outra pessoa copiar e te mandar (ex.: ABC-DEF).',
    };
  }

  const digits = typed.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (digits.length < 6) {
    return {
      ok: false,
      code: normalizeCoupleCode(typed),
      message: `Código incompleto — faltam ${6 - digits.length}. São 6 caracteres, tipo ABC-DEF.`,
    };
  }
  if (digits.length > 6) {
    return {
      ok: false,
      code: '',
      message: 'Sobrou algo a mais. Confere se colou só o código, sem mensagem junto.',
    };
  }

  const code = normalizeCoupleCode(typed);
  if (code.replace('-', '').length !== 6) {
    return {
      ok: false,
      code: '',
      message: 'Esse código não bate. Usa as 6 letras ou números que aparecem na tela do outro celular.',
    };
  }

  return { ok: true, code, message: '' };
}

export function explainPairNetworkError(err, otherName) {
  const raw = (err && err.message) || '';
  // AbortError do fetchJson (timeout) chegava cru: "This operation was aborted"
  if (/rede|network|offline|fetch|timeout|timed out|abort/i.test(raw)) {
    return `Sem internet agora. Conecta e tenta de novo — o código de ${otherName || 'vocês'} não muda.`;
  }
  if (/6 caract/i.test(raw)) {
    return 'Código incompleto. São 6 caracteres, tipo ABC-DEF.';
  }
  return raw || `Não entrou no espaço. Confere o código com ${otherName || 'a outra pessoa'} e tenta outra vez.`;
}
