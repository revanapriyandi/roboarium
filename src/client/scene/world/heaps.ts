// Clouds that pile up: small white ones on a fair day (cumulus), long grey rolls (stratocumulus),
// high towers (congestus), and the giant of a thunderstorm with its anvil (cumulonimbus). They stand
// around the city and never above it, or they would hide it from a camera high in the air.
import {
  type Color,
  DataTexture,
  Group,
  InstancedMesh,
  LinearFilter,
  LinearMipmapLinearFilter,
  Matrix4,
  MeshBasicMaterial,
  Object3D,
  PlaneGeometry,
  SRGBColorSpace,
} from 'three';

import { dice } from './dice.ts';
import { at, noise } from './noise.ts';

export type Heap = 'cumulus' | 'rolls' | 'towers' | 'storm';

/** Part of a cloud. Across and up go from 0 to 1, and the size is a share of the height. */
interface Ball {
  x: number;
  y: number;
  wide: number;
  high: number;
}

interface Plan {
  /** Of the picture, in points. */
  size: [wide: number, high: number];
  /** Different pictures, so that nobody sees the same cloud twice next to itself. */
  kinds: number;
  /** The clouds begin here, with a flat base. */
  base: number;
  balls: (random: () => number) => Ball[];
  count: number;
  /** In metres. */
  wide: [least: number, most: number];
  away: [least: number, most: number];
  foot: [least: number, most: number];
}

const many = (count: number, make: (share: number) => Ball): Ball[] =>
  Array.from({ length: count }, (_, i) => make(count > 1 ? i / (count - 1) : 0.5));
const hill = (share: number): number => Math.sin(Math.PI * Math.min(Math.max(share, 0), 1));

const PLANS: Record<Heap, Plan> = {
  cumulus: {
    size: [256, 128],
    kinds: 3,
    base: 0.2,
    balls: (random) =>
      many(15, (share) => {
        const size = 0.1 + hill(share) * (0.14 + random() * 0.16);
        const x = 0.14 + share * 0.72 + (random() - 0.5) * 0.06;
        return { x, y: 0.24 + hill(share) * random() * 0.34, wide: size * 1.15, high: size };
      }),
    count: 15,
    wide: [70, 150],
    away: [300, 430],
    foot: [55, 125],
  },
  rolls: {
    size: [384, 96],
    kinds: 2,
    base: 0.24,
    balls: (random) =>
      many(26, (share) => {
        const size = 0.13 + random() * 0.16;
        const x = 0.05 + share * 0.9;
        return { x, y: 0.32 + random() * 0.2 * hill(share * 1.1), wide: size * 2, high: size };
      }),
    count: 14,
    wide: [240, 400],
    away: [330, 450],
    foot: [38, 110],
  },
  towers: {
    size: [144, 192],
    kinds: 2,
    base: 0.1,
    balls: (random) =>
      many(26, (share) => {
        const size = 0.17 - share * 0.055 + random() * 0.04;
        const x = 0.5 + (random() - 0.5) * (0.62 - share * 0.4);
        return { x, y: 0.15 + share * 0.66, wide: size, high: size };
      }),
    count: 7,
    wide: [110, 170],
    away: [330, 430],
    foot: [20, 45],
  },
  storm: {
    size: [288, 192],
    kinds: 1,
    base: 0.1,
    balls: (random) => [
      ...many(34, (share) => {
        const size = 0.17 - share * 0.05 + random() * 0.05;
        const x = 0.48 + (random() - 0.5) * (0.42 - share * 0.22);
        return { x, y: 0.16 + share * 0.56, wide: size, high: size };
      }),
      // The anvil: up there the air spreads out, as it can rise no further.
      ...many(18, (share) => ({
        x: 0.09 + share * 0.84,
        y: 0.8 + random() * 0.05 - Math.abs(share - 0.45) * 0.06,
        wide: 0.22,
        high: 0.065 + random() * 0.03,
      })),
    ],
    count: 3,
    wide: [400, 470],
    away: [440, 480],
    foot: [0, 10],
  },
};

/** Higher for balls that keep more of their own shape. */
const MELT = 4.5;

const between = (value: number, from: number, to: number): number => {
  const share = Math.min(Math.max((value - from) / (to - from), 0), 1);
  return share * share * (3 - 2 * share);
};

/** Stands for a picture that is not drawn yet. */
const EMPTY = new DataTexture(new Uint8Array(4), 1, 1);
EMPTY.needsUpdate = true;
const drawn = new Map<number, DataTexture>();

