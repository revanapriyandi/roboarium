// What the page and the scene tell each other.
import type { Vector3 } from 'three';

import type { Crowd } from '../data/crowd.ts';
import type { Nav } from '../data/nav.ts';
import type { Sound } from '../sound/sound.ts';
import type { Manner } from './manner.ts';
import type { GuardOf, Hit } from './pointer.ts';
import type { StationName } from './stations.ts';

/** Where the visitor was. Day and night are scenes of their own, but the visitor stays. */
export interface Stay {
  eye: Vector3;
  target: Vector3;
  walker: { at: Vector3; turn: number } | null;
}

export interface SceneOptions {
  isDark: boolean;
  /** The visitor asked their system for less motion. */
  isCalm: boolean;
  before: Stay | null;
  /** The others on the street, where there is a city. */
  crowd: Crowd | null;
  /** The gizmo, which turns with the camera and turns it. */
  nav: Nav;
  sound: Sound;
  onHover: (hit: Hit, x: number, y: number) => void;
  onPick: (agentId: string | null) => void;
  onGuard: (guard: GuardOf) => void;
  /** The visitor looks around without help. */
  onRoam: () => void;
  /** The visitor walks and stands next to this robot, or no longer next to any. */
  onNear: (agentId: string | null) => void;
  /** How the visitor talks to the agent that is selected. Null in the air, and without one. */
  onManner: (manner: Manner | null, isOnScreen: boolean) => void;
  /** The floor that is open now. Null while the building is closed. */
  onLevel: (level: number | null) => void;
  /** What the visitor can do where they stand, with one key. */
  onOffer: (offer: Offer) => void;
  /** One of the things in the building was clicked. */
  onUse: (thing: Exclude<Offer, null>) => void;
  /** The visitor wants to go up, and has not come past the guard. */
  onBlocked: () => void;
}

/** Show the card, take the lift, ask at the desk, sit down, or use what stands there. */
export type Offer = 'card' | 'greet' | 'lift' | 'desk' | 'meeting' | 'sit' | StationName | null;
/** Behind the visitor, in their eyes, or high in the air. */
export type ViewName = 'body' | 'eyes' | 'air';
