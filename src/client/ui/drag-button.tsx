import { type KeyboardEvent, type PointerEvent, useRef } from 'react';

import { Icon } from './icon.tsx';
import type { IconName } from './icon-shapes.ts';

/** As far as a press of an arrow key goes, in points of the page. */
const PRESS = 24;
const ARROWS: Record<string, [right: number, down: number]> = {
  ArrowLeft: [-PRESS, 0],
  ArrowRight: [PRESS, 0],
  ArrowUp: [0, -PRESS],
  ArrowDown: [0, PRESS],
};

interface Props {
  icon: IconName;
  label: string;
  onDrag: (right: number, down: number) => void;
}

/** Works while it is held and moved, as those next to the gizmo of Blender, or with the arrow keys. */
export function DragButton({ icon, label, onDrag }: Props) {
  const last = useRef<{ x: number; y: number } | null>(null);
  const onDown = (event: PointerEvent): void => {
    event.currentTarget.setPointerCapture(event.pointerId);
    last.current = { x: event.clientX, y: event.clientY };
  };
  const onMove = ({ clientX: x, clientY: y }: PointerEvent): void => {
    if (!last.current) return;
    onDrag(x - last.current.x, y - last.current.y);
    last.current = { x, y };
  };
  const onKey = (event: KeyboardEvent): void => {
    const way = ARROWS[event.key];
    if (!way) return;
    // The same keys move the camera over the land.
    event.preventDefault();
    event.nativeEvent.stopImmediatePropagation();
    onDrag(...way);
  };
  return (
    <button
      type="button"
      className="drag-button"
      aria-label={label}
      title={label}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onLostPointerCapture={() => (last.current = null)}
      onKeyDown={onKey}
    >
      <Icon name={icon} size={18} />
    </button>
  );
}
