import { type PointerEvent, useRef, useState } from 'react';

import { useLanguage } from '../i18n/language.tsx';
import { IconButton } from './icon-button.tsx';

const REACH = 46; // points of the page from the middle to the rim

interface Props {
  /** From -1 to 1, to the right and ahead. */
  onSteer: (right: number, ahead: number) => void;
  onJump: () => void;
}

/** For a thumb: the left one walks, and the right one jumps. Dragging elsewhere looks around. */
export function TouchPad({ onSteer, onJump }: Props) {
  const { t } = useLanguage();
  const from = useRef<{ x: number; y: number; id: number } | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const move = (x: number, y: number): void => {
    const far = Math.max(Math.hypot(x, y) / REACH, 1);
    setKnob({ x: x / far, y: y / far });
    onSteer(x / far / REACH, -y / far / REACH);
  };
  const end = (): void => {
    from.current = null;
    move(0, 0);
  };
  return (
    <>
      <div
        className="stick"
        role="application"
        aria-label={t('touch.walk')}
        onPointerDown={(event: PointerEvent<HTMLDivElement>) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          const { left, top, width, height } = event.currentTarget.getBoundingClientRect();
          from.current = { x: left + width / 2, y: top + height / 2, id: event.pointerId };
          move(event.clientX - from.current.x, event.clientY - from.current.y);
        }}
        onPointerMove={({ pointerId, clientX, clientY }) => {
          const start = from.current;
          if (start?.id === pointerId) move(clientX - start.x, clientY - start.y);
        }}
        onPointerUp={end}
        onPointerCancel={end}
        onContextMenu={(event) => event.preventDefault()}
      >
        <span style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }} />
      </div>
      <IconButton icon="up" label={t('key.jump')} className="jump" onPointerDown={onJump} />
    </>
  );
}
