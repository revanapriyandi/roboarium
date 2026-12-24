// The sign above a robot: what it does, in one picture instead of a sentence.
import type { Mesh, Quaternion } from 'three';
import { Quaternion as Turn } from 'three';

import type { Feeling } from './feel.ts';
import { createSheet, drawIcon } from './glyph.ts';
import type { Palette } from './palette.ts';

const SIZE = 160;
const HIGH = 2.62;

export interface Sign {
  mesh: Mesh;
  show: (feeling: Feeling) => void;
  tick: (time: number, view: Quaternion) => void;
}

function coloursOf(tone: Feeling['tone'], palette: Palette): [plate: string, sign: string] {
  if (tone === 'you') return [palette.signal, '#16211e'];
  if (tone === 'bad') return [palette.alarm, '#ffffff'];
  if (tone === 'good') return [palette.good, '#ffffff'];
  if (tone === 'quiet') return [palette.metal, '#ffffff'];
  return [palette.paper, '#16211e'];
}

export function createSign(palette: Palette): Sign {
  const sheet = createSheet(0.72, [SIZE, SIZE]);
  const { mesh } = sheet;
  const back = new Turn();
  let isUrgent = false;
  mesh.position.y = HIGH;
  mesh.renderOrder = 2;
  return {
    mesh,
    show: ({ icon, tone }) => {
      isUrgent = tone === 'you';
      mesh.scale.setScalar(isUrgent ? 1.35 : 1);
      sheet.write(`${icon}/${tone}`, (pen) => {
        const [plate, sign] = coloursOf(tone, palette);
        pen.fillStyle = plate;
        pen.beginPath();
        pen.roundRect(10, 6, SIZE - 20, SIZE - 32, 40);
        pen.fill();
        pen.beginPath();
        pen.moveTo(SIZE / 2 - 16, SIZE - 28);
        pen.lineTo(SIZE / 2, SIZE - 6);
        pen.lineTo(SIZE / 2 + 16, SIZE - 28);
        pen.fill();
        pen.strokeStyle = sign;
        drawIcon(pen, icon, SIZE / 2, (SIZE - 20) / 2, 82);
      });
    },
    tick: (time, view) => {
      // Turned to the visitor, however the robot itself stands.
      mesh.parent?.getWorldQuaternion(back).invert();
      mesh.quaternion.copy(back).multiply(view);
      mesh.position.y = HIGH + (isUrgent ? Math.abs(Math.sin(time * 3.5)) * 0.16 : 0);
    },
  };
}
