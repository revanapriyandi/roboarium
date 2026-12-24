// The land around the workshops.
import { Fog, Group, type Scene, type Vector3 } from 'three';

import { createCars } from './cars.ts';
import { cityOf } from './city.ts';
import type { Level } from '../quality.ts';
import { climateOf } from './climate.ts';
import { groundOf } from './ground.ts';
import { hourFor, lightAt } from './hours.ts';
import { createSky } from './sky.ts';
import { streetsOf } from './streets.ts';
import { createSun } from './sun.ts';
import type { Place } from './traffic.ts';
import { grovesOf, treesOf } from './trees.ts';
import { wildlifeOf } from './wildlife.ts';

const MINUTE = 60_000;

export interface Now {
  /** Both stand still for visitors who want less motion. */
  time: number;
  passed: number;
  eye: Vector3;
  /** What the camera looks at. */
  subject: Vector3;
  /** Where the visitor walks. Cars stop for them. */
  walker: Place | null;
}

export function createWorld(scene: Scene, isDark: boolean) {
  const climate = climateOf(isDark);
  const sky = createSky(climate);
  const sun = createSun(climate);
  const cars = createCars(climate);
  const wildlife = wildlifeOf(climate);
  const groves = grovesOf(climate);
  const trees = treesOf(climate);
  const root = new Group();
  root.add(sky.root, sun.root, groundOf(climate), streetsOf(climate), trees.root, ...groves);
  root.add(cityOf(climate), cars.root, wildlife.root);
  const fog = new Fog(climate.horizon, 90, 330);
  scene.fog = fog;

  let minute = -1;
  const lookAtClock = (): void => {
    const now = Date.now();
    if (Math.floor(now / MINUTE) === minute) return;
    minute = Math.floor(now / MINUTE);
    const light = lightAt(hourFor(isDark, new Date(now)));
    sun.shine(light);
    fog.color.copy(sky.shine(light));
  };

  return {
    root,
    /** Trees make room where a project has its workshop. */
    show: (isTaken: (lot: number) => boolean): void => {
      groves.forEach((grove, lot) => {
        grove.visible = !isTaken(lot);
      });
    },
    /** What a slow device can do without. */
    enrich: ({ shadowSize, hasExtras }: Level): void => {
      sun.sharpen(shadowSize);
      wildlife.root.visible = hasExtras;
      trees.far.visible = hasExtras;
    },
    tick: ({ time, passed, eye, subject, walker }: Now): void => {
      lookAtClock();
      sky.tick(time, eye);
      sun.tick(subject);
      cars.tick(passed, walker);
      if (wildlife.root.visible) wildlife.tick(time);
    },
    carBoxes: cars.boxes,
  };
}
