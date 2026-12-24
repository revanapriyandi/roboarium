// The check at the door: a ring of light goes over the visitor, and above them hangs their card.
// Before that, the same card with a question mark hangs above the guard.
import {
  AdditiveBlending,
  Color,
  DoubleSide,
  Mesh,
  MeshBasicMaterial,
  type Quaternion,
  TorusGeometry,
  type Vector3,
} from 'three';

import type { IconName } from '../ui/icon-shapes.ts';
import { createSheet, drawIcon } from './glyph.ts';
import { ease, group } from './kit.ts';
import type { Palette } from './palette.ts';
import type { Duty } from './post.ts';

const FONT = "'Schibsted Grotesk Variable', sans-serif";
const [WIDE, HIGH] = [640, 404];

/** What the card says in every state, in the language of the page. */
export interface Words {
  demand: string;
  scan: string;
  welcome: string;
  refuse: string;
  angry: string;
  /** What has to be shown. */
  card: string;
}

export interface Card {
  pass: string;
  words: Words;
}

export function createScan({ zones, good, alarm, signal }: Palette) {
  const paint = new MeshBasicMaterial({
    color: zones.write,
    transparent: true,
    blending: AdditiveBlending,
    side: DoubleSide,
    depthWrite: false,
  });
  const rings = [0, 1, 2].map((i) => {
    const ring = new Mesh(new TorusGeometry(0.62 - i * 0.05, 0.022, 8, 48), paint);
    ring.rotation.x = Math.PI / 2;
    return ring;
  });
  const card = createSheet(1.5, [WIDE, HIGH]);
  card.mesh.renderOrder = 3;
  const root = group(...rings, card.mesh);
  root.visible = false;
  const LOOKS: Record<Duty, [tone: string, sign: IconName, letters: string]> = {
    patrol: [zones.write, 'card', '#ffffff'],
    demand: [signal, 'card', '#16211e'],
    scan: [zones.write, 'account', '#ffffff'],
    welcome: [good, 'check', '#ffffff'],
    refuse: [alarm, 'close', '#ffffff'],
    angry: [alarm, 'alarm', '#ffffff'],
  };
  let [shown, scanning] = [0, 0];
  const colour = new Color();

  const draw = (pass: string, words: Words, duty: Exclude<Duty, 'patrol'>): void =>
    card.write(JSON.stringify([pass, words, duty]), (pen) => {
      const [tone, sign, on] = LOOKS[duty];
      const ground = pen.createLinearGradient(0, 0, WIDE * 0.4, HIGH);
      ground.addColorStop(0, '#1f5e50');
      ground.addColorStop(1, '#0f352d');
      pen.beginPath();
      pen.roundRect(6, 6, WIDE - 12, HIGH - 12, 40);
      pen.save();
      pen.clip();
      pen.fillStyle = ground;
      pen.fillRect(0, 0, WIDE, HIGH);
      // The building with its helmet, as on the card in the hand of its owner.
      pen.fillStyle = '#ffc21a';
      pen.beginPath();
      pen.ellipse(530, 92, 66, 50, 0, Math.PI, 0);
      pen.fill();
      pen.fillStyle = '#2c7363';
      pen.fillRect(456, 92, 148, 200);
      for (let i = 0; i < 12; i++) {
        pen.fillStyle = [1, 3, 4, 8, 9].includes(i) ? '#ffe09a' : 'rgb(0 0 0 / 34%)';
        pen.fillRect(470 + (i % 4) * 32, 112 + Math.floor(i / 4) * 44, 22, 28);
      }
      pen.fillStyle = '#e6bf5c';
      pen.beginPath();
      pen.roundRect(42, 48, 84, 62, 14);
      pen.fill();
      pen.strokeStyle = '#5a430c';
      drawIcon(pen, 'signal', 84, 79, 46);
      // While it asks, the guard says for what. Afterwards the card shows its number.
      const isKnown = pass && (duty === 'scan' || duty === 'welcome');
      pen.fillStyle = '#ffffff';
      [pen.font, pen.textAlign, pen.textBaseline] = [`800 52px ${FONT}`, 'left', 'middle'];
      pen.fillText(isKnown ? pass : words.card, 42, 192, 390);
      // What the guard says about it.
      pen.fillStyle = tone;
      pen.fillRect(0, 268, WIDE, HIGH);
      pen.strokeStyle = on;
      drawIcon(pen, sign, 84, 332, 84);
      pen.fillStyle = on;
      pen.font = `700 60px ${FONT}`;
      pen.fillText(words[duty], 148, 335, WIDE - 190);
      pen.restore();
    });

  return {
    root,
    /** `at` is the visitor, or the guard while it asks for the card, or nobody. */
    tick: (
      time: number,
      passed: number,
      duty: Duty,
      at: Vector3 | null,
      { pass, words }: Card,
      view: Quaternion,
    ): void => {
      const isOn = at !== null && duty !== 'patrol';
      shown += ((isOn ? 1 : 0) - shown) * ease(6, passed);
      scanning += ((isOn && duty === 'scan' ? 1 : 0) - scanning) * ease(7, passed);
      root.visible = shown > 0.02;
      if (!root.visible) return;
      if (at) root.position.copy(at);
      if (duty !== 'patrol') draw(pass, words, duty);
      paint.opacity = scanning * 0.9;
      paint.color.copy(colour.set(zones.write));
      rings.forEach((ring, i) => {
        ring.visible = scanning > 0.02;
        ring.position.y = 0.95 + Math.sin(time * 3.9 - i * 0.35) * 0.85;
      });
      const isAsking = duty === 'demand' || duty === 'angry';
      card.mesh.position.y = (isAsking ? 2.8 : 2.35) + Math.sin(time * 2) * 0.04;
      card.mesh.scale.setScalar(Math.max(shown, 0.001) * (isAsking ? 0.62 : 1));
      card.mesh.quaternion.copy(view);
    },
  };
}
