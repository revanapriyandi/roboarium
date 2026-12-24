// Small helpers to build furniture with few words.
import {
  type BufferGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  type Object3D,
  SphereGeometry,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export type Vec = [x: number, y: number, z: number];

export const matte = (color: string, roughness = 0.85): MeshStandardMaterial =>
  new MeshStandardMaterial({ color, roughness });

export const lit = (color: string, strength = 1): MeshStandardMaterial =>
  new MeshStandardMaterial({ color, emissive: color, emissiveIntensity: strength, roughness: 0.4 });

export function place<T extends Object3D>(one: T, at: Vec, turn = 0): T {
  one.position.set(...at);
  one.rotation.y = turn;
  return one;
}

export function solid(shape: BufferGeometry, paint: MeshStandardMaterial, at: Vec): Mesh {
  const mesh = new Mesh(shape, paint);
  mesh.position.set(...at);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/** Small things get simple edges: there are hundreds of them, and nobody sees the difference. */
export const box = (size: Vec, paint: MeshStandardMaterial, at: Vec, round = 0.05): Mesh => {
  const thin = Math.min(...size);
  const shape = new RoundedBoxGeometry(...size, thin < 0.3 ? 1 : 3, Math.min(round, thin / 2.1));
  return solid(shape, paint, at);
};

export const tube = (
  [top, bottom, high]: Vec,
  paint: MeshStandardMaterial,
  at: Vec,
  sides = 28,
): Mesh => solid(new CylinderGeometry(top, bottom, high, sides), paint, at);

export const ball = (radius: number, paint: MeshStandardMaterial, at: Vec): Mesh =>
  solid(new SphereGeometry(radius, ...(radius < 0.1 ? [10, 8] : [20, 14])), paint, at);

export function group(...parts: Object3D[]): Group {
  const root = new Group();
  root.add(...parts);
  return root;
}

/** How much of the way to go in this picture, independent of the speed of the screen. */
export const ease = (rate: number, passed: number): number => 1 - Math.exp(-rate * passed);
