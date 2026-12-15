const MESES = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
];

function norm(text) {
  return String(text || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();
}

/** Texto que a busca olha: título, lugar, notas e comentário (sem acento, sem caixa). */
function haystack(event) {
  return norm([event.title, event.place, event.notes, event.comment].filter(Boolean).join(' '));
}

/**
 * Lista do arquivo do casal: cada plano uma vez (série repetida entra pela data-base).
 * filter: 'upcoming' (hoje em diante, mais próximo primeiro) | 'past' (mais recente primeiro) | 'all' (mais novo primeiro).
 * Devolve seções por mês: [{ key: '2026-12', title: 'dezembro de 2026', data: [evento…] }].
 */
export function groupPlans(events, { filter = 'upcoming', query = '', today = '' } = {}) {
  const q = norm(query).trim();
  const list = (Array.isArray(events) ? events : []).filter((event) => {
    if (!event || !event.id || typeof event.date !== 'string' || event.date.length < 10) return false;
    if (filter === 'upcoming' && event.date < today) return false;
    if (filter === 'past' && event.date >= today) return false;
    return !q || haystack(event).includes(q);
  });
  const asc = filter === 'upcoming';
  list.sort((a, b) => {
    const left = `${a.date}${a.time || ''}`;
    const right = `${b.date}${b.time || ''}`;
    return (asc ? left.localeCompare(right) : right.localeCompare(left)) || String(a.id).localeCompare(String(b.id));
  });
  const sections = [];
  list.forEach((event) => {
    const key = event.date.slice(0, 7);
    let section = sections[sections.length - 1];
    if (!section || section.key !== key) {
      const month = Number(key.slice(5, 7));
      section = { key, title: `${MESES[month - 1] || key} de ${key.slice(0, 4)}`, data: [] };
      sections.push(section);
    }
    section.data.push(event);
  });
  return sections;
}

/** Achata as seções num vetor para a FlatList (cabeçalhos e itens), com chave estável. */
export function flattenSections(sections) {
  const rows = [];
  sections.forEach((section) => {
    rows.push({ type: 'header', key: `h-${section.key}`, title: section.title, count: section.data.length });
    section.data.forEach((event) => rows.push({ type: 'item', key: `i-${event.id}`, event }));
  });
  return rows;
}
