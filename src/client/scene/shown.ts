// What the scene shows, and what a building has to know in every picture.
import type { Vector3 } from 'three';

import type { Place } from '../../shared/city.ts';
import type { Room } from '../../shared/types.ts';
import type { Moment } from './floor.ts';
import type { HousePlan } from './floors.ts';
import type { Meeting } from './meeting.ts';
import type { Labels } from './markers.ts';

export type RoomPart = Pick<Room, 'agents' | 'alerts' | 'bricks' | 'projects'>;

/** Everything that the scene shows. */
export interface Shown {
  room: RoomPart;
  plan: HousePlan;
  /** The number on the access card of the building. */
  pass: string;
  /** The other buildings of the city. */
  neighbours: Place[];
  /** Under which others know this building. Empty where there is no city. */
  self: string;
  /** A new project is being planned in the meeting room. */
  meeting: Meeting | null;
  /** For the signs that show the way. */
  labels: Labels;
  /** The owner has not let this visitor in. */
  isStranger: boolean;
}

export interface Look extends Omit<Moment, 'isOnFoot'> {
  /** The height that the camera looks at. */
  focus: number;
  /** The distance from which a whole floor fills the window. */
  reach: number;
  /** `isOnFoot`: the camera is there as well, so the floor needs walls and a ceiling. */
  walker: {
    at: Vector3;
    level: number;
    isRiding: boolean;
    isLiftOpen: boolean;
    isOnFoot: boolean;
    isPushing: boolean;
  } | null;
  /** The guard is under the mouse. */
  isGuardNoticed: boolean;
}
