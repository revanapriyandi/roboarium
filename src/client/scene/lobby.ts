// The ground floor: a reception, seats, and a board that tells which project is on which floor.
import type { FloorPlan } from './floors.ts';
import { plantOf } from './furniture/plants.ts';
import { bake } from './bake.ts';
import { createSheet, drawIcon } from './glyph.ts';
import { ball, box, group, lit, matte, place, tube } from './kit.ts';
import type { Palette } from './palette.ts';
import { LOBBY_CIRCLES } from './plans.ts';

const FONT = "'Schibsted Grotesk Variable', sans-serif";
const [WIDE, HIGH, LINE] = [1024, 512, 74];
/** As many projects as the board has lines for. */
const LINES = 6;

export function createLobby(palette: Palette) {
  const { wood, white, ink, leaf, metal, sign, rug, isDark } = palette;
  const [oak, top, dark, steel] = [
    matte(wood, 0.7),
    matte(white, 0.4),
    matte(ink, 0.5),
    matte(metal, 0.35),
  ];
  const [cover, green] = [matte(isDark ? '#4c5c63' : '#8fa3a6', 0.95), matte(leaf, 0.8)];
  const slats = Array.from({ length: 21 }, (_, i) =>
    box([0.11, 0.98, 0.06], oak, [1.7 - 2.3 + i * 0.23, 0.52, -2.72], 0.015),
  );
  const sofas = [-2.5, 0.6].flatMap((z) => [
    box([3, 0.42, 1], cover, [-6.6, 0.25, z], 0.12),
    box([3, 0.5, 0.28], cover, [-6.6, 0.62, z - 0.4], 0.12),
  ]);
  const furniture = bake(
    group(
      box([4.8, 1, 0.9], dark, [1.7, 0.51, -3.2], 0.04),
      box([5, 0.07, 1.1], top, [1.7, 1.05, -3.2], 0.03),
      ...slats,
      box([0.7, 0.44, 0.04], dark, [0.6, 1.36, -3.2], 0.02),
      box([0.3, 0.02, 0.2], steel, [0.6, 1.1, -3.2], 0.008),
      ball(0.1, lit('#ffd596', isDark ? 1.8 : 0.5), [3.4, 1.3, -3.2]),
      tube([0.02, 0.09, 0.2], steel, [3.4, 1.17, -3.2], 12),
      ...sofas,
      // A long carpet leads from the door to the desk.
      box([3, 0.03, 8.6], matte(rug, 1), [1.7, 0.015, 2.6], 0.01),
      ...LOBBY_CIRCLES.map(([x, z]) => place(plantOf(top, green, 1.3), [x, 0, z])),
      box([7.1, 3.05, 0.1], dark, [1.7, 2.05, -6.92], 0.04),
    ),
  );
  const board = createSheet(6.8, [WIDE, HIGH - 64]);
  board.mesh.position.set(1.7, 2.05, -6.86);
  const root = group(furniture, board.mesh);

  return {
    root,
    show: (floors: FloorPlan[], pass: string): void => {
      const hasFont = document.fonts.check(`700 40px ${FONT}`);
      const lines = floors.map(({ name, part }, i) => ({
        level: String(i + 1),
        name: part > 1 ? `${name} ${part}` : name,
      }));
      const key = JSON.stringify([lines, pass, hasFont]);
      board.write(key, (pen, wide) => {
        pen.fillStyle = isDark ? '#16211e' : '#20332d';
        pen.fillRect(0, 0, wide, HIGH);
        pen.textBaseline = 'middle';
        // The highest floor stands on top, as in every lift.
        const shown = lines.slice(-LINES).reverse();
        shown.forEach(({ level, name }, i) => {
          const y = 40 + i * LINE;
          pen.fillStyle = sign;
          pen.beginPath();
          pen.roundRect(30, y - 28, 76, 56, 14);
          pen.fill();
          pen.fillStyle = '#ffffff';
          [pen.textAlign, pen.font] = ['center', `700 38px ${FONT}`];
          pen.fillText(level, 68, y + 2);
          [pen.textAlign, pen.font] = ['left', `600 42px ${FONT}`];
          pen.fillText(name, 136, y + 2, wide - 420);
        });
        pen.strokeStyle = '#8fd3bf';
        drawIcon(pen, 'account', wide - 130, 130, 130);
        [pen.fillStyle, pen.textAlign, pen.font] = ['#8fd3bf', 'center', `600 30px ${FONT}`];
        pen.fillText(pass, wide - 130, 230, 230);
      });
    },
  };
}
