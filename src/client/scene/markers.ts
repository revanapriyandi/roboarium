// Where to go, for a visitor on foot: glowing pads on the ground, and signs that float above them.
import {
  AdditiveBlending,
  CircleGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  type Quaternion,
  RingGeometry,
  type Vector3,
} from 'three';

import type { Place } from '../../shared/city.ts';
import type { IconName } from '../ui/icon-shapes.ts';
import { createSheet, drawIcon } from './glyph.ts';
import { GATE, heightOf, LIFT, rampHeight } from './house.ts';
import type { Palette } from './palette.ts';
import { MEETING } from './plans.ts';
import { DESK } from './reception.ts';
import type { Words } from './scan.ts';
import { STAIR_DOOR } from './stairwell.ts';
import { LEVEL, LOTS } from './world/lots.ts';

const FONT = "'Schibsted Grotesk Variable', sans-serif";
const [WIDE, HIGH] = [512, 128];
/** On the sidewalk in front of your building. */
export const START = { x: GATE.x, z: 13.4 };
/** In front of the doors of the lift. */
export const LIFT_PAD = { x: LIFT.x + 2.55, z: LIFT.z };

/** In front of the door of the meeting room. */
export const MEETING_PAD = { x: MEETING.left - 1, z: (MEETING.door.from + MEETING.door.to) / 2 };

/** What the signs say, in the language of the page. */
export interface Labels {
  start: string;
  enter: string;
  leave: string;
  lift: string;
  stairs: string;
  desk: string;
  meeting: string;
  locked: string;
  guard: Words;
}

export interface Around {
  time: number;
  eye: Vector3;
  view: Quaternion;
  /** The floor on which the visitor stands. */
  level: number;
  isInside: boolean;
  neighbours: number;
}

/** Without a pad it is only a sign, which can be hidden by what stands before it. */
function createMarker(colour: string, hasPad: boolean, near = 2.2) {
  const paint = (opacity: number): MeshBasicMaterial =>
    new MeshBasicMaterial({
      color: colour,
      transparent: true,
      opacity,
      blending: AdditiveBlending,
      side: DoubleSide,
      depthWrite: false,
    });
  const [rim, wave] = [paint(0.95), paint(0.5)];
  const pulse = new Mesh(new RingGeometry(0.86, 0.95, 48).rotateX(-Math.PI / 2), wave);
  const pad = new Group();
  pad.add(
    new Mesh(new RingGeometry(0.78, 0.9, 48).rotateX(-Math.PI / 2), rim),
    new Mesh(new CircleGeometry(0.78, 48).rotateX(-Math.PI / 2), paint(0.16)),
    // A wall of light, low enough to look over it.
    new Mesh(new CylinderGeometry(0.88, 0.88, 0.7, 48, 1, true).translate(0, 0.35, 0), paint(0.13)),
    pulse,
  );
  pad.visible = hasPad;
  const sign = createSheet(2.4, [WIDE, HIGH]);
  // It can be seen through walls, as it tells the way.
  Object.assign(sign.mesh.material, { depthTest: !hasPad });
  sign.mesh.renderOrder = 5;
  const root = new Group();
  root.add(pad, sign.mesh);

  return {
    root,
    write: (icon: IconName, text: string): void =>
      sign.write(`${icon}/${text}`, (pen) => {
        pen.font = `700 52px ${FONT}`;
        const wide = Math.min(pen.measureText(text).width, 340) + 150;
        const left = (WIDE - wide) / 2;
        pen.fillStyle = 'rgb(18 26 29 / 90%)';
        pen.beginPath();
        pen.roundRect(left, 12, wide, HIGH - 24, 52);
        pen.fill();
        pen.fillStyle = colour;
        pen.beginPath();
        pen.arc(left + 52, HIGH / 2, 40, 0, 7);
        pen.fill();
        pen.strokeStyle = '#0b1214';
        drawIcon(pen, icon, left + 52, HIGH / 2, 48);
        pen.fillStyle = '#ffffff';
        [pen.textAlign, pen.textBaseline] = ['left', 'middle'];
        pen.fillText(text, left + 110, HIGH / 2 + 3, 340);
      }),
    /** `high` is where the sign hangs above the pad. */
    tick: ({ time, eye, view }: Around, high: number): void => {
      const away = Math.hypot(eye.x - root.position.x, eye.z - root.position.z);
      const beat = (time * 0.7) % 1;
      pulse.scale.setScalar(1 + beat * 0.8);
      wave.opacity = (1 - beat) * 0.55;
      sign.mesh.position.y = high + Math.sin(time * 2.2) * 0.07;
      // Close by it would only be in the way.
      sign.mesh.visible = away > near;
      sign.mesh.scale.setScalar(Math.min(Math.max(away * 0.05, 0.36), 2.2));
      sign.mesh.quaternion.copy(view);
    },
  };
}

export function createMarkers({ good, signal, alarm, zones }: Palette) {
  const start = createMarker(zones.write, true, 6);
  const door = createMarker(good, true);
  const lift = createMarker(signal, true);
  const stairs = createMarker(zones.write, true);
  const desk = createMarker(good, true);
  const meeting = createMarker(zones.read, true);
  const locks = LOTS.slice(1).map(([x, z]) => {
    const lock = createMarker(alarm, false);
    lock.root.position.set(x + GATE.x, 0, z + GATE.z + 1.6);
    return lock;
  });
  const root = new Group();
  root.add(
    start.root,
    door.root,
    lift.root,
    stairs.root,
    desk.root,
    meeting.root,
    ...locks.map((one) => one.root),
  );
  start.root.position.set(START.x, LEVEL + 0.07, START.z);

  return {
    root,
    show: (labels: Labels, isInside: boolean, places: Place[]): void => {
      const { start: from, enter, leave, lift: up, locked } = labels;
      stairs.write('stairs', labels.stairs);
      desk.write('help', labels.desk);
      meeting.write('said', labels.meeting);
      start.write('walk', from);
      door.write(isInside ? 'leave' : 'enter', isInside ? leave : enter);
      lift.write('lift', up);
      locks.forEach((lock, i) => lock.write('lock', places[i]?.name ?? locked));
    },
    tick: (around: Around): void => {
      const { level, isInside, neighbours } = around;
      start.root.visible = !isInside;
      door.root.visible = level === 0;
      if (isInside) door.root.position.set(GATE.x, 0.04, 5.6);
      else door.root.position.set(GATE.x, rampHeight(GATE.z + 2.4) + 0.03, GATE.z + 2.4);
      lift.root.visible = isInside;
      lift.root.position.set(LIFT_PAD.x, heightOf(level) + 0.04, LIFT_PAD.z);
      stairs.root.visible = isInside;
      stairs.root.position.set(-9.1, heightOf(level) + 0.04, STAIR_DOOR.z);
      stairs.tick(around, 2.5);
      desk.root.visible = isInside && level === 0;
      desk.root.position.set(DESK.x, 0.04, DESK.z + 2.35);
      desk.tick(around, 2.9);
      meeting.root.visible = desk.root.visible;
      meeting.root.position.set(MEETING_PAD.x, 0.04, MEETING_PAD.z);
      meeting.tick(around, 2.6);
      start.tick(around, 2.3);
      door.tick(around, isInside ? 2.4 : 4.6);
      lift.tick(around, 2.5);
      locks.forEach((lock, i) => {
        lock.root.visible = !isInside && i < neighbours;
        if (lock.root.visible) lock.tick(around, 4.6);
      });
    },
  };
}
