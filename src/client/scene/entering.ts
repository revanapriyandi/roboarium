// From the air onto the ground and back: where the visitor stands then, and how the camera gets there.
import type { Stay, ViewName } from './options.ts';
import type { createView } from './view.ts';
import type { createWalk } from './walk.ts';

/** At the building, from the street. */
const NORTH = 0;

export function createEntering(
  walk: ReturnType<typeof createWalk>,
  view: ReturnType<typeof createView>,
  before: Stay | null,
  visit: (level: number) => void,
) {
  let stayed = before?.walker ?? null;
  /** Nobody has seen the city yet, and gets to see it from above. */
  let isFirst = before === null;

  /** On foot it begins on the street in front of the building, and in the air at a floor. */
  return (name: ViewName): void => {
    view.enterEyes(name === 'eyes');
    const isOn = name !== 'air';
    if (isOn === walk.isOn()) return;
    const last = walk.level();
    walk.switchTo(isOn);
    const place = stayed;
    stayed = null;
    if (!isOn) return visit(last || 1);
    if (place) walk.put(place.at, place.turn);
    else walk.startOutside();
    if (isFirst) {
      view.sweepTo(walk.at, NORTH);
      walk.play('wave');
    } else view.joinVisitor(walk.at, place ? undefined : NORTH);
    isFirst = false;
  };
}
