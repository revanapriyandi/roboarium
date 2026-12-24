// The outside of an office building: rows of windows, some of them lit at night.
import {
  BoxGeometry,
  type BufferAttribute,
  type BufferGeometry,
  CanvasTexture,
  Color,
  MeshStandardMaterial,
  RepeatWrapping,
  SRGBColorSpace,
} from 'three';

import { dice } from './world/dice.ts';

export const FLOOR = 3.4; // metres
const BAY = 3; // metres from one window to the next
const CELLS = 8; // windows of one picture, each way
const PIXELS = 64;

interface Style {
  wall: string;
  glass: string;
  /** How much of a cell is wall: at each side, above and below. */
  side: number;
  above: number;
  below: number;
}

/** Glass, concrete, brick, and dark ribbons. */
export const FACADES: Style[] = [
  { wall: '#dbe5e8', glass: '#6fa3bf', side: 0.05, above: 0.07, below: 0.12 },
  { wall: '#d8d2c4', glass: '#5d7f92', side: 0.2, above: 0.18, below: 0.24 },
  { wall: '#b98468', glass: '#597485', side: 0.24, above: 0.18, below: 0.26 },
  { wall: '#5d6c78', glass: '#94bccd', side: 0, above: 0.2, below: 0.3 },
];

function paper(): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [CELLS * PIXELS, CELLS * PIXELS];
  return [canvas, canvas.getContext('2d')!];
}

function textureOf(canvas: HTMLCanvasElement): CanvasTexture {
  const map = new CanvasTexture(canvas);
  [map.wrapS, map.wrapT] = [RepeatWrapping, RepeatWrapping];
  [map.colorSpace, map.anisotropy] = [SRGBColorSpace, 4];
  return map;
}

/** `emissiveIntensity` is the light in the windows. */
export function facadeOf(style: number, isDark: boolean): MeshStandardMaterial {
  const { wall, glass, side, above, below } = FACADES[style % FACADES.length]!;
  const [[front, pen], [light, lamp]] = [paper(), paper()];
  const random = dice(31 + style * 17);
  const shade = (colour: string, by: number): string =>
    `#${new Color(colour).multiplyScalar(by).getHexString()}`;
  pen.fillStyle = isDark ? shade(wall, 0.32) : wall;
  pen.fillRect(0, 0, front.width, front.height);
  lamp.fillStyle = '#000000';
  lamp.fillRect(0, 0, light.width, light.height);
  for (let i = 0; i < CELLS * CELLS; i++) {
    const [x, y] = [(i % CELLS) * PIXELS, Math.floor(i / CELLS) * PIXELS];
    const [left, top] = [x + side * PIXELS, y + above * PIXELS];
    const [wide, high] = [(1 - 2 * side) * PIXELS, (1 - above - below) * PIXELS];
    pen.fillStyle = shade(glass, (isDark ? 0.3 : 0.9) + random() * 0.18);
    pen.fillRect(left, top, wide, high);
    // The sky, as every window shows it a little differently.
    pen.fillStyle = `rgb(255 255 255 / ${(isDark ? 0.03 : 0.12) + random() * 0.08})`;
    pen.fillRect(left, top, wide, high * 0.4);
    if (random() > 0.45) continue;
    lamp.fillStyle = shade('#ffd596', 0.55 + random() * 0.45);
    lamp.fillRect(left, top, wide, high);
  }
  return new MeshStandardMaterial({
    map: textureOf(front),
    emissiveMap: textureOf(light),
    emissive: '#ffffff',
    emissiveIntensity: isDark ? 0.9 : 0,
    roughness: 0.6,
  });
}

/** The four sides stand on the ground, and windows keep their size on every building. */
export function towerOf(wide: number, high: number, deep: number): BufferGeometry {
  const shape = new BoxGeometry(wide, high, deep).translate(0, high / 2, 0);
  const uv = shape.attributes.uv as BufferAttribute;
  // Right, left, top, bottom, front and back, with four corners each.
  for (let i = 0; i < uv.count; i++) {
    const face = Math.floor(i / 4);
    const isLid = face === 2 || face === 3;
    const long = Math.max(Math.round((face < 2 ? deep : wide) / BAY), 1) / CELLS;
    // All corners of a lid lie on the same bit of wall.
    uv.setXY(i, isLid ? 0 : uv.getX(i) * long, isLid ? 0 : (uv.getY(i) * high) / FLOOR / CELLS);
  }
  return shape;
}
