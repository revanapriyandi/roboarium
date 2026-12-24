// The other people on the street, and what goes on between them and the visitor.
import { Group, type Object3D, type Quaternion, Vector3 } from 'three';

import type { Act, Emote, Person, Place } from '../../shared/city.ts';
import type { Crowd } from '../data/crowd.ts';
import { clean } from './clean.ts';
import { MOVES } from './emotes.ts';
import { createSheet, drawIcon, type Sheet } from './glyph.ts';
import { ease } from './kit.ts';
import { nearest } from './places.ts';
import { pull, type Spring, springAt } from './spring.ts';
import { createVisitor } from './visitor.ts';
import type { createWalk } from './walk.ts';
import { LOTS } from './world/lots.ts';
import type { Solids } from './world/solids.ts';

const FONT = "'Schibsted Grotesk Variable', sans-serif";
const [WIDE, HIGH] = [640, 330];
/** What somebody said hangs above them for a while: longer for more words. */
const READING = { least: 3.5, perLetter: 0.06 };
const LINE = { letters: 27, most: 4, high: 44 };
/** Close enough to shake hands, and as far apart as one stands then. */
const REACH = 2;
const BODY = 0.32;
/** Further than this in one step, and somebody is simply there. */
const LEAP = 9;

/** Hangs above a head: a name, words, or the sign of an emote. */
interface Tagged {
  tag: Sheet;
  words: { lines: string[]; left: number } | null;
}

interface Member extends Tagged {
  visitor: ReturnType<typeof createVisitor>;
  x: Spring;
  z: Spring;
  speed: number;
  act: Act | null;
  since: number;
}

/** In lines that fit into the bubble. */
function linesOf(text: string): string[] {
  const lines = [''];
  for (const word of text.split(' ')) {
    const line = lines.at(-1)!;
    if (line && line.length + word.length >= LINE.letters) lines.push(word);
    else lines[lines.length - 1] = line ? `${line} ${word}` : word;
  }
  return lines.length > LINE.most ? [...lines.slice(0, LINE.most - 1), '…'] : lines;
}

