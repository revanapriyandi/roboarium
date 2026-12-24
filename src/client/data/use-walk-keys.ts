import { useEffect } from 'react';

import { BUSY } from '../scene/roam.ts';

/** While walking: E talks to the robot next to you, Escape ends the talk. */
export function useWalkKeys(isWalking: boolean, onTalk: () => void, onLeave: () => void): void {
  useEffect(() => {
    if (!isWalking) return undefined;
    const onDown = (event: KeyboardEvent): void => {
      const { code, key, target, repeat, ctrlKey, metaKey, altKey } = event;
      if (repeat || ctrlKey || metaKey || altKey) return;
      if (target instanceof Element && target.closest(BUSY)) return;
      if (code === 'KeyE') onTalk();
      if (key === 'Escape') onLeave();
    };
    window.addEventListener('keydown', onDown);
    return () => window.removeEventListener('keydown', onDown);
  }, [isWalking, onTalk, onLeave]);
}
