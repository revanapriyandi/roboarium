// Meadow, hills on the horizon, and a lake.
import {
  CanvasTexture,
  CircleGeometry,
  Group,
  IcosahedronGeometry,
  Mesh,
  MeshStandardMaterial,
  RepeatWrapping,
  SRGBColorSpace,
} from 'three';

import { matte } from '../kit.ts';
import type { Climate } from './climate.ts';
import { dice } from './dice.ts';
import { LAKE, LEVEL } from './lots.ts';

const RADIUS = 430;
const TILE = 512;

function meadowOf({ grass, blades }: Climate): CanvasTexture {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [TILE, TILE];
  const pen = canvas.getContext('2d')!;
  const random = dice(19);
  pen.fillStyle = grass;
  pen.fillRect(0, 0, TILE, TILE);
  for (let i = 0; i < 1500; i++) {
    const [x, y, size] = [random() * TILE, random() * TILE, 2 + random() * 7];
    pen.globalAlpha = 0.15 + random() * 0.4;
    pen.fillStyle = blades[i % 2]!;
    pen.fillRect(x, y, 2, size);
  }
  const map = new CanvasTexture(canvas);
  [map.wrapS, map.wrapT] = [RepeatWrapping, RepeatWrapping];
  map.repeat.set(RADIUS / 7, RADIUS / 7);
  [map.colorSpace, map.anisotropy] = [SRGBColorSpace, 8];
  return map;
}

function lie(mesh: Mesh, x: number, y: number, z: number): Mesh {
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(x, y, z);
  mesh.receiveShadow = true;
  return mesh;
}

export function groundOf(climate: Climate): Group {
  const { hill, water, stone } = climate;
  const root = new Group();
  const soil = new MeshStandardMaterial({ map: meadowOf(climate), roughness: 1 });
  const shine = new MeshStandardMaterial({ color: water, roughness: 0.12, metalness: 0.15 });
  root.add(
    lie(new Mesh(new CircleGeometry(RADIUS, 64), soil), 0, LEVEL, 0),
    lie(
      new Mesh(new CircleGeometry(LAKE.radius + 1.6, 48), matte(stone, 1)),
      LAKE.x,
      LEVEL + 0.03,
      LAKE.z,
    ),
    lie(new Mesh(new CircleGeometry(LAKE.radius, 48), shine), LAKE.x, LEVEL + 0.06, LAKE.z),
  );
  const random = dice(8);
  const slope = new MeshStandardMaterial({ color: hill, roughness: 1, flatShading: true });
  const shape = new IcosahedronGeometry(1, 2);
  for (let i = 0; i < 34; i++) {
    const angle = (i / 34) * Math.PI * 2 + random() * 0.12;
    const away = 215 + random() * 90;
    const mound = new Mesh(shape, slope);
    mound.position.set(Math.cos(angle) * away, LEVEL - 4, Math.sin(angle) * away);
    mound.scale.set(38 + random() * 34, 16 + random() * 34, 38 + random() * 34);
    mound.rotation.y = random() * 6;
    root.add(mound);
  }
  return root;
}
