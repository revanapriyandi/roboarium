// The sign on a wall or a roof: which project this is, and whether something is wrong there or
// somebody needs you.
import { Group } from 'three';

import type { Agent, Alert } from '../../shared/types.ts';
import { createSheet, drawIcon } from './glyph.ts';
import { matte, tube } from './kit.ts';
import type { Palette } from './palette.ts';

const FONT = "'Schibsted Grotesk Variable'";
const [WIDE, HIGH] = [1024, 176];

/** What cannot go on without you, although nobody asks. */
const TROUBLE: Alert['type'][] = ['conflict', 'loop', 'limit'];

export type Mood = 'calm' | 'asking' | 'trouble';

export function moodOf(agents: Agent[], alerts: Alert[]): Mood {
  if (alerts.some(({ type }) => TROUBLE.includes(type))) return 'trouble';
  return agents.some(({ state }) => state === 'asking') ? 'asking' : 'calm';
}

export function createNameplate({ sign, wood, signal, alarm }: Palette) {
  const LOOKS: Record<Mood, [ground: string, letters: string]> = {
    calm: [sign, '#ffffff'],
    asking: [signal, '#16211e'],
    trouble: [alarm, '#ffffff'],
  };
  const sheet = createSheet(9.6, [WIDE, HIGH]);
  sheet.mesh.position.set(0, 5, -7);
  const posts = [-3.6, 3.6].map((x) => tube([0.07, 0.07, 1], matte(wood, 0.8), [x, 4, -7.1]));
  const root = new Group();
  root.add(sheet.mesh, ...posts);
  return {
    root,
    show: (name: string, mood: Mood): void => {
      root.visible = name !== '';
      // Drawn again when the typeface has arrived.
      const hasFont = document.fonts.check(`700 100px ${FONT}`);
      sheet.write(`${name}/${mood}/${hasFont}`, (pen) => {
        const [ground, letters] = LOOKS[mood];
        pen.fillStyle = ground;
        pen.beginPath();
        pen.roundRect(4, 4, WIDE - 8, HIGH - 8, 34);
        pen.fill();
        pen.fillStyle = letters;
        pen.font = `700 104px ${FONT}, sans-serif`;
        [pen.textAlign, pen.textBaseline] = ['center', 'middle'];
        if (mood !== 'calm') {
          pen.strokeStyle = letters;
          drawIcon(pen, mood === 'asking' ? 'ask' : 'clash', 92, HIGH / 2, 92);
        }
        pen.fillText(name, WIDE / 2 + (mood === 'calm' ? 0 : 46), HIGH / 2 + 6, WIDE - 240);
      });
    },
  };
}
