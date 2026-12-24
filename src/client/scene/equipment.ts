// All furniture together. Where robots work, it moves.
import { Group } from 'three';

import type { Agent, Kind } from '../../shared/types.ts';
import { bake } from './bake.ts';
import { type Bench, benchOf } from './furniture/bench.ts';
import { cafeOf } from './furniture/cafe.ts';
import { counterOf } from './furniture/counter.ts';
import { type Desks, desksOf, type Occupant } from './furniture/desks.ts';
import { engineOf } from './furniture/engine.ts';
import type { Furniture } from './furniture/furniture.ts';
import { loungeOf } from './furniture/lounge.ts';
import { shelvesOf } from './furniture/shelves.ts';
import { thinkingWallOf } from './furniture/thinking-wall.ts';
import { ease, group } from './kit.ts';
import type { Palette } from './palette.ts';

export function createEquipment(palette: Palette) {
  const bench: Bench = benchOf(palette);
  const desks: Desks = desksOf(palette);
  const pieces: { kind?: Kind; piece: Furniture; busy: number }[] = [
    { kind: 'write', piece: desks, busy: 0 },
    { kind: 'read', piece: shelvesOf(palette), busy: 0 },
    { kind: 'test', piece: bench, busy: 0 },
    { kind: 'run', piece: engineOf(palette), busy: 0 },
    { kind: 'think', piece: thinkingWallOf(palette), busy: 0 },
    { kind: 'rest', piece: loungeOf(palette), busy: 0 },
    { piece: counterOf(palette), busy: 0 },
    { piece: cafeOf(palette), busy: 0 },
  ];
  const root = new Group();
  root.add(
    bake(group(...pieces.filter(({ piece }) => !piece.tick).map(({ piece }) => piece.root))),
    ...pieces.filter(({ piece }) => piece.tick).map(({ piece }) => piece.root),
  );

  return {
    root,
    onWall: bench.wall,
    show: (agents: Agent[]): void => {
      const results = agents.flatMap(({ tests }) => tests ?? []);
      const newest = results.sort((a, b) => b.at - a.at)[0];
      bench.show(newest?.passed ?? 0, newest?.failed ?? 0);
    },
    tick: (
      time: number,
      passed: number,
      isUsed: (kind: Kind) => boolean,
      occupants: (Occupant | null)[],
    ): void => {
      desks.show(occupants);
      for (const entry of pieces) {
        const { kind, piece } = entry;
        if (!kind || !piece.tick) continue;
        entry.busy += ((isUsed(kind) ? 1 : 0) - entry.busy) * ease(3, passed);
        piece.tick(time, passed, entry.busy);
      }
    },
  };
}
