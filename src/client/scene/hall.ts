// Floor and walls of an office. It has no roof, so that everybody can look in.
import {
  CanvasTexture,
  type Group,
  Mesh,
  MeshLambertMaterial,
  PlaneGeometry,
  RepeatWrapping,
  SRGBColorSpace,
} from 'three';

import type { Kind } from '../../shared/types.ts';
import type { IconName } from '../ui/icon-shapes.ts';
import { bake } from './bake.ts';
import { drawIcon } from './glyph.ts';
import { LIFT } from './house.ts';
import { box, group, lit, matte } from './kit.ts';
import type { Palette } from './palette.ts';
import { STAIR_DOOR } from './stairwell.ts';
import { dice } from './world/dice.ts';

interface Rug {
  kind: Kind;
  icon: IconName;
  at: [x: number, z: number];
  size: [wide: number, deep: number];
}

const RUGS: Rug[] = [
  { kind: 'write', icon: 'edit', at: [6.75, 1.05], size: [5.9, 8] },
  { kind: 'read', icon: 'read', at: [-5.8, -4.6], size: [5.9, 2.7] },
  { kind: 'think', icon: 'think', at: [0.75, -4.6], size: [5.6, 2.7] },
  { kind: 'run', icon: 'run', at: [7.2, -4.75], size: [4.9, 2] },
  { kind: 'write', icon: 'edit', at: [-6.15, -0.45], size: [4.9, 5.2] },
  { kind: 'rest', icon: 'sleep', at: [-5, 5], size: [8.4, 3.1] },
];

const PIXELS = 96; // per metre
const [WIDE, DEEP] = [20.2, 14.2];

function sheet(wide: number, high: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [wide, high];
  return [canvas, canvas.getContext('2d')!];
}

export function lie(canvas: HTMLCanvasElement, wide: number, deep: number, isRug: boolean): Mesh {
  const map = new CanvasTexture(canvas);
  [map.colorSpace, map.anisotropy] = [SRGBColorSpace, 8];
  if (!isRug) {
    [map.wrapS, map.wrapT] = [RepeatWrapping, RepeatWrapping];
    map.repeat.set(wide / 5, deep / 5);
  }
  const paint = { map, transparent: isRug };
  const mesh = new Mesh(new PlaneGeometry(wide, deep), new MeshLambertMaterial(paint));
  mesh.rotation.x = -Math.PI / 2;
  mesh.receiveShadow = true;
  return mesh;
}

/** A carpet for every kind of work. Its sign tells what is done there, without a word. */
function rugOf({ kind, icon, at: [x, z], size: [wide, deep] }: Rug, palette: Palette): Mesh {
  const [canvas, pen] = sheet(wide * PIXELS, deep * PIXELS);
  const colour = palette.zones[kind];
  const layer = (inset: number, paint: string, share: number): void => {
    [pen.globalAlpha, pen.fillStyle] = [share, paint];
    pen.beginPath();
    pen.roundRect(inset, inset, canvas.width - 2 * inset, canvas.height - 2 * inset, 40 - inset);
    pen.fill();
  };
  layer(0, palette.rug, 1);
  layer(0, colour, 0.55);
  layer(9, palette.rug, 1);
  layer(9, colour, palette.isDark ? 0.24 : 0.2);
  pen.globalAlpha = 0.95;
  pen.strokeStyle = colour;
  drawIcon(pen, icon, canvas.width - 70, canvas.height - 66, 74);
  const rug = lie(canvas, wide, deep, true);
  rug.position.set(x, 0.014, z);
  return rug;
}

/** Oak boards, five metres of them, and then again. */
export function boardsOf({ plank, isDark }: Palette, wide = WIDE, deep = DEEP): Mesh {
  const [canvas, pen] = sheet(1024, 1024);
  const random = dice(71);
  const rows = 20;
  const high = canvas.height / rows;
  for (let row = 0; row < rows; row++) {
    const shift = random() * 340;
    for (let x = -shift; x < canvas.width; x += 341.33) {
      pen.fillStyle = plank;
      pen.fillRect(x, row * high, 342, high);
      pen.fillStyle = random() > 0.5 ? '#ffffff' : '#5a3a1c';
      pen.globalAlpha = random() * (isDark ? 0.06 : 0.11);
      pen.fillRect(x, row * high, 342, high);
      [pen.globalAlpha, pen.fillStyle] = [0.22, '#3d2814'];
      pen.fillRect(x, row * high, 2, high);
      pen.fillRect(x, row * high, 342, 1.5);
      pen.globalAlpha = 1;
    }
  }
  return lie(canvas, wide, deep, false);
}

