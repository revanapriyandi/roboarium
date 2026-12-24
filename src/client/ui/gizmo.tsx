import { type PointerEvent, useEffect, useRef } from 'react';

import { nav } from '../data/nav.ts';
import { useShortcuts } from '../data/use-shortcuts.ts';
import { useLanguage } from '../i18n/language.tsx';
import { seenFrom, type Side, STEP } from '../scene/sides.ts';
import { DragButton } from './drag-button.tsx';

interface Axis {
  side: Side;
  /** As in Blender, where the third axis points up. Without a name for the way back. */
  name?: string;
  axis: 'x' | 'y' | 'z';
  at: [x: number, y: number, z: number];
  key: string;
}

const AXES: Axis[] = [
  { side: 'right', name: 'X', axis: 'x', at: [1, 0, 0], key: '3' },
  { side: 'left', axis: 'x', at: [-1, 0, 0], key: '3, 9' },
  { side: 'back', name: 'Y', axis: 'y', at: [0, 0, -1], key: '1, 9' },
  { side: 'front', axis: 'y', at: [0, 0, 1], key: '1' },
  { side: 'top', name: 'Z', axis: 'z', at: [0, 1, 0], key: '7' },
];
/** From the middle to an axis, in points of the page. */
const ARM = 34;
/** Less than this is a click, and not a drag. */
const STILL = 4;

const NUMBERS: Record<number, () => void> = {
  1: () => nav.camera?.lookFrom('front'),
  2: () => nav.camera?.step(0, -STEP),
  3: () => nav.camera?.lookFrom('right'),
  4: () => nav.camera?.step(-STEP, 0),
  6: () => nav.camera?.step(STEP, 0),
  7: () => nav.camera?.lookFrom('top'),
  8: () => nav.camera?.step(0, STEP),
  9: () => nav.camera?.step(Math.PI, 0),
};
const KEYS = {
  Numpad: (number: number) => NUMBERS[number]?.(),
  NumpadDecimal: () => nav.camera?.focus(),
  NumpadAdd: () => nav.camera?.zoom(0.3),
  NumpadSubtract: () => nav.camera?.zoom(-0.3),
};

/** Shows which way the camera looks, as in Blender. An axis looks from there, and a drag turns. */
export function Gizmo() {
  const { t } = useLanguage();
  const root = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; isMoving: boolean } | null>(null);
  useShortcuts(KEYS);
  useEffect(() => {
    const balls = [...root.current!.querySelectorAll<HTMLElement>('[data-side]')];
    const lines = [...root.current!.querySelectorAll<SVGLineElement>('line')];
    nav.onTurn = ({ theta, phi }) => {
      AXES.forEach(({ at }, i) => {
        const [right, up, near] = seenFrom(theta, phi, at);
        const [x, y] = [right * ARM, -up * ARM];
        const { style } = balls[i]!;
        style.transform = `translate(${x}px, ${y}px) scale(${1 + near * 0.12})`;
        style.zIndex = String(Math.round(near * 10) + 11);
        style.setProperty('--near', String((near + 1) / 2));
        lines[i]?.setAttribute('x2', String(x));
        lines[i]?.setAttribute('y2', String(y));
      });
    };
    return () => {
      nav.onTurn = null;
    };
  }, []);

  const onDown = ({ clientX: x, clientY: y, button }: PointerEvent): void => {
    if (button === 0) drag.current = { x, y, isMoving: false };
  };
  const onMove = ({ clientX, clientY, currentTarget, pointerId }: PointerEvent): void => {
    const was = drag.current;
    if (!was) return;
    const [right, down] = [clientX - was.x, clientY - was.y];
    if (!was.isMoving && Math.hypot(right, down) < STILL) return;
    // Only now, or the axis below would never hear a click.
    if (!was.isMoving) currentTarget.setPointerCapture(pointerId);
    drag.current = { x: clientX, y: clientY, isMoving: true };
    nav.camera?.orbit(right * 2, down * 2);
  };
  const onUp = (): void => {
    drag.current = null;
  };

  return (
    <div className="navigate" role="group" aria-label={t('air.camera')}>
      <div
        ref={root}
        className="gizmo"
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
      >
        <svg viewBox="-50 -50 100 100" aria-hidden="true">
          {AXES.map(({ side, name, axis }) => (
            <line key={side} data-axis={axis} className={name ? undefined : 'is-back'} />
          ))}
        </svg>
        {AXES.map(({ side, name, axis, key }) => (
          <button
            key={side}
            type="button"
            data-side={side}
            data-axis={axis}
            className={name ? undefined : 'is-back'}
            aria-label={t(`side.${side}`)}
            title={`${t(`side.${side}`)} (Numpad ${key})`}
            onClick={() => nav.camera?.lookFrom(side)}
          >
            {name}
          </button>
        ))}
      </div>
      <DragButton
        icon="search"
        label={t('air.zoom')}
        onDrag={(right, down) => nav.camera?.zoom((right - down) * 0.02)}
      />
      <DragButton
        icon="hand"
        label={t('air.slide')}
        onDrag={(right, down) => nav.camera?.slide(right * 1.5, down * 1.5)}
      />
    </div>
  );
}
