import { useCallback, useState } from 'react';

import type { Offer } from '../scene/options.ts';

interface Given {
  isWalking: boolean;
  level: number | null;
  offer: Offer;
  /** Somebody goes elsewhere, and is done with what is open. */
  onLeave: () => void;
}

/** From floor to floor: by lift on foot, and through the air without a body. */
export function useTravel({ isWalking, level, offer, onLeave }: Given) {
  const [visit, setVisit] = useState({ level: 1, at: 0 });
  const [ridesAt, setRidesAt] = useState(0);
  /** Nobody sees how the visitor gets from one place to another. */
  const blink = useCallback((then: () => void) => {
    setRidesAt(Date.now());
    setTimeout(then, 230);
  }, []);
  const goTo = (floor: number): void => {
    onLeave();
    const go = (): void => setVisit(({ at }) => ({ level: floor, at: at + 1 }));
    // Outside there is no lift, and beside it nobody has to be brought there.
    if (!isWalking || level === null || offer === 'lift') return go();
    blink(go);
  };
  return { visit, ridesAt, blink, goTo };
}
