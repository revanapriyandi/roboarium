// The whole world. React hands over what the server said, and hears what was clicked.
import { Group, type Ray, type Vector3 } from 'three';

import { clean } from './clean.ts';
import { paletteOf } from './palette.ts';
import { createPointer, type Hit } from './pointer.ts';
import { createSites, type RoomPart } from './sites.ts';
import { createRoam } from './roam.ts';
import { createView } from './view.ts';
import { createWalk } from './walk.ts';
import { WALK } from './walker.ts';
import { createWorld } from './world/world.ts';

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
  onHover: (hit: Hit, x: number, y: number) => void;
  onPick: (agentId: string | null) => void;
  /** The visitor looks around without help. */
  onRoam: () => void;
  /** The visitor walks and stands next to this robot, or no longer next to any. */
  onNear: (agentId: string | null) => void;
}

/** Moods also change by themselves: who rests long enough falls asleep. */
const LOOK_AGAIN = 1; // seconds
/** After the tab was hidden, the world goes on where it was and does not jump. */
const LONGEST_STEP = 0.1;
/** A robot this close can be talked to without moving the camera away from the visitor. */
const BESIDE = 8;

export function createScene(canvas: HTMLCanvasElement, options: SceneOptions) {
  const { isDark, isCalm } = options;
  const view = createView(canvas, isCalm, options.onRoam);
  const root = new Group();
  const world = createWorld(view.scene, isDark);
  const sites = createSites(root, paletteOf(isDark), isCalm);
  const walk = createWalk(isCalm, options.onNear);
  const roam = createRoam(view.camera, () => {
    if (!walk.isOn()) return view.letGo();
    // Whoever walks on is done looking at somebody far away.
    if (view.isAway()) view.joinVisitor(walk.at);
    options.onRoam();
  });
  view.scene.add(world.root, root, walk.root);

  let room: RoomPart = { agents: [], alerts: [], bricks: [], projects: [] };
  let stayed = options.before?.walker ?? null;
  let selected: string | null = null;
  let hovered: string | null = null;
  let hasArrived = options.before !== null;
  if (options.before) view.resume(options.before.eye, options.before.target);
  let [time, before, lookedAt, frame] = [0, performance.now(), 0, 0];

  const show = (): void => {
    lookedAt = time;
    sites.show(room);
    world.show(sites.isTaken);
    walk.show(sites.isTaken);
  };

  const visit = (path: string): void => {
    const middle = sites.middleOf(path) ?? sites.middleOf(room.projects[0]?.path ?? '');
    if (!middle) return;
    if (!walk.isOn()) return view.flyTo(middle);
    walk.startAt(middle);
    view.joinVisitor(walk.at);
  };

  const open = () => sites.all().filter((site) => !site.isClosed());
  /** A click on a closed house goes there. */
  const onGround = (ray: Ray): void => {
    if (walk.isOn()) return walk.goTo(ray);
    const house = sites.houseAt(ray);
    if (house) view.flyTo(house);
  };

  const pointer = createPointer(
    canvas,
    {
      camera: view.camera,
      targets: () => open().flatMap((site) => site.robots()),
      hitBrick: (ray) =>
        open()
          .flatMap((site) => site.hitBrick(ray) ?? [])
          .sort((a, b) => a.distance - b.distance)[0] ?? null,
    },
    {
      onPick: options.onPick,
      onGround,
      onHover: (hit, x, y) => {
        hovered = hit && 'agentId' in hit ? hit.agentId : null;
        options.onHover(hit, x, y);
      },
    },
  );

  const tick = (now: number): void => {
    frame = requestAnimationFrame(tick);
    if (!view.isDue(now)) return;
    const passed = Math.min((now - before) / 1000, LONGEST_STEP);
    before = now;
    time += passed;
    if (time - lookedAt > LOOK_AGAIN) show();
    pointer.tick();
    const { position: eye, quaternion } = view.camera;
    const noticed = hovered ?? walk.near() ?? selected;
    // From high above, the same key goes further.
    const pace = walk.isOn() ? WALK : Math.min(Math.max(view.distance() * 0.75, 7), 45);
    const speed = roam.tick(passed, pace);
    if (walk.isOn()) walk.tick(passed, speed, sites.all(), world.carBoxes());
    else view.drift(speed.multiplyScalar(passed));
    sites.tick({ time, passed, noticed, eye, reach: view.reach(), view: quaternion });
    world.enrich(view.level());
    world.tick({
      time: isCalm ? 0 : time,
      passed: isCalm ? 0 : passed,
      eye,
      subject: view.target,
      walker: walk.isOn() ? walk.at : null,
    });
    view.tick(passed, {
      robot: selected ? sites.whereIs(selected) : null,
      visitor: walk.isOn() ? walk.at : null,
      sideways: roam.sideways(),
    });
  };
  show();
  frame = requestAnimationFrame(tick);

  return {
    show: (next: RoomPart): void => {
      room = next;
      show();
      // From high above down to the first workshop, once.
      if (!hasArrived) visit('');
      hasArrived = true;
    },
    visit,
    select: (id: string | null): void => {
      selected = id;
      const place = id ? sites.whereIs(id) : null;
      const isBeside = walk.isOn() && place !== null && place.distanceTo(walk.at) < BESIDE;
      if (place && !isBeside) view.follow(place);
      else if (walk.isOn() && view.isAway()) view.joinVisitor(walk.at);
    },
    /** Walking begins at the workshop that the camera shows, and ends with a view of one. */
    walk: (isOn: boolean): void => {
      if (isOn === walk.isOn()) return;
      walk.switchTo(isOn);
      const place = stayed;
      stayed = null;
      if (isOn && place) return walk.put(place.at, place.turn);
      const middle = sites.nearestTo(view.target);
      if (!middle) return;
      if (!isOn) return view.flyTo(middle);
      walk.startAt(middle);
      view.joinVisitor(walk.at);
    },
    /** Null as long as nobody has seen anything. */
    stay: (): Stay | null =>
      hasArrived
        ? {
            eye: view.camera.position.clone(),
            target: view.target.clone(),
            walker: walk.isOn() ? { at: walk.at.clone(), turn: walk.root.rotation.y } : null,
          }
        : null,
    dispose: (): void => {
      cancelAnimationFrame(frame);
      pointer.dispose();
      roam.dispose();
      clean(view.scene);
      view.dispose();
    },
  };
}

// While developing: a running world cannot take over new code, so the page starts again.
import.meta.hot?.accept(() => location.reload());
