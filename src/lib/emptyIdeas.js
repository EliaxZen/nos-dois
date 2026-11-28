/** Uma ideia leve por dia — empty state abre o form já com título. */
const IDEAS = [
  { label: 'cafezinho', title: 'Cafezinho juntos', icon: 'cafe-outline' },
  { label: 'filme', title: 'Filme', icon: 'film-outline' },
  { label: 'passeio', title: 'Passeio', icon: 'walk-outline' },
  { label: 'almoço', title: 'Almoço juntos', icon: 'restaurant-outline' },
  { label: 'jantar', title: 'Jantar', icon: 'wine-outline' },
  { label: 'sexta', title: 'Sexta à noite juntos', icon: 'moon-outline' },
];

export function emptyIdeaForDate(iso) {
  const key = String(iso || '');
  let hash = 0;
  for (let i = 0; i < key.length; i += 1) {
    hash = (hash + key.charCodeAt(i) * (i + 1)) % IDEAS.length;
  }
  return IDEAS[hash] || IDEAS[0];
}
