// The sign on the roof: which project this is, and whether somebody there needs you.
import { Group } from 'three';

import { createSheet } from './glyph.ts';
import { matte, tube } from './kit.ts';
import type { Palette } from './palette.ts';

const FONT = "'Schibsted Grotesk Variable'";
const [WIDE, HIGH] = [1024, 176];

export function createNameplate({ sign, wood, signal }: Palette) {
  const sheet = createSheet(9.6, [WIDE, HIGH]);
  sheet.mesh.position.set(0, 5, -7);
  const posts = [-3.6, 3.6].map((x) => tube([0.07, 0.07, 1], matte(wood, 0.8), [x, 4, -7.1]));
  const root = new Group();
  root.add(sheet.mesh, ...posts);
  return {
    root,
    /** On the back wall, or on the roof above the entrance when the house is closed. */
    lift: (share: number, roof: number): void =>
      void root.position.set(0, share * (roof - 3.4), share * 13.6),
    show: (name: string, isNeedingYou: boolean): void => {
      root.visible = name !== '';
      // Drawn again when the typeface has arrived.
      const hasFont = document.fonts.check(`700 100px ${FONT}`);
      sheet.write(`${name}/${isNeedingYou}/${hasFont}`, (pen) => {
        pen.fillStyle = isNeedingYou ? signal : sign;
        pen.beginPath();
        pen.roundRect(4, 4, WIDE - 8, HIGH - 8, 34);
        pen.fill();
        pen.fillStyle = isNeedingYou ? '#16211e' : '#ffffff';
        pen.font = `700 104px ${FONT}, sans-serif`;
        [pen.textAlign, pen.textBaseline] = ['center', 'middle'];
        pen.fillText(name, WIDE / 2, HIGH / 2 + 6, WIDE - 90);
      });
    },
  };
}
