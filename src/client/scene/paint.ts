import { type BufferGeometry, Mesh, MeshStandardMaterial } from 'three';

import type { Look } from './looks.ts';

export interface Paint {
  skin: MeshStandardMaterial;
  dark: MeshStandardMaterial;
  trim: MeshStandardMaterial;
  yellow: MeshStandardMaterial;
  /** Shines, and shows how the robot feels. */
  glow: MeshStandardMaterial;
}

export const paintOf = ({ shell, accent }: Look): Paint => ({
  skin: new MeshStandardMaterial({ color: shell, roughness: 0.34 }),
  dark: new MeshStandardMaterial({ color: '#0b111c', roughness: 0.15 }),
  trim: new MeshStandardMaterial({ color: accent, roughness: 0.45 }),
  yellow: new MeshStandardMaterial({ color: '#ffc21a', roughness: 0.4 }),
  glow: new MeshStandardMaterial({ color: accent, emissive: accent }),
});

export function part(
  geometry: BufferGeometry,
  paint: MeshStandardMaterial,
  at: [x: number, y: number, z: number],
): Mesh {
  const mesh = new Mesh(geometry, paint);
  mesh.position.set(...at);
  mesh.castShadow = true;
  return mesh;
}
