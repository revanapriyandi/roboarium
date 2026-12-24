import { startTransition, useEffect, useMemo, useState } from 'react';

import type { City } from '../../shared/city.ts';
import type { Room } from '../../shared/types.ts';
import { hasLink, isRelay, watchRoom } from './watch.ts';

interface Received {
  room: Room | null;
  isLost: boolean;
  /** Shown at the door of a building that this device may not enter yet. */
  code: string | null;
  city: City;
}

/** The room as the server sees it right now. The browser reconnects by itself. */
export function useRoom(): Received {
  const [room, setRoom] = useState<Room | null>(null);
  const [isLost, setIsLost] = useState(false);
  const [code, setCode] = useState<string | null>(null);
  const [city, setCity] = useState<City>({ self: '', others: [] });
  useEffect(() => {
    // News may be a moment late, but the pictures of the world may not. React works between them.
    const onRoom = (next: Room | null): void => startTransition(() => setRoom(next));
    if (isRelay) {
      return hasLink
        ? watchRoom({ onRoom, onLost: setIsLost, onDoor: setCode, onCity: setCity })
        : undefined;
    }
    const stream = new EventSource('/api/stream');
    stream.onopen = () => setIsLost(false);
    stream.onmessage = ({ data }) => onRoom(JSON.parse(data as string) as Room);
    stream.onerror = () => setIsLost(true);
    return () => stream.close();
  }, []);
  const count = room?.neighbours ?? 0;
  const around = useMemo<City>(
    () => ({
      self: '',
      others: Array.from({ length: count }, (_, i) => ({ id: `${i}`, name: null })),
    }),
    [count],
  );
  return { room, isLost, code, city: isRelay ? city : around };
}
