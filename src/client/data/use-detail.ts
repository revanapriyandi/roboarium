import { useEffect, useState } from 'react';

import type { AgentDetail } from '../../shared/types.ts';
import { api } from './api.ts';

/** Steps, files and words of one agent. Asked for again whenever it did something. */
export function useDetail(id: string, lastAt: number): AgentDetail | null {
  const [detail, setDetail] = useState<AgentDetail | null>(null);
  useEffect(() => {
    const stop = new AbortController();
    // What is shown stays until there is something newer. A gone agent leaves the room anyway.
    api.detail(id, stop.signal).then(setDetail, () => undefined);
    return () => stop.abort();
  }, [id, lastAt]);
  return detail?.id === id ? detail : null;
}
