import type { Group } from 'three';

import type { Kind } from '../../../shared/types.ts';
import { bake } from '../bake.ts';
import { createSheet, drawIcon } from '../glyph.ts';
import { SEATS } from '../floors.ts';
import { box, group, lit, matte, place, tube } from '../kit.ts';
import type { Palette } from '../palette.ts';
import { DESKS } from '../places.ts';
import { dice } from '../world/dice.ts';
import type { Furniture } from './furniture.ts';
import { plantOf } from './plants.ts';

/** The picture on a computer, measured from the middle of its desk, and in metres. */
export const MONITOR = { y: 1.36, z: 0.145, wide: 1.05, high: (1.05 * 120) / 256 };

/** Whose desk it is, and what its computer is busy with. */
export interface Occupant {
  name: string;
  /** Nothing while the agent is away from its desk. */
  kind: Kind | null;
}

export interface Desks extends Furniture {
  show: (occupants: (Occupant | null)[]) => void;
}

const ICON = { read: 'read', test: 'test', run: 'run', think: 'think', rest: 'think' } as const;
const [SCREEN_WIDE, SCREEN_HIGH] = [256, 120];

/** A white desk that goes up and down, with a keyboard and a lamp or a plant. */
export function tableOf({ wood, white, metal, ink, leaf, isDark }: Palette) {
  const [top, oak, steel, dark] = [
    matte(white, 0.45),
    matte(wood, 0.7),
    matte(metal, 0.4),
    matte(ink, 0.4),
  ];
  const [warm, green] = [lit('#ffd596', isDark ? 1.8 : 0.5), matte(leaf, 0.8)];
  return (i: number): Group =>
    group(
      box([1.9, 0.055, 0.95], top, [0, 0.905, 0], 0.025),
      ...[-0.78, 0.78].flatMap((side) => [
        box([0.09, 0.86, 0.09], steel, [side, 0.45, 0], 0.02),
        box([0.09, 0.05, 0.8], steel, [side, 0.03, 0], 0.02),
      ]),
      box([1.5, 0.34, 0.03], oak, [0, 0.68, 0.38], 0.01),
      box([0.46, 0.02, 0.16], dark, [0, 0.945, -0.24], 0.008),
      box([0.07, 0.025, 0.11], dark, [0.36, 0.945, -0.24], 0.01),
      box([1.12, 0.56, 0.045], dark, [0, 1.36, 0.17], 0.02),
      box([0.08, 0.3, 0.05], steel, [0, 1.08, 0.21], 0.01),
      box([0.34, 0.02, 0.22], steel, [0, 0.945, 0.2], 0.008),
      ...(i % 2
        ? [
            tube([0.1, 0.11, 0.03], dark, [0.76, 0.95, 0.15], 16),
            tube([0.014, 0.014, 0.5], dark, [0.76, 1.2, 0.15], 6),
            box([0.36, 0.03, 0.08], warm, [0.62, 1.45, 0.1], 0.012),
          ]
        : [place(plantOf(oak, green, 0.36), [-0.76, 0.93, 0.18])]),
    );
}

/** Cut off, because letters that are squeezed cannot be read. */
function shorten(pen: CanvasRenderingContext2D, name: string, wide: number): string {
  if (pen.measureText(name).width <= wide) return name;
  let short = name;
  while (short && pen.measureText(`${short}…`).width > wide) short = short.slice(0, -1);
  return `${short.trimEnd()}…`;
}

export function desksOf(palette: Palette): Desks {
  const { zones } = palette;
  const tableAt = tableOf(palette);
  // Those in the offices come with the offices.
  const hall = DESKS.slice(0, SEATS);
  const tables = bake(group(...hall.map(([x, z], i) => place(tableAt(i), [x, 0, z]))));

  const computers = DESKS.map(([x, z], i) => {
    const screen = createSheet(MONITOR.wide, [SCREEN_WIDE, SCREEN_HIGH]);
    screen.mesh.position.set(0, MONITOR.y, MONITOR.z);
    screen.mesh.rotation.y = Math.PI;
    // On the back of the screen, for those who look from the front.
    const light = lit(zones.write, 1.2);
    const mark = box([0.16, 0.16, 0.012], light, [0, 1.38, 0.197], 0.005);
    mark.castShadow = false;
    const plate = createSheet(1.44, [360, 72]);
    plate.mesh.position.set(0, 0.68, 0.402);
    const root = place(group(screen.mesh, mark, plate.mesh), [x, 0, z]);

    const draw = (kind: Kind): void =>
      screen.write(kind, (pen, wide, high) => {
        pen.fillStyle = '#10181d';
        pen.fillRect(0, 0, wide, high);
        const colour = zones[kind];
        if (kind !== 'write') {
          pen.strokeStyle = colour;
          drawIcon(pen, ICON[kind], wide / 2, high / 2, 78);
          return;
        }
        // Lines of code, every desk its own.
        const random = dice(i * 13 + 5);
        for (let line = 0; line < 9; line++) {
          const start = 14 + Math.floor(random() * 3) * 16;
          pen.fillStyle = random() > 0.45 ? colour : '#8fa6b2';
          pen.fillRect(start, 10 + line * 12, 34 + random() * 110, 5);
        }
      });

    return {
      root,
      light,
      show: (occupant: Occupant | null): void => {
        root.visible = occupant !== null;
        if (!occupant) return;
        const { name, kind } = occupant;
        [screen.mesh.visible, mark.visible] = [kind !== null, kind !== null];
        if (kind) {
          draw(kind);
          light.color.set(zones[kind]);
          light.emissive.set(zones[kind]);
        }
        plate.write(name, (pen, wide, high) => {
          pen.fillStyle = '#fbfcfa';
          pen.beginPath();
          pen.roundRect(2, 2, wide - 4, high - 4, 14);
          pen.fill();
          pen.fillStyle = '#16211e';
          pen.font = "600 40px 'Schibsted Grotesk Variable', sans-serif";
          [pen.textAlign, pen.textBaseline] = ['center', 'middle'];
          pen.fillText(shorten(pen, name, wide - 32), wide / 2, high / 2 + 2);
        });
      },
    };
  });

  return {
    root: group(tables, ...computers.map(({ root }) => root)),
    show: (occupants) => computers.forEach((one, i) => one.show(occupants[i] ?? null)),
    tick: (time) => {
      computers.forEach(({ light }, i) => {
        light.emissiveIntensity = 1.1 + Math.sin(time * 2.4 + i * 1.9) * 0.35;
      });
    },
  };
}
