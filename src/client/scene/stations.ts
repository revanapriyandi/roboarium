// Things in the building that tell something, or do something, for whoever stands before them.
import { Box3, type Ray, Vector3 } from 'three';

/** Files on the shelves, plans at the whiteboard, commands at the servers, tests at the devices. */
export type StationName = 'files' | 'plans' | 'commands' | 'tests' | 'coffee';

interface Station {
  name: StationName;
  /** Where one stands to use it. */
  x: number;
  z: number;
  /** What can be clicked: its middle, and how wide, high and deep it is. */
  at: [x: number, y: number, z: number];
  size: [wide: number, high: number, deep: number];
}

const REACH = 1.7;

/** Measured from the middle of a floor. The lobby has none of them. */
export const STATIONS: Station[] = [
  { name: 'files', x: -5.8, z: -5.4, at: [-5.8, 1.5, -6.55], size: [5.8, 3, 0.7] },
  { name: 'plans', x: 0.75, z: -5.7, at: [0.75, 2.1, -6.8], size: [5.3, 2.1, 0.3] },
  { name: 'commands', x: 7.2, z: -5, at: [7.2, 1.4, -6.3], size: [4.7, 2.8, 1.1] },
  { name: 'tests', x: -8.1, z: -0.4, at: [-9.3, 1.3, -0.4], size: [1, 2.6, 5.4] },
  { name: 'coffee', x: 8.6, z: 5.3, at: [8.6, 1.3, 6.3], size: [1, 0.9, 0.8] },
];

export function stationNear({ x, z }: { x: number; z: number }): StationName | null {
  const away = (one: Station): number => Math.hypot(one.x - x, one.z - z);
  const [best] = [...STATIONS].sort((a, b) => away(a) - away(b));
  return best && away(best) < REACH ? best.name : null;
}

/** `from` is the middle of the floor, in the world. */
export function stationHit(ray: Ray, from: Vector3): StationName | null {
  const point = new Vector3();
  const hits = STATIONS.flatMap(({ name, at, size }) => {
    const middle = new Vector3(...at).add(from);
    const box = new Box3().setFromCenterAndSize(middle, new Vector3(...size));
    return ray.intersectBox(box, point) ? [{ name, away: point.distanceTo(ray.origin) }] : [];
  });
  return hits.sort((a, b) => a.away - b.away)[0]?.name ?? null;
}
