// Streets between the workshops, with lamps that shine at night.
import {
  AdditiveBlending,
  BoxGeometry,
  CylinderGeometry,
  Group,
  InstancedMesh,
  type Material,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  SphereGeometry,
} from 'three';
import type { BufferGeometry } from 'three';

import { lit, matte } from '../kit.ts';
import type { Climate } from './climate.ts';
import { PAVED } from './blocks.ts';
import { BLOCK, LAMPS, LEVEL, type Point, STREET, STREETS } from './lots.ts';
import { shineOf } from './shine.ts';

const LONG = 340;
const LAMP = 4.2;
const SIDEWALK = 1.9;

/** The same thing in many places, for the price of one. */
function many(shape: BufferGeometry, paint: Material, spots: Point[], y: number): InstancedMesh {
  const mesh = new InstancedMesh(shape, paint, spots.length);
  const matrix = new Matrix4();
  spots.forEach(([x, z], i) => mesh.setMatrixAt(i, matrix.makeTranslation(x, y, z)));
  mesh.frustumCulled = false;
  mesh.receiveShadow = true;
  return mesh;
}

function flat(wide: number, deep: number, paint: Material, [x, z]: Point, up: number): Mesh {
  const mesh = new Mesh(new PlaneGeometry(wide, deep).rotateX(-Math.PI / 2), paint);
  mesh.position.set(x, LEVEL + up, z);
  mesh.receiveShadow = true;
  return mesh;
}

function dashesOf(): Point[] {
  const steps = Array.from({ length: 56 }, (_, i) => (i - 28) * 6 + 2);
  // Not on a crossing.
  const free = steps.filter((x) => STREETS.along.every((at) => Math.abs(at - x) > 5.5));
  return STREETS.across.flatMap((z) => free.map((x): Point => [x, z]));
}

/** Stripes for those who walk, on all four sides of every crossing. */
function zebrasOf(isAcross: boolean): Point[] {
  const [side, stripes] = [STREET.wide / 2 + 0.85, [-1.8, -0.9, 0, 0.9, 1.8]];
  return STREETS.along.flatMap((x) =>
    STREETS.across.flatMap((z) =>
      [-side, side].flatMap((away) =>
        stripes.map((at): Point => (isAcross ? [x + away, z + at] : [x + at, z + away])),
      ),
    ),
  );
}

/** A pool of light on the ground. Real lamps would cost far more than they show. */
function poolsOf(colour: string, spots: Point[]): InstancedMesh {
  const paint = new MeshBasicMaterial({
    color: colour,
    map: shineOf(0.6),
    blending: AdditiveBlending,
    transparent: true,
    depthWrite: false,
  });
  return many(new PlaneGeometry(13, 13).rotateX(-Math.PI / 2), paint, spots, LEVEL + 0.16);
}

export function streetsOf(climate: Climate): Group {
  const { road, line, lamp, stone, isDark } = climate;
  const root = new Group();
  const [asphalt, white, slabs] = [matte(road, 0.95), matte(line, 0.9), matte(stone, 0.95)];
  const paved = STREET.wide + 2 * SIDEWALK;
  const stripe = 0.02;
  root.add(
    // Sidewalks lie under the streets, a bit wider.
    ...STREETS.across.map((z) => flat(LONG, paved, slabs, [0, z], 0.03)),
    ...STREETS.along.map((x) => flat(paved, LONG, slabs, [x, 0], 0.035)),
    many(
      new PlaneGeometry(BLOCK.wide + 1, BLOCK.deep + 1).rotateX(-Math.PI / 2),
      slabs,
      PAVED,
      LEVEL + 0.02,
    ),
    many(new BoxGeometry(1.2, stripe, 0.45), white, zebrasOf(true), LEVEL + 0.075),
    many(new BoxGeometry(0.45, stripe, 1.2), white, zebrasOf(false), LEVEL + 0.075),
    ...STREETS.across.map((z) => flat(LONG, STREET.wide, asphalt, [0, z], 0.05)),
    ...STREETS.along.map((x) => flat(STREET.wide, LONG, asphalt, [x, 0], 0.06)),
    many(new BoxGeometry(2, 0.02, 0.16), white, dashesOf(), LEVEL + 0.08),
  );
  const post = new CylinderGeometry(0.07, 0.11, LAMP, 8);
  const posts = many(post, matte('#3d4a46', 0.6), LAMPS, LEVEL + LAMP / 2);
  posts.castShadow = true;
  root.add(
    posts,
    many(new SphereGeometry(0.3, 14, 10), lit(lamp, isDark ? 2.4 : 0.2), LAMPS, LEVEL + LAMP + 0.2),
  );
  if (isDark) root.add(poolsOf(lamp, LAMPS));
  return root;
}