export function createPeople(
  isCalm: boolean,
  walk: ReturnType<typeof createWalk>,
  crowd: Crowd | null,
) {
  const root = new Group();
  const members = new Map<string, Member>();
  const spot = new Vector3();
  /** The building on every lot. Your own stands on the first one. */
  let places: string[] = [];
  let turn = 0;
  /** What the visitor does, as others hear it. */
  let act: Act | null = null;
  /** The last handshake that was answered, so that nobody shakes hands for ever. */
  const answered = new Map<string, number>();

  const tagOn = (body: Object3D): Sheet => {
    const tag = createSheet(2.1, [WIDE, HIGH]);
    tag.mesh.position.y = 2.5;
    tag.mesh.renderOrder = 4;
    body.add(tag.mesh);
    return tag;
  };
  /** The visitor sees their own words as well. Closer to the camera they need less room. */
  const own: Tagged = { tag: tagOn(walk.root), words: null };
  own.tag.mesh.scale.setScalar(0.6);
  own.tag.mesh.position.y = 2.32;

  const enter = (person: Person): Member => {
    const visitor = createVisitor(isCalm);
    const tag = tagOn(visitor.root);
    root.add(visitor.root);
    const [x, z] = [springAt(NaN), springAt(NaN)];
    const member = { visitor, tag, x, z, speed: 0, act: person.act, since: Infinity, words: null };
    members.set(person.id, member);
    return member;
  };
  const leave = (id: string, { visitor, tag }: Member): void => {
    root.remove(visitor.root);
    // The body belongs to everybody who looks like this. Only the sign is their own.
    clean(tag.mesh);
    members.delete(id);
  };

  const write = ({ tag, words }: Tagged, name: string | null, emote: Emote | null): void =>
    tag.write(
      `${name}/${emote}/${words?.lines.join(' ')}/${document.fonts.check(`700 40px ${FONT}`)}`,
      (pen) => {
        [pen.font, pen.textAlign, pen.textBaseline] = [`700 40px ${FONT}`, 'center', 'middle'];
        if (name) {
          const wide = Math.min(pen.measureText(name).width + 48, WIDE - 8);
          pen.fillStyle = 'rgb(18 26 29 / 82%)';
          pen.beginPath();
          pen.roundRect((WIDE - wide) / 2, HIGH - 62, wide, 58, 29);
          pen.fill();
          pen.fillStyle = '#ffffff';
          pen.fillText(name, WIDE / 2, HIGH - 31, WIDE - 56);
        }
        if (words) {
          const { lines } = words;
          pen.font = `600 34px ${FONT}`;
          const wide = Math.max(...lines.map((line) => pen.measureText(line).width)) + 52;
          const high = lines.length * LINE.high + 26;
          const top = HIGH - 74 - high;
          pen.fillStyle = '#ffffff';
          pen.beginPath();
          pen.roundRect((WIDE - wide) / 2, top, wide, high, 28);
          pen.fill();
          pen.fillStyle = '#16211e';
          lines.forEach((line, i) =>
            pen.fillText(line, WIDE / 2, top + 13 + (i + 0.5) * LINE.high, WIDE - 40),
          );
          return;
        }
        if (!emote) return;
        pen.fillStyle = '#7fe0c4';
        pen.beginPath();
        pen.arc(WIDE / 2, HIGH - 136, 56, 0, 7);
        pen.fill();
        pen.strokeStyle = '#0b1214';
        drawIcon(pen, MOVES[emote].icon, WIDE / 2, HIGH - 136, 66);
      },
    );

  /** Turns to the camera, and takes the words away when they were there long enough. */
  const hang = (one: Tagged, body: Object3D, view: Quaternion, passed: number): void => {
    if (one.words && (one.words.left -= passed) < 0) one.words = null;
    one.tag.mesh.quaternion.copy(body.quaternion).invert().multiply(view);
  };

  const show = (name: Emote, to: string | null = null): void => {
    turn += 1;
    act = { name, turn, to };
    walk.play(name);
  };

  const face = (id: string): void => {
    const other = members.get(id);
    if (other) walk.faceTo(other.visitor.root.position);
  };

  /** The person within reach, if there is one. */
  const near = (): string | null => {
    let [closest, distance]: [string | null, number] = [null, REACH];
    for (const [id, { visitor }] of members) {
      const away = visitor.root.position.distanceTo(walk.at);
      if (away < distance) [closest, distance] = [id, away];
    }
    return closest;
  };

  const move = (one: Member, person: Person, passed: number): void => {
    const [left, back] = LOTS[places.indexOf(person.near)]!;
    const [x, z] = [left + person.x, back + person.z];
    if (!(Math.hypot(one.x.at - x, one.z.at - z) < LEAP)) {
      [one.x, one.z] = [springAt(x), springAt(z)];
      one.visitor.root.rotation.y = person.facing;
    }
    // News comes a few times in a second. In between everybody goes on softly.
    pull(one.x, x, 9, passed);
    pull(one.z, z, 9, passed);
    const { root: body } = one.visitor;
    body.position.set(one.x.at, body.position.y, one.z.at);
    body.position.y += (person.y - body.position.y) * ease(10, passed);
    body.rotation.y += nearest(person.facing - body.rotation.y) * ease(9, passed);
    one.speed += (person.speed - one.speed) * ease(9, passed);
  };

  const deafen = crowd?.onSaid(({ id, text }) => {
    const one = id === crowd.me() ? own : members.get(id);
    const left = READING.least + text.length * READING.perLetter;
    if (one) one.words = { lines: linesOf(text), left };
  });

  return {
    root,
    dispose: (): void => void deafen?.(),
    show: (self: string, others: Place[]): void => {
      places = [self, ...others.map(({ id }) => id)].slice(0, LOTS.length);
    },
    emote: show,
    near,
    /** Both do it: the other one answers by itself. */
    shake: (): void => {
      const id = near();
      if (!id) return;
      face(id);
      show('shake', id);
    },
    /** Nobody walks through somebody else. */
    circles: (): Solids['circles'] =>
      [...members.values()].map(({ x, z }) => [x.at, z.at, BODY] as [number, number, number]),
    /** `isOutside`: on the street, where everybody can be seen. */
    tick: (passed: number, view: Quaternion, isOutside: boolean): void => {
      write(own, null, walk.emote());
      hang(own, walk.root, view, passed);
      if (!crowd) return;
      const seen = crowd.people().filter((one) => places.includes(one.near));
      for (const [id, one] of members) if (!seen.some((person) => person.id === id)) leave(id, one);
      for (const person of seen) {
        const one = members.get(person.id) ?? enter(person);
        move(one, person, passed);
        if (person.act && person.act.turn !== one.act?.turn) one.since = 0;
        [one.act, one.since] = [person.act, one.since + passed];
        const name = one.act && one.since < MOVES[one.act.name].seconds ? one.act.name : null;
        const { speed, since } = one;
        const emote = name && { name, since };
        const still = { turning: 0, seat: null, flight: null, landed: 0 };
        one.visitor.tick(passed, { ...still, speed, emote });
        write(one, person.name, name);
        hang(one, one.visitor.root, view, passed);
        const isForMe = name === 'shake' && one.act!.to === crowd.me();
        if (!isForMe || answered.get(person.id) === one.act!.turn) continue;
        answered.set(person.id, one.act!.turn);
        if (walk.emote() === 'shake' || !isOutside) continue;
        face(person.id);
        show('shake', person.id);
      }
      const { at } = walk;
      let lot = 0;
      places.forEach((_, i) => {
        const away = (n: number): number => Math.hypot(at.x - LOTS[n]![0], at.z - LOTS[n]![1]);
        if (away(i) < away(lot)) lot = i;
      });
      const place = places[lot];
      if (!isOutside || !place) return crowd.tell(null);
      spot.set(at.x - LOTS[lot]![0], at.y, at.z - LOTS[lot]![1]);
      const { x, y, z } = spot;
      const facing = nearest(walk.root.rotation.y);
      crowd.tell({ near: place, x, y, z, facing, speed: walk.speed(), act });
    },
  };
}
