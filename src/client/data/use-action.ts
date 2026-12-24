import { useCallback, useState } from 'react';

/** Runs one request at a time, and keeps what went wrong for the person who asked. */
export function useAction() {
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const run = useCallback(async <T>(work: () => Promise<T>): Promise<T | null> => {
    setIsBusy(true);
    setError(null);
    try {
      return await work();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
      return null;
    } finally {
      setIsBusy(false);
    }
  }, []);
  return { isBusy, error, run };
}
