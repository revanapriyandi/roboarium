import { useCallback, useState } from 'react';

import type { Manner } from '../scene/manner.ts';

interface Talk {
  /** With what the visitor talks to the agent that is selected. */
  manner: Manner | null;
  /** The camera is at a screen of the world, and the words lie on it. */
  isOnScreen: boolean;
}

/** How the visitor talks, as the scene says it. */
export function useTalk(): [Talk, (manner: Manner | null, isOnScreen: boolean) => void] {
  const [talk, setTalk] = useState<Talk>({ manner: null, isOnScreen: false });
  const onManner = useCallback(
    (manner: Manner | null, isOnScreen: boolean) => setTalk({ manner, isOnScreen }),
    [],
  );
  return [talk, onManner];
}
