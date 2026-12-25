// Listens to the world, and says what can be heard of it.
import type { Sound } from '../sound/sound.ts';
import type { Building } from './building.ts';
import type { Duty } from './post.ts';
import type { createWalk } from './walk.ts';

const DUTIES: Partial<Record<Duty, 'scan' | 'welcome' | 'refuse'>> = {
  scan: 'scan',
  welcome: 'welcome',
  refuse: 'refuse',
  angry: 'refuse',
};
/** Metres above the ground at which nothing of the street is left. */
const HIGH = 60;

export function createNoises(
  sound: Sound,
  walk: ReturnType<typeof createWalk>,
  building: Building,
  isDark: boolean,
) {
  let duty = building.guard.duty();
  let wasRiding = false;
  return (rain: number, eyeHigh: number): void => {
    const now = building.guard.duty();
    const tune = DUTIES[now];
    if (now !== duty && tune && walk.isOn()) sound.play(tune);
    duty = now;
    const isRiding = walk.isRiding();
    if (wasRiding && !isRiding) sound.play('lift');
    wasRiding = isRiding;
    const isInside = walk.isOn() && building.hasVisitor();
    const high = walk.isOn() ? 0 : Math.min(eyeHigh / HIGH, 1);
    sound.air({ rain, isInside, isDark, high });
  };
}
