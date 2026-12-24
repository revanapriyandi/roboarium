// What stands in the way in the lobby and in the offices, measured from the middle of a floor.
import { SEATS } from './floors.ts';
import { rightOf, WING } from './house.ts';
import { DESKS, ROOMS } from './places.ts';
import type { Box, Circle } from './world/solids.ts';

/** The meeting room: glass walls, a door on the left, and a table with the owner at its head. */
export const MEETING = {
  left: 5,
  right: 9.95,
  back: -6.9,
  front: -1.1,
  door: { from: -2.6, to: -1.1 },
  table: { x: 7.75, z: -4, halfWide: 1.4, halfDeep: 0.6 },
  seat: { x: 5.95, z: -4, turn: Math.PI / 2, high: 0.47 },
};

export const LOBBY_BOXES: Box[] = [
  [
    MEETING.left,
    (MEETING.back + MEETING.door.from) / 2,
    0.06,
    (MEETING.door.from - MEETING.back) / 2,
  ],
  [(MEETING.left + MEETING.right) / 2, MEETING.front, (MEETING.right - MEETING.left) / 2, 0.06],
  [MEETING.right, (MEETING.back + MEETING.front) / 2, 0.06, (MEETING.front - MEETING.back) / 2],
  [MEETING.table.x, MEETING.table.z, MEETING.table.halfWide, MEETING.table.halfDeep, 0.8],
  [1.7, -3.2, 2.4, 0.5, 1.09], // reception, and who works there
  [1.7, -4.05, 0.4, 0.4],
  [-6.6, -2.5, 1.5, 0.55, 0.46], // sofas
  [-6.6, 0.6, 1.5, 0.55, 0.46],
];
export const LOBBY_CIRCLES: Circle[] = [
  [-9.2, -6.2, 0.35],
  [9.2, 0.2, 0.35],
  [-9.2, 6.2, 0.35],
  [9.2, 6.2, 0.35],
];

/** Of an office, as seen from its middle. */
export const DOORWAY = { at: -0.58, half: 0.75 };

export const OFFICE_BOXES: Box[] = ROOMS.zs.flatMap((z, room): Box[] => {
  const [x, front] = DESKS[SEATS + room]!;
  const [left, half] = [rightOf(false), ROOMS.deep / 2];
  const [from, to] = [z + DOORWAY.at - DOORWAY.half, z + DOORWAY.at + DOORWAY.half];
  return [
    [x, front + 0.2, 1.25, 0.65, 0.95],
    [x - 0.05, z - 2.16, 0.85, 0.22, 0.8],
    [left, (z - half + from) / 2, 0.05, (from - z + half) / 2],
    [left, (z + half + to) / 2, 0.05, (z + half - to) / 2],
    ...(room ? [[left + WING / 2, z - half, WING / 2, 0.05] satisfies Box] : []),
  ];
});
