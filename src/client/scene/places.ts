// The map of a floor: where each kind of work is done, and how to get there.
import { CatmullRomCurve3, Vector3 } from 'three';

import { SEATS } from './floors.ts';
import { HALL } from './world/lots.ts';

export interface Spot {
  x: number;
  z: number;
  /** Which way to look there; 0 is towards the front. */
  turn: number;
  /** Points between this place and the path round the tower. */
  via: [x: number, z: number][];
}

/** Everybody works at a desk. `front` is where somebody waits for you, next to the visitor. */
export type PlaceName = 'desk' | 'read' | 'think' | 'run' | 'rest' | 'front';

const row = (xs: number[], make: (x: number) => Spot): Spot[] => xs.map(make);

/** Offices for those who lead: the middle of each, from the back to the front. */
export const ROOMS = { x: HALL.halfWide + 3, deep: 4.87, zs: [-4.87, 0, 4.87] };
/** Desks stand in front of the robots that work at them. First those of the hall. */
export const DESKS: [x: number, z: number][] = [
  ...[-2.1, 0.9, 3.9].flatMap((z): [number, number][] => [
    [5.3, z],
    [8.3, z],
  ]),
  ...[-1.5, 1.5].flatMap((z): [number, number][] => [
    [-5, z],
    [-7.25, z],
  ]),
  ...ROOMS.zs.map((z): [number, number] => [ROOMS.x + 0.7, z + 0.4]),
];
const BEHIND = 0.98;

/** From the outer desks, the way leads behind the inner ones. */
function atDesk([x, front]: [number, number]): Spot {
  const [z, aisle] = [front - BEHIND, x > 0 ? 3.7 : -3.5];
  const isOuter = Math.abs(x) > 6;
  const via: Spot['via'] = isOuter
    ? [
        [x, z - 0.8],
        [aisle, z - 0.8],
      ]
    : [[aisle, z]];
  return { x, z, turn: 0, via };
}

/** Out of the door, along the outer desks, and between two rows of them. */
function atOffice([x, front]: [number, number], room: number): Spot {
  const [z, lane, corridor] = [front - BEHIND, [-3.88, -0.88, 2.12][room]!, HALL.halfWide - 0.4];
  const via: Spot['via'] = [
    [HALL.halfWide + 0.9, z],
    [corridor, z],
    [corridor, lane],
    [3.7, lane],
  ];
  return { x, z, turn: 0, via };
}

/** Towards the servers or the whiteboard, and a little aside, so that the face can be seen. */
const TO_WALL = Math.PI - 0.45;

export const PLACES: Record<PlaceName, Spot[]> = {
  desk: [
    ...DESKS.slice(0, SEATS).map(atDesk),
    ...DESKS.slice(SEATS).map((desk, room) => atOffice(desk, room)),
  ],
  read: row([-7.9, -6.5, -5.1, -3.7], (x) => ({ x, z: -4.9, turn: 0.35, via: [[x, -3.7]] })),
  think: row([-1.5, 0.1, 1.7, 3], (x) => ({ x, z: -4.9, turn: TO_WALL, via: [[x, -3.8]] })),
  run: row([5.2, 6.6, 8, 9.2], (x) => ({
    x,
    z: -4.85,
    turn: TO_WALL,
    via: [
      [x, -4.1],
      [3.7, -4.1],
    ],
  })),
  rest: [4.1, 5.9].flatMap((z, line) =>
    row([-8.6, -7, -5.4, -3.8, -2.2], (x) => ({
      x: x + line * 0.5,
      z,
      turn: 0.5,
      via: line
        ? [
            [x + 1.3, 5],
            [x + 1.3, 3.1],
          ]
        : [[x, 3.1]],
    })),
  ),
  front: row([0.2, 1.7, 3.2], (x) => ({ x, z: 5.3, turn: 0.6, via: [[x, 4.2]] })),
};

export const TOWER = { radius: 1.75 };
const PATH = { x: 3.1, z: 2.9 };
const STEP = Math.PI / 10;
/** Out of the lift. */
export const DOOR: Spot = { x: -9.4, z: 3.2, turn: Math.PI / 2, via: [[-5.4, 3]] };

const angleOf = ([x, z]: [number, number]): number => Math.atan2(z / PATH.z, x / PATH.x);

/** The shorter way round, between minus and plus half a turn. */
export const nearest = (difference: number): number =>
  Math.atan2(Math.sin(difference), Math.cos(difference));

/** Out of one place, round the tower, and into the other. Nobody rolls through furniture. */
export function routeOf(from: Spot, to: Spot): CatmullRomCurve3 {
  const leave = from.via.at(-1) ?? [from.x, from.z];
  const enter = to.via.at(-1) ?? [to.x, to.z];
  const start = angleOf(leave);
  const way = nearest(angleOf(enter) - start);
  const steps = Math.max(Math.ceil(Math.abs(way) / STEP), 1);
  const round = Array.from({ length: steps + 1 }, (_, i): [number, number] => {
    const angle = start + (way * i) / steps;
    return [Math.cos(angle) * PATH.x, Math.sin(angle) * PATH.z];
  });
  const points: [number, number][] = [
    [from.x, from.z],
    ...from.via,
    ...round,
    ...[...to.via].reverse(),
    [to.x, to.z],
  ];
  const curve = points.map(([x, z]) => new Vector3(x, 0, z));
  return new CatmullRomCurve3(curve, false, 'centripetal');
}
