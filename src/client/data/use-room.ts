import { useEffect, useState } from 'react';

import type { Room } from '../../shared/types.ts';

/** The room as the server sees it right now. The browser reconnects by itself. */
export function useRoom(): { room: Room | null; isLost: boolean } {
  const [room, setRoom] = useState<Room | null>(null);
  const [isLost, setIsLost] = useState(false);
  useEffect(() => {
    const stream = new EventSource('/api/stream');
    stream.onopen = () => setIsLost(false);
    stream.onmessage = ({ data }) => setRoom(JSON.parse(data as string) as Room);
    stream.onerror = () => setIsLost(true);
    return () => stream.close();
  }, []);
  return { room, isLost };
}
