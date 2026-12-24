import { useCallback, useState } from 'react';

import type { Emote } from '../../shared/city.ts';

/** What the page tells the body of the visitor to do. Every time is a new one. */
export interface Moves {
  /** From a thumb: to the right, and ahead. */
  steer: { right: number; ahead: number };
  actedAt: number;
  jumpedAt: number;
  emote: { name: Emote; at: number } | null;
}

export function useMoves() {
  const [moves, setMoves] = useState<Moves>({
    steer: { right: 0, ahead: 0 },
    actedAt: 0,
    jumpedAt: 0,
    emote: null,
  });
  const change = useCallback(
    (part: Partial<Moves>) => setMoves((was) => ({ ...was, ...part })),
    [],
  );
  return {
    moves,
    steer: useCallback(
      (right: number, ahead: number) => change({ steer: { right, ahead } }),
      [change],
    ),
    take: useCallback(() => change({ actedAt: Date.now() }), [change]),
    jump: useCallback(() => change({ jumpedAt: Date.now() }), [change]),
    show: useCallback((name: Emote) => change({ emote: { name, at: Date.now() } }), [change]),
  };
}
