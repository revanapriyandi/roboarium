import { useEffect, useState } from 'react';

import type { Forecast, Room } from '../../shared/types.ts';
import { isRelay } from './watch.ts';

const EVERY = 20 * 60_000;

/** The weather outside. In a city everybody asks its server, so that all have the same. */
export function useForecast(room: Room): Forecast | undefined {
  const [forecast, setForecast] = useState<Forecast | null>(null);
  useEffect(() => {
    if (!isRelay) return undefined;
    let timer = 0;
    const ask = async (): Promise<void> => {
      const next = (await (await fetch('/sky')).json()) as Forecast | null;
      setForecast(next);
      // The first answer of a server that has just started is empty.
      timer = window.setTimeout(() => void ask().catch(() => undefined), next ? EVERY : 5000);
    };
    void ask().catch(() => undefined);
    return () => clearTimeout(timer);
  }, []);
  return isRelay ? (forecast ?? undefined) : room.forecast;
}
