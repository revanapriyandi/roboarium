import { useEffect, useRef } from 'react';

import type { Agent } from '../../shared/types.ts';
import { sound } from '../sound/sound.ts';

interface Given {
  agents: Agent[];
  /** What is open: an agent or a dialog. */
  open: string | null;
  volume: number;
  /** The curtain is up. */
  isOpen: boolean;
}

const PRESSED = 'button, summary, a.menu-item, [role=option]';

/** What the page itself says: a call when an agent needs somebody, and small answers to a hand. */
export function useSounds({ agents, open, volume, isOpen }: Given): void {
  useEffect(() => sound.setVolume(volume), [volume]);
  useEffect(() => {
    if (isOpen) sound.play('enter');
  }, [isOpen]);
  useEffect(() => {
    const onClick = ({ target }: MouseEvent): void => {
      if (target instanceof Element && target.closest(PRESSED)) sound.play('tap');
    };
    document.addEventListener('click', onClick, { capture: true });
    return () => document.removeEventListener('click', onClick, { capture: true });
  }, []);
  const was = useRef(open);
  useEffect(() => {
    if (was.current !== open) sound.play(open ? 'open' : 'close');
    was.current = open;
  }, [open]);

  /** How everybody was before. Who is new says nothing, or all would call at the start. */
  const states = useRef(new Map<string, Agent['state']>());
  useEffect(() => {
    const changed = agents.filter(({ id, state }) => {
      const before = states.current.get(id);
      return before !== undefined && before !== state;
    });
    states.current = new Map(agents.map(({ id, state }) => [id, state]));
    if (changed.some(({ state }) => state === 'asking')) sound.play('ask');
    else if (changed.some(({ state }) => state === 'done')) sound.play('done');
  }, [agents]);
}
