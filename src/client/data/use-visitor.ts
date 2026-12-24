import { useCallback, useState } from 'react';

import { type Comfort, keepComfort, readComfort } from '../scene/comfort.ts';
import type { ViewName } from '../scene/options.ts';

const NEXT: Record<ViewName, ViewName> = { body: 'eyes', eyes: 'air', air: 'body' };

/** How the visitor sees the world, and how it feels to move. The settings stay for the next time. */
export function useVisitor() {
  const [view, setView] = useState<ViewName>('body');
  const [comfort, setComfort] = useState(readComfort);
  const changeView = useCallback(() => setView((was) => NEXT[was]), []);
  const onComfort = useCallback((next: Comfort) => {
    setComfort(next);
    keepComfort(next);
  }, []);
  return { view, changeView, comfort, onComfort };
}
