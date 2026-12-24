import { useEffect, useMemo, useState } from 'react';

import type { Me } from '../../shared/account.ts';
import type { Room } from '../../shared/types.ts';
import { goHome, members, readHome } from './members.ts';
import { hasLink, isRelay, watched } from './watch.ts';

/** Who is signed in. Null at home, where nobody has to be, and until the server has answered. */
export function useMe(received: Room) {
  const [me, setMe] = useState<Me | null>(null);
  useEffect(() => {
    if (!isRelay) return;
    members.me().then(setMe, () => undefined);
  }, []);
  const account = me?.account ?? null;
  useEffect(() => {
    const home = readHome();
    if (!hasLink && home && home.room === account?.room) goHome(home);
  }, [account]);
  /** The own building has the name that its owner gave it. */
  const name = account?.room === watched ? account.building : null;
  const room = useMemo(
    () => (name ? { ...received, building: name, isMine: true } : received),
    [received, name],
  );
  return { me, setMe, room };
}
