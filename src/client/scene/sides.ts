// From where the camera can look, with the names and the keys of Blender. Its third axis points up,
// and ours points to the viewer, so what is Y there goes from the door to the back of the building.
import { TILT } from './air.ts';

export type Side = 'front' | 'back' | 'left' | 'right' | 'top';

/** Around the building from its door, and down from above, in radians. */
export const SIDES: Record<Side, { theta: number; phi: number }> = {
  front: { theta: 0, phi: TILT.side },
  right: { theta: Math.PI / 2, phi: TILT.side },
  back: { theta: Math.PI, phi: TILT.side },
  left: { theta: -Math.PI / 2, phi: TILT.side },
  top: { theta: 0, phi: TILT.top },
};

/** One press of a key turns the camera this far. */
export const STEP = Math.PI / 12;

type Point = readonly [x: number, y: number, z: number];

/** Where a direction shows on the page: right, up, and towards the viewer. Each from -1 to 1. */
export function seenFrom(theta: number, phi: number, [x, y, z]: Point): Point {
  const [sin, cos] = [Math.sin(theta), Math.cos(theta)];
  const around = x * sin + z * cos;
  return [
    x * cos - z * sin,
    y * Math.sin(phi) - around * Math.cos(phi),
    y * Math.cos(phi) + around * Math.sin(phi),
  ];
}
