// Rain around the camera, wherever it is. It falls on the whole city, and never into the building.
import {
  BufferAttribute,
  BufferGeometry,
  LineBasicMaterial,
  LineSegments,
  type Vector3,
} from 'three';

import { rightOf } from './house.ts';
import { STAIRS } from './stairwell.ts';
import { dice } from './world/dice.ts';
import { HALL, HOME, LEVEL } from './world/lots.ts';

const DROPS = 700;
const [REACH, HIGH, FALL, LONG] = [15, 11, 12, 0.5];
/** From the air one sees more of the land, and needs more of the rain. */
const WIDER = 2.6;

interface Around {
  isOnFoot: boolean;
  hasWing: boolean;
}

export function createDownpour(isDark: boolean) {
  const random = dice(91);
  const drops = Array.from({ length: DROPS }, () => [random(), random(), random()] as const);
  const ends = new BufferAttribute(new Float32Array(DROPS * 6), 3);
  const paint = new LineBasicMaterial({
    color: isDark ? '#9cc4ea' : '#5f8fb3',
    transparent: true,
    opacity: 0.5,
  });
  const root = new LineSegments(new BufferGeometry().setAttribute('position', ends), paint);
  root.frustumCulled = false;
  root.visible = false;
  const wrap = (value: number, size: number): number => ((value % size) + size) % size;

  return {
    root,
    /** `rain` goes from 0 to 1. Drops that hang in the air would be no rain, so `time` has to run. */
    tick: (time: number, rain: number, eye: Vector3, { isOnFoot, hasWing }: Around): void => {
      root.visible = rain > 0.01 && time > 0;
      if (!root.visible) return;
      const size = isOnFoot ? 1 : WIDER;
      const [reach, high] = [REACH * size, HIGH * size];
      root.geometry.setDrawRange(0, Math.ceil(DROPS * Math.min(0.15 + rain, 1)) * 2);
      paint.opacity = Math.min(rain * 3, 1) * (0.25 + rain * 0.3);
      const low = Math.max(eye.y - high / 2, LEVEL);
      drops.forEach(([a, b, c], i) => {
        // The same drops stay where they are in the world while the visitor walks through them.
        const x = eye.x + wrap(a * 2 * reach - eye.x, 2 * reach) - reach;
        const z = eye.z + wrap(b * 2 * reach - eye.z, 2 * reach) - reach;
        const isUnderRoof =
          x > HOME[0] + STAIRS.left &&
          x < HOME[0] + rightOf(hasWing) + 0.4 &&
          Math.abs(z - HOME[1]) < HALL.halfDeep + 0.4;
        const y = isUnderRoof ? -50 : low + wrap(c * high - time * FALL * size, high);
        ends.setXYZ(i * 2, x, y, z);
        ends.setXYZ(i * 2 + 1, x, y + LONG * size, z);
      });
      ends.needsUpdate = true;
    },
  };
}
