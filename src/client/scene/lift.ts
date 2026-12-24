// The lift in the core of the building: a closed shaft, and a cabin with doors and a display.
import { Group, Plane, Vector3 } from 'three';

import { bake } from './bake.ts';
import { clean } from './clean.ts';
import { createSheet, drawIcon } from './glyph.ts';
import { levelOf, LIFT, STOREY } from './house.ts';
import { box, ease, group, lit, matte, type Finish } from './kit.ts';
import type { Palette } from './palette.ts';
import { LEVEL } from './world/lots.ts';

const WIDE = 2 * LIFT.half;
/** Of the cabin, from its middle to its walls. */
const [HALF, HIGH, DOOR] = [LIFT.half - 0.08, 2.6, 0.8];
/** Where a door is that goes this far from 0 to 1: soft at both ends. */
export const slide = (share: number): number => share * share * (3 - 2 * share);

function cabinOf({ metal, wood, ink, isDark }: Palette) {
  const [steel, oak, dark] = [matte(metal, 0.3), matte(wood, 0.7), matte(ink, 0.5)];
  const pane = matte(isDark ? '#6b7a80' : '#dfe5e3', 0.25);
  const lamp = lit('#fff1d6', isDark ? 1.6 : 1.2);
  const side = (z: number) => [
    box([2 * HALF, HIGH, 0.05], pane, [0, HIGH / 2, z], 0.01),
    box([2 * HALF - 0.1, 0.06, 0.06], steel, [0, 0.95, z * 0.95], 0.02),
    box([2 * HALF, 0.5, 0.06], oak, [0, 0.3, z * 0.985], 0.01),
  ];
  const [edge, post] = [HALF - 0.03, (HALF - DOOR) / 2];
  const walls = bake(
    group(
      box([2 * HALF, 0.1, 2 * HALF], dark, [0, -0.03, 0], 0.01),
      box([2 * HALF, 0.08, 2 * HALF], pane, [0, HIGH, 0], 0.01),
      box([1.3, 0.03, 1.3], lamp, [0, HIGH - 0.05, 0], 0.02),
      ...side(HALF),
      ...side(-HALF),
      box([0.05, HIGH, 2 * HALF], pane, [-HALF, HIGH / 2, 0], 0.01),
      // Around the doors.
      ...[-1, 1].map((z) =>
        box([0.08, HIGH, HALF - DOOR], steel, [edge, HIGH / 2, z * (DOOR + post)]),
      ),
      box([0.08, HIGH - 2.2, 2 * HALF], steel, [edge, (HIGH + 2.2) / 2, 0], 0.01),
      box([0.05, 0.5, 0.18], dark, [edge - 0.06, 1.2, DOOR + 0.16], 0.02),
    ),
  );
  const doors = [-1, 1].map((z) =>
    box([0.05, 2.2, DOOR], steel, [edge + 0.02, 1.1, (z * DOOR) / 2], 0.01),
  );
  const display = createSheet(0.62, [256, 128]);
  display.mesh.position.set(edge - 0.06, 2.38, 0);
  display.mesh.rotation.y = -Math.PI / 2;
  return { root: group(walls, ...doors, display.mesh), doors, display };
}

export function createLift(palette: Palette) {
  const { metal, isDark, signal } = palette;
  /** Nothing of the shaft is drawn above the floor that is open for a camera in the air. */
  const edge = new Plane(new Vector3(0, -1, 0), 0);
  const cut = (paint: Finish): Finish =>
    Object.assign(paint, { clippingPlanes: [edge], clipShadows: true });
  const shaft = new Group();
  const cabin = cabinOf(palette);
  const root = group(shaft, cabin.root);
  root.position.set(LIFT.x, 0, LIFT.z);
  let built = 0;

  const build = (high: number): void => {
    clean(shaft);
    shaft.clear();
    const [steel, wall] = [
      cut(matte(metal, 0.35)),
      cut(matte(isDark ? '#4a565d' : '#b4bab7', 0.95)),
    ];
    const [tall, middle] = [high - LEVEL, (high + LEVEL) / 2];
    shaft.add(
      ...Array.from({ length: Math.ceil(high / STOREY) }, (_, level) =>
        box([0.06, 0.1, WIDE], steel, [-LIFT.half + 0.03, level * STOREY, 0], 0.01),
      ),
      box([WIDE, tall, 0.04], wall, [0, middle, LIFT.half], 0.01),
      box([WIDE, tall, 0.04], wall, [0, middle, -LIFT.half], 0.01),
      box([0.04, tall, WIDE], wall, [-LIFT.half, middle, 0], 0.01),
    );
  };

  return {
    root,
    /** `high` is the whole building. */
    show: (high: number): void => {
      if (high !== built) build(high);
      built = high;
    },
    /**
     * `top` is where the shaft ends, and `doors` goes from 0 for closed to 1 for open. `rider` is
     * the height of somebody in the cabin.
     */
    tick: (
      passed: number,
      {
        top,
        level,
        rider,
        doors,
      }: { top: number; level: number; rider: number | null; doors: number },
    ): void => {
      edge.constant = top;
      const { position } = cabin.root;
      const wish = rider ?? level * STOREY;
      const way = wish - position.y;
      position.y += way * (rider === null ? ease(4, passed) : 1);
      cabin.root.visible = position.y < top;
      cabin.doors.forEach((door, i) => {
        door.position.z = (i ? 1 : -1) * (DOOR / 2 + slide(doors) * DOOR * 0.94);
      });
      const now = levelOf(position.y);
      const arrow = Math.abs(way) < 0.004 ? '' : way > 0 ? 'up' : 'down';
      cabin.display.write(`${now}/${arrow}`, (pen, wide, high) => {
        pen.fillStyle = '#0b1214';
        pen.fillRect(0, 0, wide, high);
        [pen.fillStyle, pen.strokeStyle] = [signal, signal];
        pen.font = "700 104px 'Schibsted Grotesk Variable', sans-serif";
        [pen.textAlign, pen.textBaseline] = ['center', 'middle'];
        pen.fillText(now ? String(now) : 'L', arrow ? wide * 0.66 : wide / 2, high / 2 + 6);
        if (arrow) drawIcon(pen, arrow, wide * 0.28, high / 2, 90);
      });
    },
  };
}
