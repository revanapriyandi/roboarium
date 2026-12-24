// The meeting room in the lobby. Here a new project begins: whoever is recruited comes to the table.
import { Group } from 'three';

import { bake } from './bake.ts';
import { clean } from './clean.ts';
import { plantOf } from './furniture/plants.ts';
import { createSheet, drawIcon } from './glyph.ts';
import { box, ease, group, lit, matte, place, tube } from './kit.ts';
import { lookOf } from './looks.ts';
import type { Palette } from './palette.ts';
import { MEETING } from './plans.ts';
import { glassOf } from './rails.ts';
import { createRobot, type Robot } from './robot.ts';

export interface Meeting {
  title: string;
  /** The ids that give the robots their look. The first one leads. */
  team: string[];
}

interface Guest {
  robot: Robot;
  root: Group;
  age: number;
}

const FONT = "'Schibsted Grotesk Variable', sans-serif";
const { left, right, back, front, table, door } = MEETING;
const HIGH = 2.7;
const HELLO = 2; // seconds of waving
/** At a table nobody should tower over somebody who sits. */
const SIZE = 0.72;
/** Three behind the table, and three in front of it. */
const CHAIRS = [-1, 1].flatMap((side) =>
  [0, -1.05, 1.05].map((aside) => ({
    x: table.x + 0.2 + aside,
    z: table.z + side * 1.18,
    turn: side < 0 ? 0 : Math.PI,
  })),
);

function roomOf(palette: Palette): Group {
  const { wood, white, ink, leaf, metal, isDark } = palette;
  const [glass, frame, oak] = [glassOf(palette), matte(ink, 0.6), matte(wood, 0.7)];
  const [top, steel] = [matte(white, 0.6), matte(metal, 0.35)];
  const wall = (fromX: number, fromZ: number, toX: number, toZ: number) => {
    const [wide, deep] = [toX - fromX + 0.05, toZ - fromZ + 0.05];
    const [x, z] = [(fromX + toX) / 2, (fromZ + toZ) / 2];
    return [
      box([wide, HIGH, deep], glass, [x, HIGH / 2, z], 0.01),
      box([wide + 0.04, 0.08, deep + 0.04], frame, [x, HIGH, z], 0.01),
      box([wide + 0.04, 0.08, deep + 0.04], frame, [x, 0.04, z], 0.01),
    ];
  };
  const { x, z, halfWide, halfDeep } = table;
  return bake(
    group(
      ...wall(left, back, left, door.from),
      ...wall(left, front, right, front),
      ...wall(right, back, right, front),
      box([0.1, 0.08, door.to - door.from], frame, [left, HIGH, (door.from + door.to) / 2], 0.01),
      box(
        [right - left, 0.03, front - back],
        matte(isDark ? '#33414f' : '#b9c4cf', 1),
        [(left + right) / 2, 0.015, (back + front) / 2],
        0.01,
      ),
      box([2 * halfWide, 0.07, 2 * halfDeep], oak, [x, 0.76, z], 0.03),
      ...[-1, 1].map((side) => box([0.5, 0.72, 0.5], top, [x + side * 0.9, 0.38, z], 0.03)),
      box([0.5, 0.04, 0.3], frame, [x, 0.81, z], 0.02),
      // The chair of the owner, at the head of the table.
      box([0.56, 0.09, 0.56], matte('#c98d72', 0.95), [MEETING.seat.x, 0.43, MEETING.seat.z], 0.04),
      box([0.1, 0.62, 0.54], matte('#c98d72', 0.95), [MEETING.seat.x - 0.3, 0.8, MEETING.seat.z]),
      tube([0.04, 0.04, 0.36], steel, [MEETING.seat.x, 0.22, MEETING.seat.z], 10),
      tube([0.28, 0.3, 0.04], steel, [MEETING.seat.x, 0.04, MEETING.seat.z], 20),
      box([3.3, 1.75, 0.07], frame, [x, 1.75, back + 0.1], 0.03),
      box([3, 0.05, 0.1], lit('#fff1d6', 1.2), [x, HIGH + 0.3, z], 0.01),
      place(plantOf(top, matte(leaf, 0.8), 0.9), [right - 0.4, 0, back + 0.45]),
    ),
  );
}

export function createMeeting(palette: Palette, isCalm: boolean) {
  const screen = createSheet(3.1, [640, 330]);
  screen.mesh.position.set(table.x, 1.75, back + 0.15);
  const root = new Group();
  root.add(roomOf(palette), screen.mesh);
  const guests = new Map<string, Guest>();
  /** Everybody keeps their chair while others come and go. */
  const chairs: (string | null)[] = CHAIRS.map(() => null);

  const enter = (id: string, isLead: boolean): void => {
    const free = chairs.indexOf(null);
    const chair = CHAIRS[free];
    if (!chair) return;
    chairs[free] = id;
    const robot = createRobot(lookOf(id, isLead), free * 1.7);
    const guest = place(group(robot.root), [chair.x, 0, chair.z], chair.turn);
    guest.scale.setScalar(0.001);
    root.add(guest);
    guests.set(id, { robot, root: guest, age: 0 });
  };
  const leave = (id: string): void => {
    const guest = guests.get(id)!;
    root.remove(guest.root);
    clean(guest.root);
    guests.delete(id);
    chairs[chairs.indexOf(id)] = null;
  };

  return {
    root,
    show: (meeting: Meeting | null): void => {
      const team = meeting?.team ?? [];
      for (const id of [...guests.keys()]) if (!team.includes(id)) leave(id);
      team.forEach((id, i) => guests.has(id) || enter(id, i === 0));
      const title = meeting?.title ?? '';
      screen.write(`${title}/${team.length}`, (pen, wide, high) => {
        pen.fillStyle = '#10181d';
        pen.fillRect(0, 0, wide, high);
        pen.strokeStyle = palette.isDark ? '#8fd3bf' : '#7fe0c4';
        drawIcon(pen, title ? 'build' : 'said', wide / 2, title ? 92 : high / 2, title ? 96 : 140);
        if (!title) return;
        pen.fillStyle = '#ffffff';
        [pen.font, pen.textAlign, pen.textBaseline] = [`700 58px ${FONT}`, 'center', 'middle'];
        pen.fillText(title, wide / 2, 205, wide - 60);
        for (let i = 0; i < CHAIRS.length; i++) {
          pen.fillStyle = i < team.length ? '#7fe0c4' : '#34464c';
          pen.beginPath();
          pen.arc(wide / 2 + (i - 2.5) * 40, 278, 11, 0, 7);
          pen.fill();
        }
      });
    },
    tick: (time: number, passed: number): void => {
      for (const guest of guests.values()) {
        guest.age += passed;
        const size = guest.root.scale.x;
        guest.root.scale.setScalar(isCalm ? SIZE : size + (SIZE - size) * ease(6, passed));
        const isNew = guest.age < HELLO;
        guest.robot.tick(isCalm ? 0 : time, passed, {
          mood: isNew ? 'waving' : 'resting',
          emotion: isNew ? 'curious' : 'confident',
          speed: 0,
          isNoticed: false,
        });
      }
    },
  };
}
