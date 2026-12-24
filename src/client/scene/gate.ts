// Two glass doors and a light above them: blue at rest, yellow until a card is shown,
// green to go in, and red for strangers.
import { Color, type Group } from 'three';

import { GATE } from './house.ts';
import { box, ease, group, lit, matte } from './kit.ts';
import type { Palette } from './palette.ts';
import type { Duty } from './post.ts';
import { glassOf } from './rails.ts';

const HIGH = 2.5;

export interface Gate {
  root: Group;
  isOpen: () => boolean;
  tick: (time: number, passed: number, duty: Duty) => void;
}

export function createGate(palette: Palette): Gate {
  const { ink, zones, good, alarm, signal, metal } = palette;
  const [frame, steel, glass] = [matte(ink, 0.45), matte(metal, 0.3), glassOf(palette)];
  glass.opacity = 0.5;
  const light = lit(zones.write, 1.6);
  const colours: Record<Duty, Color> = {
    patrol: new Color(zones.write),
    demand: new Color(signal),
    scan: new Color(zones.write),
    welcome: new Color(good),
    refuse: new Color(alarm),
    angry: new Color(alarm),
  };
  const doors = [-1, 1].map((side) =>
    group(
      box([GATE.half, HIGH, 0.06], glass, [(side * GATE.half) / 2, HIGH / 2, 0], 0.01),
      box([0.06, HIGH, 0.09], steel, [side * 0.05, HIGH / 2, 0], 0.01),
      box([GATE.half, 0.07, 0.09], steel, [(side * GATE.half) / 2, 0.05, 0], 0.01),
    ),
  );
  const strip = box([2 * GATE.half, 0.1, 0.24], light, [0, HIGH + 0.09, 0.04], 0.02);
  strip.castShadow = false;
  const root = group(
    ...[-1, 1].flatMap((side) => [
      box([0.16, HIGH + 0.3, 0.3], frame, [side * (GATE.half + 0.08), (HIGH + 0.3) / 2, 0], 0.03),
      box([0.05, 1.7, 0.05], light, [side * (GATE.half + 0.08), 1.15, 0.15], 0.01),
    ]),
    box([2 * GATE.half + 0.32, 0.16, 0.3], frame, [0, HIGH + 0.24, 0], 0.03),
    strip,
    ...doors,
  );
  root.position.set(GATE.x, 0, GATE.z);
  let share = 0;

  return {
    root,
    isOpen: (): boolean => share > 0.5,
    tick: (time, passed, duty): void => {
      share += ((duty === 'welcome' ? 1 : 0) - share) * ease(4, passed);
      doors.forEach((door, i) => {
        door.position.x = (i ? 1 : -1) * share * GATE.half * 0.93;
      });
      light.color.lerp(colours[duty], ease(6, passed));
      light.emissive.copy(light.color);
      light.emissiveIntensity = duty === 'angry' ? 1.6 + Math.sin(time * 14) * 1.3 : 1.6;
    },
  };
}
