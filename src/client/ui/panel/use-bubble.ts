import { type RefObject, useEffect } from 'react';

import { nav } from '../../data/nav.ts';

/** Between the bubble and the robot, and between the bubble and what stands at the edges. */
const [GAP, TIGHT] = [64, 34];
/** Pictures without a change. */
const RESTED = 15;
const EDGE = { side: 14, top: 84, bottom: 92 };
/** As in manner.css: with so little height it lies over the bars at the top and the bottom. */
const LOW = 560;

/**
 * Keeps the bubble beside the robot, on the side with more room, and its tail on the robot. The
 * camera moves in every picture, so this goes past React.
 */
export function useBubble(bubble: RefObject<HTMLElement | null>, isOn: boolean): void {
  useEffect(() => {
    if (!isOn) return undefined;
    let [isLeft, rest, last] = [false, 0, -1];
    nav.onTalk = (x, y) => {
      const one = bubble.current;
      if (!one) return;
      const { offsetWidth: wide, offsetHeight: high } = one;
      const { innerWidth, innerHeight } = window;
      const gap = innerWidth < 1100 ? TIGHT : GAP;
      const [above, below] = innerHeight < LOW ? [12, 12] : [EDGE.top, EDGE.bottom];
      // The visitor stands in the middle of the picture, so it goes to the other side of the robot.
      // Once the camera has come to rest it stays there, and does not jump back and forth.
      rest = Math.abs(x - last) < 0.3 ? rest + 1 : 0;
      last = x;
      if (rest < RESTED) isLeft = x < innerWidth / 2 - 12;
      if (x + gap + wide > innerWidth - EDGE.side) isLeft = x - gap - wide > EDGE.side || isLeft;
      else if (x - gap - wide < EDGE.side) isLeft = false;
      const left = isLeft ? x - gap - wide : x + gap;
      const most = { x: innerWidth - wide - EDGE.side, y: innerHeight - high - below };
      const at = Math.max(Math.min(left, most.x), EDGE.side);
      const top = Math.max(Math.min(y - high * 0.35, most.y), above);
      one.dataset.side = isLeft ? 'left' : 'right';
      one.style.setProperty('--x', `${Math.round(at)}px`);
      one.style.setProperty('--y', `${Math.round(top)}px`);
      one.style.setProperty(
        '--tail',
        `${Math.round(Math.max(Math.min(y - top, high - 34), 28))}px`,
      );
      one.style.setProperty(
        '--tail-x',
        `${Math.round(Math.max(Math.min(x, innerWidth - 40), 40))}px`,
      );
    };
    return () => {
      nav.onTalk = null;
    };
  }, [bubble, isOn]);
}
