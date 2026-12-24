// Floor and walls of an office. It has no roof, so that everybody can look in.
import {
  CanvasTexture,
  type Group,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  RepeatWrapping,
  SRGBColorSpace,
} from 'three';

import type { Kind } from '../../shared/types.ts';
import type { IconName } from '../ui/icon-shapes.ts';
import { bake } from './bake.ts';
import { drawIcon } from './glyph.ts';
import { box, group, matte } from './kit.ts';
import type { Palette } from './palette.ts';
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
const WINDOWS = [-4.75, -1.6, 1.55, 4.7];

function sheet(wide: number, high: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [wide, high];
  return [canvas, canvas.getContext('2d')!];
}

function lie(canvas: HTMLCanvasElement, wide: number, deep: number, isRug: boolean): Mesh {
  const map = new CanvasTexture(canvas);
  [map.colorSpace, map.anisotropy] = [SRGBColorSpace, 8];
  if (!isRug) {
    [map.wrapS, map.wrapT] = [RepeatWrapping, RepeatWrapping];
    map.repeat.set(wide / 5, deep / 5);
  }
  const paint = { map, transparent: isRug, roughness: isRug ? 1 : 0.6 };
  const mesh = new Mesh(new PlaneGeometry(wide, deep), new MeshStandardMaterial(paint));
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
function boardsOf({ plank, isDark }: Palette): Mesh {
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
  return lie(canvas, WIDE, DEEP, false);
}

/** Windows down to the floor. Behind them lies the city. */
function windowsOf({ ink, plaster, isDark }: Palette): Group {
  const [frame, paint] = [matte(ink, 0.5), matte(plaster, 0.95)];
  const glass = new MeshStandardMaterial({
    color: isDark ? '#5d86a6' : '#bfe3f0',
    transparent: true,
    opacity: 0.22,
    roughness: 0.08,
    depthWrite: false,
  });
  return bake(
    group(
      box([0.22, 0.22, DEEP], paint, [-10.1, 0.11, 0]),
      box([0.24, 0.3, DEEP], paint, [-10.1, 3.55, 0]),
      ...[-6.95, 6.95].map((z) => box([0.24, 3.7, 0.4], paint, [-10.1, 1.85, z])),
      ...WINDOWS.map((z) => box([0.05, 3.2, 3.05], glass, [-10.1, 1.8, z], 0.01)),
      ...[-6.3, -3.17, -0.02, 3.13, 6.26].map((z) =>
        box([0.14, 3.25, 0.09], frame, [-10.1, 1.8, z], 0.02),
      ),
      box([0.12, 0.07, 12.6], frame, [-10.1, 2.75, 0], 0.02),
    ),
  );
}

export function createHall(palette: Palette) {
  const { white, plaster, wood, stone } = palette;
  const [paint, trim, slab] = [matte(plaster, 0.95), matte(wood, 0.8), matte(stone, 0.95)];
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
  const left = windowsOf(palette);
  const floor = boardsOf(palette);
  floor.position.y = 0.002;
  const root = group(
    box([20.6, 0.5, 14.6], matte(stone, 0.95), [0, -0.255, 0], 0.08),
    floor,
    ...RUGS.map((rug) => rugOf(rug, palette)),
    ...[8.2, 9.6, 11].map((z) => box([2.6, 0.12, 1.05], slab, [1.7, -0.19, z], 0.04)),
    back,
    left,
  );
  return {
    root,
    left,
    /** A wall between the visitor and the room steps aside. */
    tick: (eyeX: number, eyeZ: number, isHouse: boolean): void => {
      back.visible = isHouse || eyeZ > -7;
      left.visible = isHouse || eyeX > -10;
    },
  };
}
