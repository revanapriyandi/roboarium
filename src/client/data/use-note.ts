import { useCallback, useEffect, useState } from 'react';

import type { TextKey } from '../i18n/en.ts';

const SHOWN = 5000;

/** One short sentence for the visitor, which goes away by itself. */
export function useNote(): [note: TextKey | null, tell: (text: TextKey) => void] {
  const [note, setNote] = useState<{ text: TextKey; at: number } | null>(null);
  useEffect(() => {
    if (!note) return undefined;
    const timer = setTimeout(() => setNote(null), SHOWN);
    return () => clearTimeout(timer);
  }, [note]);
  const tell = useCallback((text: TextKey) => setNote({ text, at: Date.now() }), []);
  return [note?.text ?? null, tell];
}
