import { useEffect } from 'react';

/** Seen from another tab, the title tells that somebody waits. */
export function useTitle(waiting: number): void {
  useEffect(() => {
    document.title = waiting ? `(${waiting}) Roboarium` : 'Roboarium';
  }, [waiting]);
}
