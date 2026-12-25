// The camera in the air, as the gizmo on the page and the number pad use it.
import type { AirCamera } from '../data/nav.ts';
import type { Comfort } from './comfort.ts';
import type { createView } from './view.ts';

export const steeringOf = (
  view: ReturnType<typeof createView>,
  comfort: () => Comfort,
  focus: () => void,
): AirCamera => ({ ...view, zoom: (way) => view.zoom(way, comfort()), focus });
