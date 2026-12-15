import { codeFromInvite, formatCoupleCode, inviteLink, STRONG_LEN } from './ids';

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
  // código curto (ABC-DEF): a chave saía do id público do doc na nuvem, então ninguém entra mais com ele
  if (digits.length === 6) {
    return {
      ok: false,
      code: '',
      message: 'Esse é o código antigo, que não vale mais pra entrar. Pede o link novo pra outra pessoa.',
    };
  }
  return {
    ok: false,
    code: '',
    message:
      digits.length < STRONG_LEN
        ? `Código incompleto — faltam ${STRONG_LEN - digits.length}. Melhor colar o link inteiro.`
        : 'Sobrou algo a mais. Confere se colou só o link ou o código, sem mensagem junto.',
  };
}

export function explainPairNetworkError(err, otherName) {
  const raw = (err && err.message) || '';
  // AbortError do fetchJson (timeout) chegava cru: "This operation was aborted"
  if (/rede|network|offline|fetch|timeout|timed out|abort/i.test(raw)) {
    return `Sem internet agora. Conecta e tenta de novo — o código de ${otherName || 'vocês'} não muda.`;
  }
  return raw || `Não entrou no espaço. Confere o código com ${otherName || 'a outra pessoa'} e tenta outra vez.`;
}

/** Mensagem de convite: link que abre o app + código de reserva. */
export function inviteMessage(code) {
  return `Vem pro nosso cantinho no Nós Dois: ${inviteLink(code)}

Se o link não abrir, cola este código no app: ${formatCoupleCode(code)}`;
}
