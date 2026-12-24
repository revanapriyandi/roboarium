// Every file that was changed is a brick. The tower is what has been made so far.
import {
  Color,
  InstancedMesh,
  Matrix4,
  MeshStandardMaterial,
  Quaternion,
  type Raycaster,
  Vector3,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

import type { Brick } from '../../shared/types.ts';
import { group, matte, tube } from './kit.ts';
import type { Palette } from './palette.ts';

const ROOM = 280;
const HIGH = 0.26;
const RINGS = [
  { radius: 1.36, count: 13 },
  { radius: 0.82, count: 7 },
];
const PER_LAYER = RINGS.reduce((sum, { count }) => sum + count, 0);
const FLIGHT = 0.9; // seconds
const UP = new Vector3(0, 1, 0);

interface Standing {
  index: number;
  brick: Brick;
  colour: Color;
  from: Vector3;
  /** Seconds in the air. Above FLIGHT it stands. */
  age: number;
  pulse: number;
}

function homeOf(index: number): { at: Vector3; turn: Quaternion } {
  const layer = Math.floor(index / PER_LAYER);
  let rest = index % PER_LAYER;
  const ring = rest < RINGS[0]!.count ? RINGS[0]! : RINGS[1]!;
  if (ring === RINGS[1]) rest -= RINGS[0]!.count;
  // Every other layer is turned by half a brick, as a mason would do it.
  const angle = ((rest + (layer % 2) / 2) / ring.count) * Math.PI * 2;
  return {
    at: new Vector3(
      Math.cos(angle) * ring.radius,
      0.3 + HIGH * (layer + 0.5),
      Math.sin(angle) * ring.radius,
    ),
    turn: new Quaternion().setFromAxisAngle(UP, Math.PI / 2 - angle),
  };
}

export function createTower({ metal, alarm }: Palette) {
  const bricks = new InstancedMesh(
    new RoundedBoxGeometry(0.6, HIGH - 0.025, 0.36, 1, 0.035),
    new MeshStandardMaterial({ roughness: 0.62 }),
    ROOM,
  );
  [bricks.castShadow, bricks.receiveShadow, bricks.frustumCulled] = [true, true, false];
  const standing = new Map<string, Standing>();
  const red = new Color(alarm);
  const [matrix, colour, size, at] = [new Matrix4(), new Color(), new Vector3(), new Vector3()];
  const nothing = new Matrix4().makeScale(0, 0, 0);
  for (let i = 0; i < ROOM; i++) bricks.setMatrixAt(i, nothing);
  const root = group(tube([1.72, 1.82, 0.28], matte(metal, 0.6), [0, 0.14, 0], 48), bricks);
  let isFirst = true;
  let isMoving = true;

  const add = (brick: Brick, tint: string, from: Vector3, free: number[]): void => {
    const index = free.shift();
    if (index === undefined) return;
    // The tower of a room that was just opened builds itself up, layer after layer.
    const age = isFirst ? -index * 0.012 : 0;
    const start = isFirst ? homeOf(index).at.clone().setY(7) : from;
    const entry = { index, brick, colour: new Color(tint), from: start.clone(), age, pulse: 0 };
    standing.set(brick.path + brick.full, entry);
  };

  return {
    root,
    /** `whereIs` gives the place and colour of an agent, for the way of a new brick. */
    show: (list: Brick[], whereIs: (id: string) => { from: Vector3; tint: string }): void => {
      const wanted = new Set(list.map(({ path, full }) => path + full));
      for (const [key, { index }] of standing) {
        if (wanted.has(key)) continue;
        standing.delete(key);
        bricks.setMatrixAt(index, nothing);
      }
      const taken = new Set([...standing.values()].map(({ index }) => index));
      const free = Array.from({ length: ROOM }, (_, i) => i).filter((i) => !taken.has(i));
      for (const brick of list) {
        const known = standing.get(brick.path + brick.full);
        const { from, tint } = whereIs(brick.agentId);
        if (!known) add(brick, tint, from, free);
        else {
          if (brick.count > known.brick.count) known.pulse = 1;
          known.brick = brick;
          known.colour.set(tint);
        }
      }
      if (list.length) isFirst = false;
      isMoving = true;
    },
    tick: (time: number, passed: number): void => {
      if (!isMoving) return;
      isMoving = false;
      for (const entry of standing.values()) {
        const { index, brick, from } = entry;
        const home = homeOf(index);
        entry.age += passed;
        entry.pulse = Math.max(entry.pulse - passed * 0.8, 0);
        const way = Math.min(Math.max(entry.age / FLIGHT, 0), 1);
        const smooth = way * way * (3 - 2 * way);
        at.lerpVectors(from, home.at, smooth);
        at.y += Math.sin(way * Math.PI) * 1.6;
        const landing = Math.max(1 - Math.max(entry.age - FLIGHT, 0) * 4, 0) * (way === 1 ? 1 : 0);
        const grown = (entry.age < 0 ? 0 : 1) + entry.pulse * 0.22;
        size.set(grown * (1 + landing * 0.12), grown * (1 - landing * 0.3), grown);
        bricks.setMatrixAt(index, matrix.compose(at, home.turn, size));
        colour.copy(entry.colour);
        if (brick.isShared) colour.lerp(red, 0.65 + Math.sin(time * 5) * 0.35);
        colour.lerp(new Color('#ffffff'), entry.pulse * 0.6);
        bricks.setColorAt(index, colour);
        if (way < 1 || landing || entry.pulse || brick.isShared) isMoving = true;
      }
      bricks.count = Math.max(-1, ...[...standing.values()].map(({ index }) => index)) + 1;
      bricks.instanceMatrix.needsUpdate = true;
      if (bricks.instanceColor) bricks.instanceColor.needsUpdate = true;
      bricks.computeBoundingSphere();
    },
    /** Of the pile, in metres. */
    height: (): number => 0.3 + HIGH * Math.ceil(standing.size / PER_LAYER),
    /** The brick under the mouse, and how far away it is. */
    hit: (ray: Raycaster): { brick: Brick; distance: number } | null => {
      const [first] = ray.intersectObject(bricks);
      if (!first) return null;
      const found = [...standing.values()].find(({ index }) => index === first.instanceId);
      return found ? { brick: found.brick, distance: first.distance } : null;
    },
  };
}
