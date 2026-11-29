import { pickIdea } from './ideaCatalog';

/** Uma ideia leve por dia — empty state abre o form já com título. */
export function emptyIdeaForDate(iso) {
  return pickIdea(iso);
}
