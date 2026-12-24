// Looking around: hold the right button of the mouse, or drag with a finger. The left button is
// for what somebody does.
export interface Turn {
  x: number;
  y: number;
}

interface Heard {
  /** More than zero for closer, in small steps on a touchpad. Nobody else hears the wheel. */
  onWheel: (way: number, x: number, y: number) => void;
  /** In the air a finger turns the camera around the world, and not the head. */
  isOnFoot: () => boolean;
}

export function createLook(canvas: HTMLCanvasElement, { onWheel, isOnFoot }: Heard) {
  const turn: Turn = { x: 0, y: 0 };
  const last = { x: 0, y: 0 };
  let holder: number | null = null;

  const onDown = (event: PointerEvent): void => {
    const isMine = event.pointerType === 'mouse' ? event.button === 2 : isOnFoot();
    if (holder !== null || !isMine) return;
    holder = event.pointerId;
    [last.x, last.y] = [event.clientX, event.clientY];
    if (event.pointerType !== 'mouse') return;
    // Goes on also when the mouse leaves the window.
    canvas.setPointerCapture(holder);
    canvas.style.cursor = 'grabbing';
  };
  const onMove = ({ pointerId, clientX, clientY }: PointerEvent): void => {
    if (pointerId !== holder) return;
    turn.x += clientX - last.x;
    turn.y += clientY - last.y;
    [last.x, last.y] = [clientX, clientY];
  };
  const onUp = ({ pointerId }: PointerEvent): void => {
    if (pointerId !== holder) return;
    holder = null;
    canvas.style.cursor = '';
  };
  const onTurn = (event: WheelEvent): void => {
    event.preventDefault();
    event.stopImmediatePropagation();
    // Some mice count in lines, and not in points.
    const way = event.deltaY * (event.deltaMode ? 33 : 1);
    onWheel(Math.max(Math.min(-way * 0.0022, 0.3), -0.3), event.clientX, event.clientY);
  };
  const list: [string, (event: never) => void][] = [
    ['pointerdown', onDown],
    ['pointermove', onMove],
    ['pointerup', onUp],
    ['pointercancel', onUp],
    ['contextmenu', (event: MouseEvent) => event.preventDefault()],
    ['wheel', onTurn],
  ];
  const how = (name: string) => (name === 'wheel' ? { capture: true, passive: false } : {});
  for (const [name, act] of list) canvas.addEventListener(name, act as EventListener, how(name));

  return {
    /** How far it went since the last time, in points of the page. */
    take: (): Turn => {
      const taken = { ...turn };
      [turn.x, turn.y] = [0, 0];
      return taken;
    },
    dispose: (): void => {
      for (const [name, act] of list) {
        canvas.removeEventListener(name, act as EventListener, how(name));
      }
    },
  };
}
