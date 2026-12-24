// Draws the core of the building, and in it the stairs, with a landing for every floor and half way between two.
import { type Group, Plane, Vector3 } from 'three';

import { bake } from './bake.ts';
import { clean } from './clean.ts';
import { CORE, LIFT, STOREY } from './house.ts';
import { box, group, lit, matte, type Finish } from './kit.ts';
import type { Palette } from './palette.ts';
import { FLIGHT, STAIRS } from './stairwell.ts';
import { LEVEL } from './world/lots.ts';

const STEPS = 13;
const { left, right, back, front } = STAIRS;
const { from, to, middle } = FLIGHT;
const [WIDE, X] = [right - left, (left + right) / 2];

export function createStairs(palette: Palette) {
  /** Nothing is drawn above the floor that is open for a camera in the air. */
  const edge = new Plane(new Vector3(0, -1, 0), 0);
  const cut = (paint: Finish): Finish =>
    Object.assign(paint, { clippingPlanes: [edge], clipShadows: true });
  const root: Group = group();
  let built = 0;

  const build = (levels: number): void => {
    clean(root);
    root.clear();
    const [stone, steel, edgeOf, lamp] = [
      cut(matte(palette.isDark ? '#59656c' : '#c9cdca', 0.9)),
      cut(matte(palette.metal, 0.35)),
      cut(matte(palette.signal, 0.8)),
      cut(lit('#fff1d6', palette.isDark ? 1.5 : 0.7)),
    ];
    const high = levels * STOREY;
    const run = (to - from) / STEPS;
    const parts = Array.from({ length: levels }, (_, level) => {
      const base = level * STOREY;
      const landing = (y: number, start: number, end: number) =>
        box([WIDE, 0.16, end - start], stone, [X, y - 0.09, (start + end) / 2], 0.01);
      const flight = (isInner: boolean) =>
        Array.from({ length: STEPS }, (__, i) => {
          const rise = ((i + 1) / STEPS) * (STOREY / 2);
          const y = base + (isInner ? rise : STOREY - rise + STOREY / 2 / STEPS);
          const z = from + (i + 0.5) * run;
          const [a, b] = isInner ? [middle + 0.05, right] : [left, middle - 0.05];
          return [
            box([b - a, 0.16, run + 0.03], stone, [(a + b) / 2, y - 0.09, z], 0.01),
            // The front edge of every step can be seen well, also with weak eyes.
            box([b - a, 0.025, 0.05], edgeOf, [
              (a + b) / 2,
              y,
              isInner ? z - run / 2 : z + run / 2,
            ]),
          ];
        }).flat();
      const isLast = level === levels - 1;
      const rail = (isInner: boolean) => {
        const long = Math.hypot(to - from, STOREY / 2);
        const y = base + (isInner ? STOREY / 4 : (STOREY * 3) / 4) + 0.95;
        const bar = box([0.05, 0.05, long], steel, [middle, y, (from + to) / 2], 0.02);
        bar.rotation.x = Math.atan2(STOREY / 2, to - from) * (isInner ? -1 : 1);
        return bar;
      };
      return [
        landing(base, back, from),
        ...(isLast
          ? []
          : [...flight(true), ...flight(false), landing(base + STOREY / 2, to, front)]),
        ...(isLast ? [] : [rail(true), rail(false)]),
        box([1, 0.05, 0.22], lamp, [X, base + STOREY - 0.3, back + 0.9], 0.01),
      ];
    }).flat();
    const [sheet, y] = [high - LEVEL, (high + LEVEL) / 2];
    const wall = cut(matte(palette.plaster, 0.95));
    const block = (fromZ: number, toZ: number) =>
      box([CORE.right - left, sheet, toZ - fromZ], wall, [X, y, (fromZ + toZ) / 2], 0.01);
    const outer = CORE.left + 0.12;
    root.add(
      bake(group(...parts)),
      bake(
        group(
          box([0.12, sheet, 14.4], wall, [outer, y, 0], 0.01),
          // Rooms for pipes and cables, before the stairs, and behind the lift.
          block(-7.2, back - 0.05),
          block(front + 0.05, LIFT.z - LIFT.half - 0.05),
          block(LIFT.z + LIFT.half + 0.05, 7.2),
          // A handrail along the outer wall.
          ...Array.from({ length: levels - 1 }, (_, level) => {
            const bar = box(
              [0.05, 0.05, Math.hypot(to - from, STOREY / 2)],
              steel,
              [left + 0.12, level * STOREY + (STOREY * 3) / 4 + 0.95, (from + to) / 2],
              0.02,
            );
            bar.rotation.x = Math.atan2(STOREY / 2, to - from);
            return bar;
          }),
        ),
      ),
    );
  };
  return {
    root,
    show: (levels: number): void => {
      if (levels !== built) build(levels);
      built = levels;
    },
    cutAt: (height: number): void => {
      edge.constant = height;
    },
  };
}
