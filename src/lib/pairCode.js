import { codeFromInvite, formatCoupleCode, inviteLink, normalizeCoupleCode, STRONG_LEN } from './ids';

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
      message: 'Falta o código. Pede para a outra pessoa te mandar o link ou o código do cantinho.',
    };
  }

  // link de convite / código forte (26) — colar a mensagem inteira também vale
  const invited = codeFromInvite(typed);
  if (invited.length === STRONG_LEN) return { ok: true, code: invited, message: '' };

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
      message:
        digits.length < STRONG_LEN
          ? `Código forte incompleto — faltam ${STRONG_LEN - digits.length}. Melhor colar o link inteiro.`
          : 'Sobrou algo a mais. Confere se colou só o link ou o código, sem mensagem junto.',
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

/** Mensagem de convite: link que abre o app + código de reserva. */
export function inviteMessage(code) {
  return `Vem pro nosso cantinho no Nós Dois: ${inviteLink(code)}

Se o link não abrir, cola este código no app: ${formatCoupleCode(code)}`;
}
