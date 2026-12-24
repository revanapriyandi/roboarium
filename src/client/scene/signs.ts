// What is around the camera: signs that show the way for somebody on foot, and the rain.
import { Group, type Quaternion, type Vector3 } from 'three';

import type { Building } from './building.ts';
import type { Shown } from './shown.ts';
import { createDownpour } from './downpour.ts';
import { createMarkers } from './markers.ts';
import type { Palette } from './palette.ts';

interface Now {
  time: number;
  eye: Vector3;
  view: Quaternion;
  level: number;
  isOnFoot: boolean;
  isRiding: boolean;
  rain: number;
}

export function createSigns(palette: Palette, building: Building) {
  const [markers, downpour] = [createMarkers(palette), createDownpour(palette.isDark)];
  const root = new Group();
  root.add(markers.root, downpour.root);
  return {
    root,
    tick: ({ isOnFoot, isRiding, rain, ...now }: Now, { labels, neighbours }: Shown): void => {
      const isInside = building.hasVisitor();
      markers.root.visible = isOnFoot && !isRiding;
      if (markers.root.visible) {
        markers.show(labels, isInside, neighbours);
        markers.tick({ ...now, isInside, neighbours: neighbours.length });
      }
      downpour.tick(now.time, rain, now.eye, { isOnFoot, hasWing: building.hasWing() });
    },
  };
}
