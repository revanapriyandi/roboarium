import { useEffect } from 'react';

import { isBehindCurtain } from '../scene/roam.ts';

/** Where keys write or choose something. */
const WRITING = 'input, textarea, dialog, [role=listbox]';

/** What a key does, by its code. Digits come as `Digit` or `Numpad`, with the number. */
export type Shortcuts = Record<string, (digit: number) => void>;

/** Keys that work everywhere on the page, except where somebody writes. */
export function useShortcuts(shortcuts: Shortcuts): void {
  useEffect(() => {
    const onDown = (event: KeyboardEvent): void => {
      const { code, key, target, repeat, ctrlKey, metaKey, altKey } = event;
      if (repeat || ctrlKey || metaKey || altKey || isBehindCurtain()) return;
      if (target instanceof Element && target.closest(WRITING)) return;
      const [, row, digit] = /^(Digit|Numpad)(\d)$/.exec(code) ?? [];
      // The question mark is on another key in every country.
      const name = key === '?' ? '?' : (row ?? code);
      const act = shortcuts[name];
      if (!act) return;
      // What has the focus is pressed with these.
      const isPress = code === 'Space' || code.endsWith('Enter');
      if (isPress && target instanceof Element && target.closest('button, a')) return;
      event.preventDefault();
      act(Number(digit));
    };
    window.addEventListener('keydown', onDown);
    return () => window.removeEventListener('keydown', onDown);
  }, [shortcuts]);
}
