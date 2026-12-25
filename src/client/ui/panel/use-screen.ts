import { type RefObject, useEffect } from 'react';

import { nav } from '../../data/nav.ts';
import { matrixOnto } from './quad.ts';

/** Wider than this the letters grow with the screen, and do not get lost on it. */
const WIDEST = { phone: 400, other: 1080 };

/** Keeps the panel on a screen in the world. The camera moves in every picture, so past React. */
export function useScreen(place: RefObject<HTMLElement | null>, isOn: boolean, isPhone: boolean) {
  useEffect(() => {
    const one = place.current;
    if (!isOn || !one) return undefined;
    nav.onScreen = (on) => {
      one.style.visibility = on ? '' : 'hidden';
      if (!on) return;
      const scale = Math.max(on.wide / (isPhone ? WIDEST.phone : WIDEST.other), 1);
      const [wide, high] = [Math.round(on.wide / scale), Math.round(on.high / scale)];
      one.style.width = `${wide}px`;
      one.style.height = `${high}px`;
      const [x, y] = on.corners[0]!;
      // Whole points, or the letters would be blurred.
      one.style.transform = on.isThere
        ? `translate(${Math.round(x)}px, ${Math.round(y)}px) scale(${scale})`
        : matrixOnto(on.corners, wide, high);
    };
    return () => {
      nav.onScreen = null;
      one.removeAttribute('style');
    };
  }, [place, isOn, isPhone]);
}
