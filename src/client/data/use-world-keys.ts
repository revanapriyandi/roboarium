import type { Comfort } from '../scene/comfort.ts';
import { USUAL } from '../scene/comfort.ts';
import type { DialogName } from '../ui/dialogs/dialogs.tsx';
import { useShortcuts } from './use-shortcuts.ts';
import { isRelay } from './watch.ts';

interface Given {
  /** The number of the highest floor, and where the visitor is. */
  highest: number;
  level: number | null;
  isWalking: boolean;
  comfort: Comfort;
  onComfort: (comfort: Comfort) => void;
  goTo: (floor: number) => void;
  changeView: () => void;
  /** Between day and night. */
  toggle: () => void;
  act: () => void;
  jump: () => void;
  onHome: () => void;
  onOpen: (dialog: DialogName) => void;
  onClose: () => void;
  /** To the next agent that waits for an answer. */
  onNext: () => void;
  onProject: () => void;
  onEmotes: () => void;
}

/** What every key does, as it stands in keys-dialog.tsx. */
export function useWorldKeys(given: Given): void {
  const { highest, level, isWalking, comfort, goTo, onOpen } = given;
  const climb = (way: number): void => goTo(Math.min(Math.max((level ?? 0) + way, 0), highest));
  const toFloor = (floor: number): void => void (floor <= highest && goTo(floor));
  useShortcuts({
    Digit: toFloor,
    KeyH: given.onHome,
    KeyV: given.changeView,
    KeyO: () => onOpen('comfort'),
    Escape: given.onClose,
    KeyJ: given.onNext,
    KeyN: () => !isRelay && onOpen('task'),
    KeyB: given.onProject,
    KeyK: () => onOpen('access'),
    KeyT: given.toggle,
    KeyM: () => given.onComfort({ ...comfort, volume: comfort.volume ? 0 : USUAL.volume }),
    '?': () => onOpen('keys'),
    // In the air, the same keys move the camera.
    ...(isWalking && {
      Numpad: toFloor,
      KeyE: given.act,
      Space: given.jump,
      KeyG: given.onEmotes,
      PageUp: () => climb(1),
      PageDown: () => climb(-1),
    }),
  });
}
