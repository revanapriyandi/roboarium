import type { Object3D } from 'three';

/** `busy` from 0 to 1: how much is being done here. */
export interface Furniture {
  root: Object3D;
  tick?: (time: number, passed: number, busy: number) => void;
}
