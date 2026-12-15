import { useOptionalApp } from '../context/AppContext';
import { seasonAccent } from '../lib/seasonTheme';
import { useScheme } from '../theme/scheme';

/** Estação do casal no tema ativo (re-renderiza ao trocar claro/escuro). Fora do provider = auto. */
export function useSeason() {
  useScheme();
  const app = useOptionalApp();
  const bag = app && app.bag;
  return seasonAccent(bag && bag.seasonTheme, new Date(), bag && bag.milestones);
}
