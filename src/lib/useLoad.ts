import { useEffect, useState } from 'react';

interface Loaded<T> {
  data: T;
  /** Milliseconds since the epoch. */
  at: number;
}

/** Loads data on mount and on refresh. Keeps the last data if a refresh fails. */
export function useLoad<T>(load: () => Promise<T>) {
  const [loaded, setLoaded] = useState<Loaded<T>>();
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loads, setLoads] = useState(0);

  // "load" must keep its identity between renders, or this would run on every one.
  useEffect(() => {
    let current = true;
    load()
      .then(
        (data) => {
          if (!current) return;
          setLoaded({ data, at: Date.now() });
          setFailed(false);
        },
        () => current && setFailed(true),
      )
      .finally(() => current && setLoading(false));
    return () => {
      current = false;
    };
  }, [load, loads]);

  function refresh() {
    setLoading(true);
    setLoads((count) => count + 1);
  }

  function update(change: (data: T) => T) {
    setLoaded((current) => current && { ...current, data: change(current.data) });
  }

  return { loaded, failed, loading, refresh, update };
}
