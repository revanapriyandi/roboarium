// From far away a workshop is an office building. It sinks into the ground for whoever comes near.
import { Group, Mesh } from 'three';

import { bake } from './bake.ts';
import { clean } from './clean.ts';
import { FACADES, facadeOf, FLOOR, towerOf } from './facade.ts';
import { box, ease, group, lit, matte } from './kit.ts';
import { numberOf } from './looks.ts';
import type { Palette } from './palette.ts';
import { LEVEL } from './world/lots.ts';

const [WIDE, DEEP] = [20.9, 14.9];
const FRONT = DEEP / 2;
const DOOR = 1.7; // where the steps are
/** Open again a little sooner than closed, so that it never flutters at the border. */
const OPEN = 1.45;
const CLOSED = 1.6;
const FEWEST = 3;
const MOST = 7;

/** The more agents, the higher the building. */
const floorsFor = (agents: number): number => Math.min(FEWEST + Math.ceil(agents / 2), MOST);

export function createShell({ wood, isDark }: Palette) {
  const root = new Group();
  root.visible = false;
  root.position.y = LEVEL;
  let built = '';
  let high = FEWEST * FLOOR;
  let facade = facadeOf(0, isDark);
  let isClosed = false;
  let share = 0;

  const build = (style: number, floors: number): void => {
    clean(root);
    root.clear();
    high = floors * FLOOR;
    facade = facadeOf(style, isDark);
    const [stone, dark] = [matte(isDark ? '#3b474e' : '#a9b1b1', 0.9), matte('#26323a', 0.4)];
    const lobby = lit(isDark ? '#ffd9a0' : '#dcebef', isDark ? 1.1 : 0.15);
    const tower = new Mesh(towerOf(WIDE, high, DEEP), facade);
    [tower.castShadow, tower.receiveShadow] = [true, true];
    root.add(
      tower,
      bake(
        group(
          box([WIDE + 0.5, 0.5, DEEP + 0.5], stone, [0, high + 0.25, 0]),
          box([5, 1.8, 3.6], stone, [-5, high + 1.3, -2.5]),
          box([2.4, 1.1, 2.4], dark, [4.6, high + 1, -3]),
          box([2.4, 1.1, 2.4], dark, [7.6, high + 1, -3]),
          // A wide lobby with a canopy tells where the front is.
          box([8.6, 3, 0.3], lobby, [DOOR, 1.7, FRONT], 0.04),
          ...[-3.2, -1.1, 1.1, 3.2].map((x) =>
            box([0.16, 3, 0.4], dark, [DOOR + x, 1.7, FRONT], 0.02),
          ),
          box([9.6, 0.28, 2.4], matte(wood, 0.7), [DOOR, 3.35, FRONT + 1]),
        ),
      ),
    );
  };

  return {
    root,
    /** From 0 for open to 1 for closed. */
    share: (): number => share,
    height: (): number => high,
    /** Light in the windows tells that somebody is at work. */
    show: (name: string, agents: number, isBusy: boolean): void => {
      const [style, floors] = [(numberOf(name) >>> 21) % FACADES.length, floorsFor(agents)];
      if (built !== `${style}/${floors}`) build(style, floors);
      built = `${style}/${floors}`;
      facade.emissiveIntensity = isBusy ? (isDark ? 1.5 : 0.2) : 0.03;
    },
    /** `reach` is the distance from which a whole open workshop fills the window. */
    tick: (passed: number, distance: number, reach: number): void => {
      isClosed = distance > reach * (isClosed ? OPEN : CLOSED);
      share += ((isClosed ? 1 : 0) - share) * ease(5, passed);
      if (Math.abs((isClosed ? 1 : 0) - share) < 0.004) share = isClosed ? 1 : 0;
      root.visible = share > 0;
      root.scale.y = Math.max(share, 0.001);
    },
  };
}

export type Shell = ReturnType<typeof createShell>;
