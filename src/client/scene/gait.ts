// Moves the bones of the visitor: from standing to walking and running, sitting and jumping.
import { type AnimationClip, AnimationMixer, type Object3D, Vector3 } from 'three';

import type { Emote } from '../../shared/city.ts';
import { MOVES, shareOf } from './emotes.ts';
import { createGadgets } from './gadgets.ts';
import { ease } from './kit.ts';
import { livingOf } from './life.ts';
import { createLimbs, JUMP, LAND, SIT } from './limbs.ts';
import type { Manner } from './manner.ts';

/** How fast the feet go over the ground in the clips, with the longer steps of life.ts, in metres
 * per second. */
const PACE = { Walk: 1.6, Run: 3.23 };
/** Between these speeds walking turns into running. */
const [STROLL, JOG] = [2, 3.1];
/** Of the hips above the feet, and above a seat. */
const HIPS = { standing: 0.93, sitting: 0.12 };
/** A runner leaves the ground: a sole that is higher than this is in the air. */
const AIRBORNE = 0.055;
const LEAP = 0.05;
const SOLES = ['Bip01_L_Toe0', 'Bip01_R_Toe0', 'Bip01_L_Foot', 'Bip01_R_Foot'];

export interface Moves {
  /** In metres per second. */
  speed: number;
  /** Radians per second, for leaning into a curve. */
  turning: number;
  /** The height of the seat, or nothing for somebody who stands. */
  seat: number | null;
  /** During a jump: 1 at the start, 0 at the highest point, and less on the way down. */
  flight: number | null;
  /** From 1 in the moment of landing to 0. */
  landed: number;
  /** What the hands say, and for how many seconds already. */
  emote: { name: Emote; since: number } | null;
  /** How they talk to an agent just now. */
  manner: Manner | null;
}

type Clip = 'Idle' | 'Walk' | 'Run';

