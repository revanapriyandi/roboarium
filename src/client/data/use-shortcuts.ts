import { useEffect } from 'react';

/** Where keys write or choose something. */
const WRITING = 'input, textarea, dialog, [role=listbox]';

/** What a key does, by its code. Digits come as `Digit`, with the number. */
export type Shortcuts = Record<string, (digit: number) => void>;

/** Keys that work everywhere on the page, except where somebody writes. */
export function useShortcuts(shortcuts: Shortcuts): void {
  useEffect(() => {
    const onDown = (event: KeyboardEvent): void => {
      const { code, key, target, repeat, ctrlKey, metaKey, altKey } = event;
      if (repeat || ctrlKey || metaKey || altKey) return;
      if (target instanceof Element && target.closest(WRITING)) return;
      const digit = /^(?:Digit|Numpad)(\d)$/.exec(code)?.[1];
      // The question mark is on another key in every country.
      const name = key === '?' ? '?' : digit ? 'Digit' : code;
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
