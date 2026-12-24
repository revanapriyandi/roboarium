// The right side of a floor: an office of its own for everybody who leads or has a special role.
import type { Group } from 'three';

import { bake } from './bake.ts';
import { SEATS } from './floors.ts';
import { tableOf } from './furniture/desks.ts';
import { plantOf } from './furniture/plants.ts';
import { boardsOf } from './hall.ts';
import { rightOf, WING } from './house.ts';
import { box, group, matte, place, tube } from './kit.ts';
import type { Palette } from './palette.ts';
import { DESKS, ROOMS } from './places.ts';
import { DOORWAY } from './plans.ts';
import { glassOf } from './rails.ts';
import { dice } from './world/dice.ts';

const [LEFT, RIGHT] = [rightOf(false), rightOf(true)];
const [HIGH, HALF] = [2.6, ROOMS.deep / 2];

/** Glass from the floor up, with a slim frame. `isAcross` for one that runs from left to right. */
function paneOf(palette: Palette, x: number, z: number, long: number, isAcross: boolean): Group {
  const [glass, frame] = [glassOf(palette), matte(palette.ink, 0.5)];
  const size = (thick: number, high: number): [number, number, number] =>
    isAcross ? [long, high, thick] : [thick, high, long];
  return group(
    box(size(0.04, HIGH), glass, [x, HIGH / 2, z], 0.01),
    box(size(0.09, 0.08), frame, [x, HIGH, z], 0.02),
    box(size(0.09, 0.08), frame, [x, 0.04, z], 0.02),
  );
}

function officeOf(palette: Palette, room: number): Group {
  const { wood, white, ink, leaf, zones, paper, signal, good, isDark } = palette;
  const z = ROOMS.zs[room]!;
  const [x, front] = DESKS[SEATS + room]!;
  const [oak, top, dark] = [matte(wood, 0.7), matte(white, 0.5), matte(ink, 0.6)];
  const carpet = matte(isDark ? '#33414f' : '#aebccb', 1);
  const cover = matte(isDark ? '#7a5344' : '#c98d72', 0.95);
  const random = dice(room * 7 + 3);
  const spines = [zones.read, zones.write, paper, signal, good].map((colour) => matte(colour));
  const books = Array.from({ length: 11 }, (_, i) => {
    const high = 0.24 + random() * 0.14;
    const spine = spines[Math.floor(random() * spines.length)]!;
    return box([0.09, high, 0.24], spine, [x - 0.6 + i * 0.11, 0.84 + high / 2, z - 2.14], 0.01);
  });
  const [from, to] = [z + DOORWAY.at - DOORWAY.half, z + DOORWAY.at + DOORWAY.half];
  return group(
    place(tableOf(palette)(1), [x, 0, front]),
    // A wider desk than the others have, in front of it a chair for visitors.
    box([2.5, 0.05, 0.42], oak, [x, 0.92, front + 0.62], 0.02),
    ...[-1.15, 1.15].map((side) => box([0.06, 0.9, 0.4], oak, [x + side, 0.45, front + 0.62])),
    tube([0.36, 0.3, 0.42], cover, [x - 0.4, 0.21, front + 1.5], 24),
    box([4.4, 0.03, 3.9], carpet, [x - 0.5, 0.015, z], 0.01),
    box([1.7, 0.8, 0.4], oak, [x - 0.05, 0.4, z - 2.16], 0.03),
    ...books,
    place(plantOf(top, matte(leaf, 0.8), 0.95), [RIGHT - 0.55, 0, z - 1.95]),
    paneOf(palette, LEFT, (z - HALF + from) / 2, from - z + HALF, false),
    paneOf(palette, LEFT, (z + HALF + to) / 2, z + HALF - to, false),
    box([0.1, 0.08, 2 * DOORWAY.half], dark, [LEFT, HIGH, z + DOORWAY.at], 0.02),
    ...(room ? [paneOf(palette, LEFT + WING / 2, z - HALF, WING, true)] : []),
  );
}

/** Below the offices, in the lobby, there is a place to wait. */
function loungeOf({ wood, leaf, white, isDark }: Palette): Group {
  const [cover, oak] = [matte(isDark ? '#3e5f58' : '#7ba195', 0.95), matte(wood, 0.7)];
  const x = LEFT + WING / 2 + 0.4;
  const sofas = [-3.4, 3.4].flatMap((z) => [
    box([3.2, 0.42, 1], cover, [x, 0.25, z], 0.12),
    box([3.2, 0.5, 0.28], cover, [x, 0.62, z - 0.4], 0.12),
    box([1.3, 0.06, 0.7], oak, [x, 0.4, z + 1.35], 0.03),
    ...[-0.5, 0.5].map((side) => box([0.06, 0.38, 0.6], oak, [x + side, 0.19, z + 1.35])),
  ]);
  const pot = matte(white, 0.4);
  const plants = [-6.3, 0, 6.3].map((z) =>
    place(plantOf(pot, matte(leaf, 0.8), 1.25), [RIGHT - 0.7, 0, z]),
  );
  return group(...sofas, ...plants);
}

export function createWing(palette: Palette, isLobby: boolean) {
  const { plaster, white, stone } = palette;
  const x = LEFT + WING / 2;
  const back = bake(
    group(
      box([WING, 3.7, 0.22], matte(plaster, 0.95), [x, 1.85, -7.1]),
      box([WING + 0.1, 0.1, 0.28], matte(white, 0.7), [x, 3.74, -7.1]),
    ),
  );
  const boards = place(boardsOf(palette, WING, 14.2), [x - 0.1, 0.002, 0]);
  const rooms = isLobby ? [loungeOf(palette)] : ROOMS.zs.map((_, room) => officeOf(palette, room));
  const root = group(
    box([WING, 0.5, 14.6], matte(stone, 0.95), [x, -0.255, 0], 0.08),
    boards,
    back,
    bake(group(...rooms)),
  );
  return {
    root,
    tick: (eyeZ: number, isOnFoot: boolean): void => {
      back.visible = isOnFoot || eyeZ > -7;
    },
  };
}
