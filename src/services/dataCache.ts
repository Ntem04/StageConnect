// Dernières données reçues de l'API, gardées en mémoire le temps de la session.
// Une page déjà visitée s'affiche aussitôt puis s'actualise en arrière-plan.
const cache = new Map<unknown, unknown>();

export function readCache<T>(key: unknown): T | undefined {
  return cache.get(key) as T | undefined;
}

export function writeCache<T>(key: unknown, value: T): void {
  cache.set(key, value);
}

/** À chaque changement de compte : aucune donnée ne doit passer d'un étudiant à l'autre. */
export function clearDataCache(): void {
  cache.clear();
}
