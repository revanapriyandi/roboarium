import { useCallback, useState } from 'react';

import type { Meeting } from '../scene/meeting.ts';

/** A new project that is being planned. `gatheredAt` changes when everybody goes to the table. */
export function useMeeting() {
  const [meeting, setMeeting] = useState<Meeting | null>(null);
  const [gatheredAt, setGatheredAt] = useState(0);
  const gather = useCallback(() => {
    setMeeting({ title: '', team: [] });
    setGatheredAt(Date.now());
  }, []);
  return { meeting, setMeeting, gatheredAt, gather };
}
