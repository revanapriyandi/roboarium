// Trees and bushes. Every wood is two meshes, however many trees it has.
import {
  Color,
  ConeGeometry,
  CylinderGeometry,
  Euler,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  Matrix4,
  MeshStandardMaterial,
  Quaternion,
  Vector3,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

import { matte } from '../kit.ts';
import type { Climate } from './climate.ts';
import { dice } from './dice.ts';
import { LEVEL, type Point } from './lots.ts';
import { GROVES, TREES } from './woods.ts';

const pine = () =>
  mergeGeometries([
    new ConeGeometry(1.25, 2, 7).translate(0, 2.1, 0),
    new ConeGeometry(1, 1.8, 7).translate(0, 3.2, 0),
    new ConeGeometry(0.65, 1.5, 7).translate(0, 4.2, 0),
  ]).toNonIndexed();

const leafy = () =>
  mergeGeometries([
    new IcosahedronGeometry(1.35, 1).translate(0, 3, 0),
    new IcosahedronGeometry(0.95, 1).translate(0.8, 2.4, 0.3),
    new IcosahedronGeometry(0.85, 1).translate(-0.75, 2.5, -0.3),
  ]);

function woodOf(spots: Point[], crown: ReturnType<typeof leafy>, climate: Climate): Group {
  const { crowns, trunk } = climate;
  const random = dice(spots.length * 7 + 3);
  crown.computeVertexNormals();
  const leaves = new InstancedMesh(
    crown,
    new MeshStandardMaterial({ roughness: 0.95, flatShading: true }),
    spots.length,
  );
  const stems = new InstancedMesh(
    new CylinderGeometry(0.16, 0.24, 2, 7).translate(0, 1, 0),
    matte(trunk, 1),
    spots.length,
  );
  const [matrix, turn, size, at] = [new Matrix4(), new Quaternion(), new Vector3(), new Vector3()];
  spots.forEach(([x, z], i) => {
    const grown = 0.8 + random() * 0.9;
    turn.setFromEuler(new Euler(0, random() * 6.3, 0));
    size.set(grown, grown * (0.9 + random() * 0.3), grown);
    matrix.compose(at.set(x, LEVEL, z), turn, size);
    leaves.setMatrixAt(i, matrix);
    stems.setMatrixAt(i, matrix);
    leaves.setColorAt(i, new Color(crowns[Math.floor(random() * crowns.length)]!));
  });
  leaves.receiveShadow = true;
  const root = new Group();
  root.add(leaves, stems);
  return root;
}

function plant(spots: Point[], climate: Climate, hasShadow = true): Group {
  const root = new Group();
  const [some, others] = [0, 1].map((rest) => spots.filter((_, i) => i % 2 === rest));
  const woods = [woodOf(some!, pine(), climate), woodOf(others!, leafy(), climate)];
  for (const mesh of woods.flatMap(({ children }) => children)) mesh.castShadow = hasShadow;
  root.add(...woods);
  return root;
}

/** Shadows cost as much as the trees, so only those around the workshops have one. */
export function treesOf(climate: Climate): { root: Group; far: Group } {
  const isNear = ([x, z]: Point): boolean => Math.abs(x) < 65 && Math.abs(z) < 58;
  const far = plant(
    TREES.filter((spot) => !isNear(spot)),
    climate,
    false,
  );
  const root = new Group();
  root.add(plant(TREES.filter(isNear), climate), far);
  return { root, far };
}

export const grovesOf = (climate: Climate): Group[] => GROVES.map((spots) => plant(spots, climate));
