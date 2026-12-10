import { useCallback, useEffect, useRef, useState, type SetStateAction } from 'react';
import { readCache, writeCache } from '../services/dataCache';

/** Liste remplie par l'API. Reste vide si le backend ne répond pas. */
export function useRemoteList<T>(load: () => Promise<T[]>) {
  const [items, setItemsState] = useState<T[]>(() => readCache<T[]>(load) ?? []);
  const [loading, setLoading] = useState(() => readCache(load) === undefined);
  // Une modification locale prime sur une réponse demandée avant elle
  const edits = useRef(0);

  useEffect(() => {
    let active = true;
    const editsAtStart = edits.current;
    load()
      .then((data) => {
        if (active && Array.isArray(data) && edits.current === editsAtStart) {
          writeCache(load, data);
          setItemsState(data);
        }
      })
      .catch(() => {
        // Backend indisponible : la page affiche son état vide ou les dernières données
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [load]);

  const setItems = useCallback((next: SetStateAction<T[]>) => {
    edits.current += 1;
    setItemsState(next);
  }, []);

  // Les modifications locales doivent survivre à un changement de page
  useEffect(() => {
    if (readCache(load) !== undefined) writeCache(load, items);
  }, [load, items]);

  return [items, setItems, loading] as const;
}
