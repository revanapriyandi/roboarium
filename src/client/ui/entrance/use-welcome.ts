import { useCallback, useState } from 'react';

import type { Me } from '../../../shared/account.ts';
import type { Agent } from '../../../shared/types.ts';
import { useProfile } from '../../data/use-profile.ts';
import { useSounds } from '../../data/use-sounds.ts';
import { hasLink, isRelay } from '../../data/watch.ts';
import { useEntrance } from './use-entrance.ts';

interface Given {
  me: Me | null;
  agents: Agent[];
  /** The server said something, if only that somebody has to wait at the door. */
  isReady: boolean;
  /** Somebody is inside of the building. */
  isIn: boolean;
  open: string | null;
  volume: number;
}

/** Who comes in, and how far they are. */
export function useWelcome({ me, agents, isReady, isIn, open, volume }: Given) {
  const [hasCity, setHasCity] = useState(false);
  const account = me?.account?.name;
  const { profile, onProfile, isNew } = useProfile(account?.split(' ')[0] ?? '');
  const entrance = useEntrance({
    hasAnswer: isRelay && !hasLink ? me !== null : isReady,
    hasCity,
    hasAccount: Boolean(account),
    isNew: isNew && isIn,
  });
  useSounds({ agents, open, volume, isOpen: entrance.isOpen });
  const onDrawn = useCallback(() => setHasCity(true), []);
  return { account, agents, profile, onProfile, entrance, isIn, onDrawn };
}