/** The wall to the core: glass along the stairs, a door to them, and the lift. */
function windowsOf({ ink, plaster, good, isDark }: Palette): Group {
  const [frame, paint, exit] = [matte(ink, 0.5), matte(plaster, 0.95), lit(good, 1)];
  const glass = new MeshLambertMaterial({
    color: isDark ? '#5d86a6' : '#bfe3f0',
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
  });
  const [open, shut] = [STAIR_DOOR.z - STAIR_DOOR.half, STAIR_DOOR.z + STAIR_DOOR.half];
  const pane = (from: number, to: number) =>
    box([0.05, 3.2, to - from], glass, [-10.1, 1.8, (from + to) / 2], 0.01);
  const post = (z: number) => box([0.14, 3.3, 0.09], frame, [-10.1, 1.75, z], 0.02);
  const doorway = LIFT.z - 0.95;
  return bake(
    group(
      ...[
        [-DEEP / 2, open],
        [shut, doorway],
        [LIFT.z + 0.95, DEEP / 2],
      ].map(([from, to]) =>
        box([0.22, 0.12, to! - from!], paint, [-10.1, 0.06, (from! + to!) / 2], 0.01),
      ),
      box([0.24, 0.5, DEEP], paint, [-10.1, 3.65, 0]),
      ...[-6.95, 6.95].map((z) => box([0.24, 3.7, 0.4], paint, [-10.1, 1.85, z])),
      ...[
        [shut, -1.9],
        [-1.9, 0.1],
        [0.1, 1.9],
      ].flatMap(([from, to]) => [pane(from!, to!), post(from!), post(to!)]),
      box([0.16, 0.1, 2 * STAIR_DOOR.half], frame, [-10.1, 2.4, STAIR_DOOR.z], 0.02),
      box([0.05, 0.95, 2 * STAIR_DOOR.half], glass, [-10.1, 2.9, STAIR_DOOR.z], 0.01),
      box([0.06, 0.2, 0.5], exit, [-9.95, 2.62, STAIR_DOOR.z], 0.03),
      // Behind these parts of the wall are pipes and cables.
      ...[
        [-6.95, open],
        [1.95, doorway],
        [LIFT.z + 0.95, 6.95],
      ].map(([from, to]) =>
        box([0.22, 3.6, to! - from!], paint, [-10.1, 1.8, (from! + to!) / 2], 0.01),
      ),
      // The frame of the lift. Its doors move.
      ...[-0.87, 0.87].map((side) =>
        box([0.34, 2.7, 0.16], frame, [-10.1, 1.35, LIFT.z + side], 0.02),
      ),
      box([0.34, 0.95, 1.9], frame, [-10.1, 2.97, LIFT.z], 0.02),
      box([0.38, 0.12, 0.5], exit, [-10.1, 2.68, LIFT.z], 0.03),
    ),
  );
}

/** The floors above the lobby have carpets for the work. */
export function createHall(palette: Palette, isLobby: boolean) {
  const { white, plaster, wood, stone } = palette;
  const [paint, trim] = [matte(plaster, 0.95), matte(wood, 0.8)];
  const slats = Array.from({ length: 9 }, (_, i) =>
    box([0.1, 3.1, 0.06], trim, [4 + i * 0.09 - 0.36, 1.75, -6.96], 0.015),
  );
  const back = bake(
    group(
      box([WIDE, 3.7, 0.22], paint, [0, 1.85, -7.1]),
      box([WIDE, 0.14, 0.05], matte(white, 0.7), [0, 0.07, -6.97], 0.01),
      box([WIDE + 0.2, 0.1, 0.28], matte(white, 0.7), [0, 3.74, -7.1]),
      ...slats,
    ),
  );
  const steel = matte(palette.metal, 0.3);
  const doors = [-1, 1].map((side) =>
    box([0.12, 2.45, 0.8], steel, [-10.1, 1.25, LIFT.z + side * 0.4], 0.02),
  );
  const left = group(windowsOf(palette), ...doors);
  const floor = boardsOf(palette);
  floor.position.y = 0.002;
  const root = group(
    box([20.6, 0.5, 14.6], matte(stone, 0.95), [0, -0.255, 0], 0.08),
    floor,
    ...(isLobby ? [] : RUGS.map((rug) => rugOf(rug, palette))),
    back,
    left,
  );
  return {
    root,
    left,
    /** 1 for a lift that stands open. */
    openLift: (share: number): void => {
      doors.forEach((door, i) => {
        door.position.z = LIFT.z + (i ? 1 : -1) * (0.4 + share * 0.72);
      });
    },
    /** A wall between a camera in the air and the room steps aside. */
    tick: (eyeX: number, eyeZ: number, isOnFoot: boolean): void => {
      back.visible = isOnFoot || eyeZ > -7;
      left.visible = isOnFoot || eyeX > -10;
    },
  };
}
