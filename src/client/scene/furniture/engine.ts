import { type Group, TorusGeometry } from 'three';

import { bake } from '../bake.ts';
import { box, group, lit, matte, place, solid } from '../kit.ts';
import type { Palette } from '../palette.ts';
import { dice } from '../world/dice.ts';
import type { Furniture } from './furniture.ts';

const RACKS = [5.45, 6.62, 7.79, 8.96];
const UNITS = 9;
const FRONT = -5.86;

/** Where commands run: racks full of servers. Their lamps and fans tell how busy it is. */
export function engineOf({ zones, metal, good, isDark }: Palette): Furniture {
  const random = dice(37);
  const [shell, unit, steel] = [
    matte(isDark ? '#1b2328' : '#2b343a', 0.5),
    matte(isDark ? '#2c373e' : '#414d55', 0.6),
    matte(metal, 0.35),
  ];
  // Three groups of lamps that blink in turn, however many lamps there are.
  const lamps = [lit(zones.run, 1), lit(zones.run, 1), lit(good, 1)];
  const racks = RACKS.flatMap((x) => [
    box([1.12, 2.75, 0.95], shell, [x, 1.375, -6.36], 0.05),
    ...Array.from({ length: UNITS }, (_, i) => {
      const y = 0.26 + i * 0.22;
      const lights = Array.from({ length: 4 }, (__, k) =>
        box(
          [0.05, 0.035, 0.02],
          lamps[Math.floor(random() * lamps.length)]!,
          [x - 0.38 + k * 0.09, y, FRONT + 0.035],
          0.005,
        ),
      );
      return group(
        box([0.98, 0.18, 0.04], unit, [x, y, FRONT], 0.012),
        box([0.34, 0.03, 0.02], steel, [x + 0.26, y, FRONT + 0.03], 0.008),
        ...lights,
      );
    }),
  ]);
  const fans = RACKS.map((x): Group => {
    const blades = [0, 1, 2].map((i) => {
      const blade = box([0.36, 0.07, 0.015], steel, [0, 0, 0], 0.005);
      blade.rotation.z = (i * Math.PI) / 3;
      return blade;
    });
    const rim = solid(new TorusGeometry(0.21, 0.025, 8, 28), lamps[0]!, [0, 0, 0]);
    return place(bake(group(rim, ...blades)), [x, 2.45, FRONT + 0.03]);
  });
  return {
    root: group(bake(group(...racks)), ...fans),
    tick: (time, passed, busy) => {
      for (const [i, fan] of fans.entries()) {
        fan.rotation.z -= passed * (0.5 + busy * 9) * (i % 2 ? 1 : 0.8);
      }
      lamps.forEach((lamp, i) => {
        const blink = Math.sin(time * (7 + i * 2.3) + i * 2) > 0 ? 1.7 : 0.35;
        lamp.emissiveIntensity = 0.4 + blink * busy;
      });
    },
  };
}
