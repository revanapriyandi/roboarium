// Small helpers to build furniture with few words.
import {
  type BufferGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  MeshLambertMaterial,
  MeshStandardMaterial,
  type Object3D,
  SphereGeometry,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export type Vec = [x: number, y: number, z: number];

/** Rough things need no reflections, and are drawn in a fraction of the time without them. */
export type Finish = MeshStandardMaterial | MeshLambertMaterial;
const SHINES = 0.5;

export const matte = (color: string, roughness = 0.85): Finish =>
  roughness < SHINES
    ? new MeshStandardMaterial({ color, roughness })
    : new MeshLambertMaterial({ color });

export const lit = (color: string, strength = 1): MeshLambertMaterial =>
  new MeshLambertMaterial({ color, emissive: color, emissiveIntensity: strength });

export function place<T extends Object3D>(one: T, at: Vec, turn = 0): T {
  one.position.set(...at);
  one.rotation.y = turn;
  return one;
}

export function solid(shape: BufferGeometry, paint: Finish, at: Vec): Mesh {
  const mesh = new Mesh(shape, paint);
  mesh.position.set(...at);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/** Small things get simple edges: there are hundreds of them, and nobody sees the difference. */
export const box = (size: Vec, paint: Finish, at: Vec, round = 0.05): Mesh => {
  const thin = Math.min(...size);
  const shape = new RoundedBoxGeometry(...size, thin < 0.3 ? 1 : 3, Math.min(round, thin / 2.1));
  return solid(shape, paint, at);
};

export const tube = ([top, bottom, high]: Vec, paint: Finish, at: Vec, sides = 28): Mesh =>
  solid(new CylinderGeometry(top, bottom, high, sides), paint, at);

export const ball = (radius: number, paint: Finish, at: Vec): Mesh =>
  solid(new SphereGeometry(radius, ...(radius < 0.1 ? [10, 8] : [20, 14])), paint, at);

export function group(...parts: Object3D[]): Group {
  const root = new Group();
  if (parts.length) root.add(...parts);
  return root;
}

/** How much of the way to go in this picture, independent of the speed of the screen. */
export const ease = (rate: number, passed: number): number => 1 - Math.exp(-rate * passed);
