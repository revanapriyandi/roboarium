// Draws the traffic. All cars together are six meshes, however many there are.
import {
  BoxGeometry,
  type BufferGeometry,
  Color,
  CylinderGeometry,
  Group,
  InstancedMesh,
  type Material,
  Matrix4,
  Quaternion,
  Vector3,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

import { lit, matte } from '../kit.ts';
import type { Climate } from './climate.ts';
import { LEVEL } from './lots.ts';
import type { Solids } from './solids.ts';
import { type Car, createTraffic, LONG, type Place, placeOf, ROAD } from './traffic.ts';

/** No yellow: that is only for those who need you. */
const COLOURS = ['#d9604f', '#4c86c6', '#f1efe8', '#5a9c83', '#8d6fb8', '#39424e', '#d98a52'];
const WIDE = 1.7;
const FADE = 9; // metres at both ends of a street
const UP = new Vector3(0, 1, 0);

const box = (wide: number, high: number, long: number, y: number, z: number, x = 0) =>
  new BoxGeometry(wide, high, long).translate(x, y, z);

function shapesOf(isVan: boolean): Record<'body' | 'dark' | 'front' | 'back', BufferGeometry> {
  const long = isVan ? LONG.van : LONG.car;
  const [high, half] = [isVan ? 1.5 : 0.62, long / 2];
  const body = new RoundedBoxGeometry(WIDE, high, long, 2, 0.14).translate(0, 0.32 + high / 2, 0);
  const roof = new RoundedBoxGeometry(1.46, 0.6, 1.9, 2, 0.16).translate(0, 1.12, -0.2);
  const windows = isVan
    ? [box(1.5, 0.55, 0.06, 1.36, half), box(WIDE + 0.03, 0.5, 0.9, 1.36, half - 0.8)]
    : [box(1.28, 0.34, 1.94, 1.13, -0.2), box(1.5, 0.34, 1.4, 1.13, -0.2)];
  const wheels = [-1, 1].flatMap((side) =>
    [-1, 1].map((end) =>
      new CylinderGeometry(0.33, 0.33, 0.24, 14)
        .rotateZ(Math.PI / 2)
        .translate(side * 0.78, 0.33, end * (half - 0.8)),
    ),
  );
  const lamps = (z: number) => [-0.55, 0.55].map((x) => box(0.34, 0.16, 0.06, 0.68, z, x));
  return {
    body: isVan ? body : mergeGeometries([body, roof]),
    dark: mergeGeometries([...windows, ...wheels]),
    front: mergeGeometries(lamps(half)),
    back: mergeGeometries(lamps(-half)),
  };
}

function fleetOf(cars: Car[], isVan: boolean, { isDark }: Climate): InstancedMesh[] {
  const { body, dark, front, back } = shapesOf(isVan);
  const make = (shape: BufferGeometry, paint: Material): InstancedMesh => {
    const mesh = new InstancedMesh(shape, paint, cars.length);
    mesh.frustumCulled = false;
    return mesh;
  };
  const shells = make(body, matte('#ffffff', 0.45));
  cars.forEach((_, i) => {
    shells.setColorAt(i, new Color(COLOURS[(i * 3 + (isVan ? 2 : 0)) % COLOURS.length]!));
  });
  [shells.castShadow, shells.receiveShadow] = [true, true];
  return [
    shells,
    make(dark, matte('#1b232b', 0.35)),
    make(front, lit('#fff1c9', isDark ? 3 : 0.4)),
    make(back, lit('#e0342f', isDark ? 1.8 : 0.3)),
  ];
}

export function createCars(climate: Climate) {
  const traffic = createTraffic();
  const root = new Group();
  const fleets = [true, false].map((isVan) => {
    const cars = traffic.cars.filter((car) => car.isVan === isVan);
    const meshes = fleetOf(cars, isVan, climate);
    root.add(...meshes);
    return { cars, meshes };
  });
  const [matrix, at, turn, size] = [new Matrix4(), new Vector3(), new Quaternion(), new Vector3()];

  const draw = (): void => {
    for (const { cars, meshes } of fleets) {
      cars.forEach((car, i) => {
        const { x, z } = placeOf(car);
        const { isAcross, way } = car.lane;
        turn.setFromAxisAngle(UP, isAcross ? (way * Math.PI) / 2 : way > 0 ? 0 : Math.PI);
        // Streets end in the fog. Cars grow there out of nothing, and do not pop up.
        const share = Math.min(car.at, ROAD - car.at) / FADE;
        size.setScalar(Math.min(Math.max(share, 0.001), 1));
        matrix.compose(at.set(x, LEVEL + 0.07, z), turn, size);
        for (const mesh of meshes) mesh.setMatrixAt(i, matrix);
      });
      for (const { instanceMatrix } of meshes) instanceMatrix.needsUpdate = true;
    }
  };
  draw();

  return {
    root,
    tick: (passed: number, walker: Place | null): void => {
      if (!passed) return;
      traffic.tick(passed, walker);
      draw();
    },
    /** Nobody walks through a car. */
    boxes: (): Solids['boxes'] =>
      traffic.cars.map((car) => {
        const { x, z } = placeOf(car);
        const half = (car.isVan ? LONG.van : LONG.car) / 2;
        return car.lane.isAcross ? [x, z, half, WIDE / 2] : [x, z, WIDE / 2, half];
      }),
  };
}
