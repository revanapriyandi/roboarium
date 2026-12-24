import { useEffect, useState } from 'react';

import type { Room } from '../../shared/types.ts';
import { hasLink, isRelay, watchRoom } from './watch.ts';

/** The room as the server sees it right now. The browser reconnects by itself. */
export function useRoom(): { room: Room | null; isLost: boolean; code: string | null } {
  const [room, setRoom] = useState<Room | null>(null);
  const [isLost, setIsLost] = useState(false);
  const [code, setCode] = useState<string | null>(null);
  useEffect(() => {
    if (isRelay) {
      return hasLink
        ? watchRoom({ onRoom: setRoom, onLost: setIsLost, onDoor: setCode })
        : undefined;
    }
    const stream = new EventSource('/api/stream');
    stream.onopen = () => setIsLost(false);
    stream.onmessage = ({ data }) => setRoom(JSON.parse(data as string) as Room);
    stream.onerror = () => setIsLost(true);
    return () => stream.close();
  }, []);
  return { room, isLost, code };
}
