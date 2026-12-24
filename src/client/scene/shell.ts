// The outside of a building. It ends where the floor begins that you look at, so that floor lies
// open. From far away, and from the street, the building is whole.
import { Group, Mesh, Plane, Vector3 } from 'three';

import { bake } from './bake.ts';
import { clean } from './clean.ts';
import { FACADES, facadeOf, towerOf } from './facade.ts';
import { GATE, middleOf, STOREY, wideOf } from './house.ts';
import { box, group, lit, matte } from './kit.ts';
import type { Palette } from './palette.ts';
import { LEVEL } from './world/lots.ts';

const DEEP = 14.9;
const FRONT = DEEP / 2;
/** Of the plate that closes the building, wherever it ends. */
const PLATE = 0.5;

export function createShell({ wood, isDark }: Palette) {
  const root = new Group();
  /** The facade ends at the first one, and goes on above the second one. */
  const edge = new Plane(new Vector3(0, -1, 0), 0);
  const above = new Plane(new Vector3(0, 1, 0), 0);
  let facade = facadeOf(0, isDark);
  let built = '';
  let top = 0;
  let plate = new Group();
  let roof = new Group();
  let portal = new Group();
  let ceiling = new Group();

  const build = (style: number, levels: number, hasWing: boolean): void => {
    clean(root);
    root.clear();
    facade = facadeOf(style, isDark);
    Object.assign(facade, {
      clippingPlanes: [edge, above],
      clipIntersection: true,
      clipShadows: true,
    });
    top = levels * STOREY;
    const [wide, middle] = [wideOf(hasWing), middleOf(hasWing)];
    const [stone, dark] = [matte(isDark ? '#3b474e' : '#a9b1b1', 0.9), matte('#26323a', 0.4)];
    const hall = lit(isDark ? '#ffd9a0' : '#dcebef', isDark ? 1.1 : 0.15);
    const walls = new Mesh(towerOf(wide, top, DEEP, STOREY), facade);
    walls.position.x = middle;
    [walls.castShadow, walls.receiveShadow] = [true, true];
    const slab = [wide + 0.5, PLATE, DEEP + 0.5] as const;
    plate = group(box([...slab], stone, [middle, -PLATE / 2 - 0.02, 0]));
    // Above the open floor, for somebody who stands in it.
    const lamp = lit('#fff1d6', 1.3);
    const lamps = Array.from({ length: hasWing ? 21 : 15 }, (_, i) =>
      box([2.4, 0.04, 0.24], lamp, [
        -8 + Math.floor(i / 3) * 4,
        -PLATE - 0.03,
        (i % 3) * 4.6 - 4.6,
      ]),
    );
    const cover = matte(isDark ? '#46555f' : '#eef0ec', 0.95);
    ceiling = bake(
      group(box([wide - 0.1, PLATE, DEEP - 0.1], cover, [middle, -PLATE / 2, 0]), ...lamps),
    );
    roof = bake(
      group(
        box([wide + 0.5, 0.45, 0.3], stone, [middle, 0.2, FRONT + 0.1]),
        box([wide + 0.5, 0.45, 0.3], stone, [middle, 0.2, -FRONT - 0.1]),
        ...[-1, 1].map((side) =>
          box([0.3, 0.45, DEEP], stone, [middle + (side * (wide + 0.2)) / 2, 0.2, 0]),
        ),
        box([5, 1.8, 3.6], stone, [-5, 0.9, -2.5]),
        box([2.4, 1.1, 2.4], dark, [4.6, 0.55, -3]),
        box([2.4, 1.1, 2.4], dark, [7.6, 0.55, -3]),
      ),
    );
    roof.position.y = top;
    // A wide lobby with a canopy tells where the front is.
    portal = bake(
      group(
        box([8.6, 3, 0.3], hall, [GATE.x, 1.5, FRONT], 0.04),
        ...[-4.2, -2.7, 2.7, 4.2].map((x) =>
          box([0.16, 3, 0.4], dark, [GATE.x + x, 1.5, FRONT], 0.02),
        ),
        box([9.6, 0.28, 2.4], matte(wood, 0.7), [GATE.x, 3.35, FRONT + 1]),
      ),
    );
    const ground = box([wide + 0.5, 0.3, DEEP + 0.5], stone, [middle, LEVEL + 0.06, 0], 0.03);
    // One slope for everybody, with or without wheels.
    const ramp = box([2.7, 0.1, 3.95], stone, [GATE.x, -0.17, 9.6], 0.03);
    ramp.rotation.x = Math.atan2(-LEVEL, 3.9);
    root.add(walls, plate, roof, portal, ceiling, ground, ramp);
  };

  return {
    root,
    height: (): number => top,
    /** `look` chooses the kind of facade. Light in the windows tells that somebody is at work. */
    show: (look: number, levels: number, hasWing: boolean, isBusy: boolean): void => {
      const style = look % FACADES.length;
      const key = `${style}/${levels}/${hasWing}`;
      if (built !== key) build(style, levels, hasWing);
      built = key;
      facade.emissiveIntensity = isBusy ? (isDark ? 1.5 : 0.2) : 0.03;
    },
    /** Nothing above this height is drawn. */
    cutAt: (height: number): void => {
      [edge.constant, above.constant] = [height - 0.05, -1e6];
      plate.position.y = height;
      [plate.visible, ceiling.visible] = [true, false];
      roof.visible = height >= top;
      portal.visible = height > 3.6;
    },
    /** The whole building, but one floor of it has real walls and a ceiling instead. */
    openAt: (level: number): void => {
      const [from, to] = [level * STOREY, (level + 1) * STOREY];
      [edge.constant, above.constant] = [from - 0.02, -to + 0.02];
      ceiling.position.y = to;
      [ceiling.visible, roof.visible, plate.visible] = [true, true, true];
      plate.position.y = top;
      portal.visible = level > 0;
    },
  };
}

export type Shell = ReturnType<typeof createShell>;
