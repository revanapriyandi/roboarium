// Draws the icons of the interface into the room, so that both speak the same signs.
import {
  CanvasTexture,
  DoubleSide,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  SRGBColorSpace,
} from 'three';

import { ICONS, type IconName } from '../ui/icon-shapes.ts';

type Pen = CanvasRenderingContext2D;

export function drawIcon(pen: Pen, name: IconName, x: number, y: number, size: number): void {
  pen.save();
  pen.translate(x - size / 2, y - size / 2);
  pen.scale(size / 24, size / 24);
  [pen.lineWidth, pen.lineCap, pen.lineJoin] = [2.2, 'round', 'round'];
  for (const [tag, about] of ICONS[name]) {
    const number = (key: string): number => Number(about[key] ?? 0);
    const path = new Path2D(tag === 'path' ? String(about.d) : undefined);
    if (tag === 'circle') path.arc(number('cx'), number('cy'), number('r'), 0, 7);
    if (tag === 'rect') {
      path.roundRect(number('x'), number('y'), number('width'), number('height'), number('rx'));
    }
    if (tag === 'polyline') {
      const points = String(about.points).split(' ').map(Number);
      for (let i = 0; i < points.length; i += 2) path.lineTo(points[i]!, points[i + 1]!);
    }
    if (tag === 'line') {
      path.moveTo(number('x1'), number('y1'));
      path.lineTo(number('x2'), number('y2'));
    }
    pen.stroke(path);
  }
  pen.restore();
}

export interface Sheet {
  mesh: Mesh<PlaneGeometry, MeshBasicMaterial>;
  /** Draws only when `key` is another one than before. */
  write: (key: string, draw: (pen: Pen, wide: number, high: number) => void) => void;
}

/** A picture in the room. `width` in the room, `size` in pixels. */
export function createSheet(width: number, [wide, high]: [number, number]): Sheet {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [wide, high];
  const pen = canvas.getContext('2d');
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 8;
  const paint = { map, transparent: true, toneMapped: false, depthWrite: false, side: DoubleSide };
  const mesh = new Mesh(
    new PlaneGeometry(width, (width * high) / wide),
    new MeshBasicMaterial(paint),
  );
  let last = '';
  return {
    mesh,
    write: (key, draw) => {
      if (key === last || !pen) return;
      last = key;
      pen.clearRect(0, 0, wide, high);
      draw(pen, wide, high);
      map.needsUpdate = true;
    },
  };
}