/** `onStep` hears every foot that comes down, and how hard, from 0 to 1. */
export function createGait(
  model: Object3D,
  clips: AnimationClip[],
  isCalm: boolean,
  onStep?: (loud: number) => void,
) {
  const mixer = new AnimationMixer(model);
  const limbs = createLimbs(model);
  const gadgets = createGadgets(model, limbs);
  model.parent!.add(gadgets.root);
  const clip = (name: Clip) => {
    const action = mixer.clipAction(clips.find((one) => one.name === name)!);
    return action.play().setEffectiveWeight(name === 'Idle' ? 1 : 0);
  };
  const [idle, walk, run] = [clip('Idle'), clip('Walk'), clip('Run')];
  const [walkTime, runTime] = [walk.getClip().duration, run.getClip().duration];
  // Their time comes from the way that the feet went, below.
  for (const action of [walk, run]) action.setEffectiveTimeScale(0);

  const soles = SOLES.map((name) => model.getObjectByName(name)!);
  const [spot, feet, planted] = [new Vector3(), new Vector3(), new Vector3()];
  /** A sole as seen from the ground on which the visitor stands. After `model` was updated. */
  const soleAt = (i: number): Vector3 =>
    model
      .parent!.worldToLocal(spot.setFromMatrixPosition(soles[i]!.matrixWorld))
      .sub(model.position);
  mixer.update(0);
  model.updateWorldMatrix(true, true);
  /** How high these bones are in a foot that stands flat. */
  const flat = soles.map((_, i) => soleAt(i).y);
  const between = (to: Vector3): Vector3 => {
    model.updateWorldMatrix(true, true);
    return to.copy(soleAt(2)).add(soleAt(3)).multiplyScalar(0.5);
  };

  let [moving, running, sitting, jumping, lean, seatAt] = [0, 0, 0, 0, 0, 0.45];
  let isFlying = false;
  let [bend, still, time, gesture, step, height] = [0, 0, 0, 0, 0, 0];

  const tick = (passed: number, moves: Moves): void => {
    const { speed, turning, seat, flight, landed, emote, manner } = moves;
    const glide = (now: number, wish: number, rate: number): number =>
      now + (wish - now) * (isCalm ? 1 : ease(rate, passed));
    moving = glide(moving, Math.min(speed / 0.9, 1), 9);
    running = glide(running, Math.min(Math.max((speed - STROLL) / (JOG - STROLL), 0), 1), 7);
    sitting = glide(sitting, seat === null ? 0 : 1, 6);
    // The legs are drawn up around the highest point, and reach for the ground again.
    const tuck = flight === null ? 0 : 1 - Math.min(Math.abs(flight), 1) * 0.65;
    jumping = glide(jumping, tuck, 13);
    bend = glide(bend, Math.sin(landed * Math.PI) * 0.9, 22);
    if (seat !== null) seatAt = seat;

    // Both clips are always at the same foot, and one step is as long as the way that was gone.
    const [short, long] = [PACE.Walk * walkTime, PACE.Run * runTime];
    const foot = Math.floor(step * 2);
    step = (step + (speed * passed) / (short + (long - short) * running)) % 1;
    if (Math.floor(step * 2) !== foot && flight === null) onStep?.(0.45 + running * 0.4);
    if (isFlying && flight === null) onStep?.(1);
    isFlying = flight !== null;
    [walk.time, run.time] = [step * walkTime, step * runTime];
    const legs = moving * (1 - jumping * 0.6);
    idle.setEffectiveWeight(1 - legs);
    walk.setEffectiveWeight(legs * (1 - running));
    run.setEffectiveWeight(legs * running);
    limbs.reset();
    mixer.update(isCalm ? 0 : passed);

    // Into the curve, and a little forward when it goes fast.
    lean = glide(lean, Math.max(Math.min(-turning * speed * 0.018, 0.16), -0.16), 9);
    model.rotation.set(running * 0.06, 0, lean * (1 - sitting));
    between(planted);
    const facing = model.parent!.rotation.y;
    if (!isCalm) {
      // A gesture that somebody walks out of fades, and its hand does not jump.
      const isBusy =
        speed > 0.1 || flight !== null || seat !== null || emote !== null || manner !== null;
      gesture = glide(gesture, isBusy ? 0 : 1, 6);
      still = isBusy && gesture < 0.02 ? 0 : still + passed;
      time += passed;
      const isSitting = sitting > 0.5;
      const life = { time, moving: legs, step, turning, still, ease: gesture, isSitting };
      limbs.bend(facing, livingOf(life));
    }
    // Weight goes from one leg to the other above feet that stay where they are.
    const stand = 1 - sitting;
    const away = planted.sub(between(feet)).multiplyScalar((1 - legs) * stand);
    if (emote) {
      const share = shareOf(emote.name, emote.since) * (1 - legs);
      limbs.bend(facing, MOVES[emote.name].bends(emote.since), share);
    }
    limbs.bend(facing, SIT, sitting);
    gadgets.bend(isCalm ? 1 : passed, facing, emote ? null : manner, 1 - legs);
    limbs.bend(facing, JUMP, jumping * stand);
    limbs.bend(facing, LAND, bend);

    // The clips hold the hips at one height. Whoever walks always has a foot on the ground, and
    // whoever runs leaves it twice in every step of the clip.
    model.updateWorldMatrix(true, true);
    const gap = Math.min(...soles.map((_, i) => soleAt(i).y - flat[i]!));
    const sole = gap + (Math.min(gap, AIRBORNE) - gap) * running;
    const leap = Math.sin(step * 2 * Math.PI) ** 2 * LEAP * running * legs;
    // Knees and shoes take a part of it, or the head would go up and down like a ball.
    const soft = legs * (1 - running);
    const lift = leap - (sole * (1 - 0.42 * soft) + 0.012 * soft) * (1 - jumping);
    height = glide(height, lift, 26);
    const seated = HIPS.standing - HIPS.sitting - seatAt;
    model.position.set(away.x, height * stand - sitting * seated, away.z);
    gadgets.hold(seatAt);
  };
  return { tick, screen: gadgets.screen };
}
