import { useCallback, useEffect, useState } from 'react';

import { hourOf, isNight } from '../scene/world/hours.ts';

const KEY = 'roboarium.theme';
const LOOK_AGAIN = 30_000; // milliseconds

const isNightNow = (): boolean => isNight(hourOf(new Date()));

/** Light by day and dark at night, until somebody chooses the other one. */
export function useTheme(): { isDark: boolean; toggle: () => void } {
  const [chosen, setChosen] = useState(() => localStorage.getItem(KEY));
  const [isLate, setIsLate] = useState(isNightNow);
  const isDark = chosen ? chosen === 'dark' : isLate;
  useEffect(() => {
    const timer = setInterval(() => setIsLate(isNightNow()), LOOK_AGAIN);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    document.documentElement.dataset.theme = isDark ? 'dark' : 'light';
  }, [isDark]);
  const toggle = useCallback(() => {
    // Back to what the clock says is also back to following the clock.
    const isClock = !isDark === isNightNow();
    const next = isClock ? null : isDark ? 'light' : 'dark';
    if (next) localStorage.setItem(KEY, next);
    else localStorage.removeItem(KEY);
    setIsLate(isNightNow());
    setChosen(next);
  }, [isDark]);
  return { isDark, toggle };
}
