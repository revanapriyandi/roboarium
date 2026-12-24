// What the mouse or finger points at.
import { type Camera, type Mesh, type Ray, Raycaster, Vector2 } from 'three';

import type { Brick } from '../../shared/types.ts';

/** The guard of your own building, or that of somebody else. */
export type GuardOf = 'home' | 'other';
export type Hit = { agentId: string } | { guard: GuardOf } | { brick: Brick } | null;

interface World {
  camera: Camera;
  targets: () => Mesh[];
  hitBrick: (ray: Raycaster) => { brick: Brick; distance: number } | null;
}

interface Heard {
  onHover: (hit: Hit, x: number, y: number) => void;
  onPick: (agentId: string | null) => void;
  onGuard: (guard: GuardOf) => void;
  /** Neither a robot nor a file was clicked. */
  onGround: (ray: Ray) => void;
}

/** Further than this between down and up, somebody turned the room and did not click. */
const STILL = 6;

export function createPointer(canvas: HTMLCanvasElement, world: World, heard: Heard) {
  const ray = new Raycaster();
  const at = new Vector2();
  const down = new Vector2();
  let last: PointerEvent | null = null;

  const look = ({ clientX, clientY }: PointerEvent): Hit => {
    const { left, top, width, height } = canvas.getBoundingClientRect();
    at.set(((clientX - left) / width) * 2 - 1, 1 - ((clientY - top) / height) * 2);
    ray.setFromCamera(at, world.camera);
    const robot = ray.intersectObjects(world.targets(), false)[0];
    const brick = world.hitBrick(ray);
    if (robot && (!brick || robot.distance < brick.distance)) {
      const { id, guard } = robot.object.userData as { id: string; guard?: GuardOf };
      return guard ? { guard } : { agentId: id };
    }
    return brick ? { brick: brick.brick } : null;
  };

  const onMove = (event: PointerEvent): void => {
    if (event.pointerType === 'mouse' && !event.buttons) last = event;
  };
  const onLeave = (): void => {
    last = null;
    heard.onHover(null, 0, 0);
  };
  const onDown = (event: PointerEvent): void => {
    down.set(event.clientX, event.clientY);
    // Keys are for the world again, and no longer for the button that was pressed before.
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  };
  const onUp = (event: PointerEvent): void => {
    // The right button is for looking around.
    if (event.button !== 0) return;
    if (down.distanceTo(new Vector2(event.clientX, event.clientY)) > STILL) return;
    const hit = look(event);
    heard.onPick(hit && 'agentId' in hit ? hit.agentId : null);
    if (hit && 'guard' in hit) heard.onGuard(hit.guard);
    if (!hit) heard.onGround(ray.ray);
  };

  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerleave', onLeave);
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointerup', onUp);

  return {
    /** Once per picture, because a mouse reports more often than anybody can see. */
    tick: (): void => {
      if (!last) return;
      const hit = look(last);
      canvas.style.cursor = hit && !('brick' in hit) ? 'pointer' : '';
      heard.onHover(hit, last.clientX, last.clientY);
      last = null;
    },
    dispose: (): void => {
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerleave', onLeave);
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointerup', onUp);
    },
  };
}