/** Bright where it looks up, and blue and darker below, as light falls on a cloud. */
function pictureOf({ size: [wide, high], base, balls }: Plan, seed: number): DataTexture {
  // Day and night are worlds of their own, with the same clouds.
  const known = drawn.get(seed);
  if (known) return known;
  const parts = balls(dice(seed));
  const { large: wideNoise, small: fineNoise } = noise();
  const ratio = wide / high;
  const data = new Uint8Array(wide * high * 4);
  for (let i = 0; i < wide * high; i++) {
    const [u, v] = [(i % wide) / wide, Math.floor(i / wide) / high];
    // The small shapes on the edge are as large in a long cloud as in a short one.
    const [east, north] = [u * ratio * 330 + seed * 37, v * 330 + seed * 53];
    const [large, small] = [at(wideNoise, east, north), at(fineNoise, east * 1.3, north * 1.3)];
    const [x, y] = [u + (large - 0.5) * 0.09, v + (small - 0.5) * 0.09];
    // One ball flows into the next. With hard seams between them it would look like a pile of stones.
    let [weight, across, up] = [1e-9, 0, 0];
    for (const ball of parts) {
      const a = ((x - ball.x) * ratio) / ball.wide;
      const b = (y - ball.y) / ball.high;
      const inside = 1 - a * a - b * b;
      if (inside < -1.2) continue;
      const share = Math.exp(inside * MELT);
      weight += share;
      across += a * share;
      up += b * share;
    }
    const depth = Math.min(Math.log(weight) / MELT, 1);
    [across, up] = [across / weight, up / weight];
    const edge = between(depth + (large - 0.5) * 0.7 + (small - 0.5) * 0.5, -0.06, 0.42);
    const foot = between(v + (large - 0.5) * 0.09, base - 0.07, base + 0.07);
    const side = between(u, 0, 0.05) * between(1 - u, 0, 0.05) * between(1 - v, 0, 0.04);
    const facing = up * 0.34 - across * 0.12 + Math.sqrt(Math.max(depth, 0)) * 0.16;
    const height = between(v, base - 0.05, base + 0.5);
    const light = 0.5 + facing + height * 0.24 + (small - 0.5) * 0.3 + (large - 0.5) * 0.2;
    const bright = Math.min(Math.max(light, 0), 1);
    data[i * 4] = 148 + bright * 107;
    data[i * 4 + 1] = 162 + bright * 93;
    data[i * 4 + 2] = 184 + bright * 71;
    data[i * 4 + 3] = edge * foot * side * 255;
  }
  const picture = new DataTexture(data, wide, high);
  picture.colorSpace = SRGBColorSpace;
  [picture.minFilter, picture.magFilter] = [LinearMipmapLinearFilter, LinearFilter];
  picture.generateMipmaps = true;
  picture.needsUpdate = true;
  drawn.set(seed, picture);
  return picture;
}

/** One kind of them. `show` hears how much of it there is, from 0 to 1. */
function createHeap(plan: Plan, seed: number) {
  const random = dice(seed);
  const pick = ([least, most]: [number, number]): number => least + random() * (most - least);
  const [wide, high] = plan.size;
  const root = new Group();
  const stand = new Object3D();
  const spots = Array.from({ length: plan.count }, (_, i) => {
    // The golden angle: the first few already stand all around, however many there are.
    const [angle, away, width] = [i * 2.4 + seed, pick(plan.away), pick(plan.wide)];
    const height = (width * high) / wide;
    stand.position.set(
      Math.cos(angle) * away,
      pick(plan.foot) + height / 2,
      Math.sin(angle) * away,
    );
    // They look at the city. Nobody ever comes close enough to see that they are flat.
    stand.rotation.set(0, Math.atan2(-stand.position.x, -stand.position.z), 0);
    stand.scale.set(random() < 0.5 ? width : -width, height, 1);
    stand.updateMatrix();
    return { place: stand.matrix.clone(), away, kind: i % plan.kinds, i };
  });
  let isDrawn = false;
  const meshes = Array.from({ length: plan.kinds }, (_, kind) => {
    // Those behind are drawn first.
    const own = spots.filter((spot) => spot.kind === kind).sort((a, b) => b.away - a.away);
    const paint = { transparent: true, depthWrite: false, fog: false, toneMapped: false, side: 2 };
    const mesh = new InstancedMesh(
      new PlaneGeometry(1, 1),
      new MeshBasicMaterial({ ...paint, map: EMPTY } as object),
      own.length,
    );
    mesh.frustumCulled = false;
    root.add(mesh);
    return { mesh, own, kind };
  });
  const [grown, size] = [new Matrix4(), new Matrix4()];
  let shown = -1;
  return {
    root,
    meshes: meshes.map(({ mesh }) => mesh),
    show: (amount: number, colour: Color, opacity: number): void => {
      root.visible = amount > 0.01;
      if (!root.visible) return;
      // Not before it is needed. Most days have no thunderstorm.
      if (!isDrawn) {
        for (const { mesh, kind } of meshes) mesh.material.map = pictureOf(plan, seed * 13 + kind);
      }
      isDrawn = true;
      for (const { mesh } of meshes) {
        mesh.material.color.copy(colour);
        mesh.material.opacity = opacity;
      }
      if (Math.abs(amount - shown) < 0.002) return;
      shown = amount;
      for (const { mesh, own } of meshes) {
        own.forEach(({ place, i }, k) => {
          // Each one grows and shrinks. Nothing pops up in the sky.
          const share = Math.min(Math.max(amount * plan.count - i, 0), 1);
          mesh.setMatrixAt(k, grown.multiplyMatrices(place, size.makeScale(share, share, 1)));
        });
        mesh.instanceMatrix.needsUpdate = true;
      }
    },
  };
}

export type Heaps = Record<Heap, ReturnType<typeof createHeap>>;

export function createHeaps(): Heaps {
  const names = Object.keys(PLANS) as Heap[];
  return Object.fromEntries(
    names.map((name, i) => [name, createHeap(PLANS[name], 3 + i * 5)]),
  ) as Heaps;
}
