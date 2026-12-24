// The land around the workshops.
import { Fog, Group, type Scene, type Vector3 } from 'three';

import { createCars } from './cars.ts';
import { cityOf } from './city.ts';
import type { Forecast } from '../../../shared/types.ts';
import type { Level } from '../quality.ts';
import { climateOf } from './climate.ts';
import { groundOf } from './ground.ts';
import { hourFor, lightAt } from './hours.ts';
import { createSky } from './sky.ts';
import { streetsOf } from './streets.ts';
import { createSun } from './sun.ts';
import type { Place } from './traffic.ts';
import { grovesOf, treesOf } from './trees.ts';
import { weatherAt } from './weather.ts';
import { wildlifeOf } from './wildlife.ts';

const MOMENT = 3000; // milliseconds from one look at the clock to the next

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

  let moment = -1;
  let forecast: Forecast | undefined;
  let weather = weatherAt(Date.now());
  const lookAtClock = (): void => {
    const now = Date.now();
    if (Math.floor(now / MOMENT) === moment) return;
    // Never at once, also when the first forecast arrives.
    const next = weatherAt(now, forecast);
    const share = moment < 0 ? 1 : 0.25;
    weather = {
      clouds: weather.clouds + (next.clouds - weather.clouds) * share,
      rain: weather.rain + (next.rain - weather.rain) * share,
    };
    moment = Math.floor(now / MOMENT);
    const light = lightAt(hourFor(isDark, new Date(now)));
    sun.shine(light, weather);
    fog.color.copy(sky.shine(light, weather));
    // Rain takes the view into the distance.
    fog.far = 330 - weather.rain * 110;
  };

  return {
    root,
    /** Trees make room where a building stands. */
    show: (isTaken: (lot: number) => boolean): void => {
      groves.forEach((grove, lot) => {
        grove.visible = !isTaken(lot);
      });
    },
    setForecast: (next: Forecast | undefined): void => {
      forecast = next;
    },
    /** What a slow device can do without. */
    enrich: ({ shadowSize, hasExtras }: Level): void => {
      sun.sharpen(shadowSize);
      wildlife.root.visible = hasExtras;
      trees.far.visible = hasExtras;
    },
    tick: ({ time, passed, eye, subject, walker }: Now): void => {
      lookAtClock();
      // The clouds are where they are for everybody, and stand still for those who want that.
      sky.tick(passed ? Date.now() / 1000 : 0, eye);
      sun.tick(subject);
      cars.tick(passed, walker);
      if (wildlife.root.visible) wildlife.tick(time);
    },
    /** From 0 to 1, for everybody at the same time. */
    rain: (): number => weather.rain,
    carBoxes: cars.boxes,
  };
}
