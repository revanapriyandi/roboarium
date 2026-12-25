// The whole world. React hands over what the server said, and hears what was clicked.
import { Vector3 } from 'three';

import { type Comfort, USUAL } from './comfort.ts';
import { createBuilding } from './building.ts';
import { clean } from './clean.ts';
import { startClock } from './clock.ts';
import { createEntering } from './entering.ts';
import { createHands } from './hands.ts';
import { GATE, heightOf } from './house.ts';
import { NOTHING } from './nothing.ts';
import { createPeople } from './people.ts';
import { createNeighbours } from './neighbours.ts';
import { createNoises } from './noises.ts';
import { paletteOf } from './palette.ts';
import { createLook } from './look.ts';
import type { Shown } from './shown.ts';
import { createOffers } from './offers.ts';
import type { SceneOptions, Stay } from './options.ts';
import { createRoam } from './roam.ts';
import { MEETING } from './plans.ts';
import { createSigns } from './signs.ts';
import { steeringOf } from './steering.ts';
import { createTalk } from './talk.ts';
import { createView } from './view.ts';
import { createWalk } from './walk.ts';
import { WALK } from './walker.ts';
import { createWorld } from './world/world.ts';

/** Moods also change by themselves: who rests long enough falls asleep. */
const LOOK_AGAIN = 1; // seconds
/** A floor with offices is wider, and is seen from further away. */
const WIDER = 1.2;
/** Which way the camera looks out of the lift. */
const EAST = -Math.PI / 2;

export function createScene(canvas: HTMLCanvasElement, options: SceneOptions) {
  const { isDark, isCalm } = options;
  const palette = paletteOf(isDark);
  const view = createView(canvas, isCalm, options.onRoam, (on) => options.nav.onScreen?.(on));
  const world = createWorld(view.scene, isDark);
  const building = createBuilding(palette, isCalm);
  const neighbours = createNeighbours(palette, isCalm, () => options.onGuard('other'));
  const walk = createWalk(
    isCalm,
    building,
    neighbours,
    options.onNear,
    () => view.turnTo(EAST),
    (loud) => options.sound.step(loud, building.hasVisitor()),
  );
  const makeNoise = createNoises(options.sound, walk, building, isDark);
  const signs = createSigns(palette, building);
  const talk = createTalk(canvas, walk, building, view, options);
  let comfort = USUAL;
  const people = createPeople(isCalm, walk, options.crowd);
  const offers = createOffers({ building, neighbours, people }, walk, options.onOffer);
  const look = createLook(canvas, {
    onWheel: (way, x, y) => talk.stepBack() || view.zoom(way, comfort, [x, y]),
    isOnFoot: walk.isOn,
  });
  const roam = createRoam(
    view.camera,
    () => !walk.isOn(),
    () => {
      if (!walk.isOn()) return view.letGo();
      // Whoever walks on is done looking at somebody far away.
      if (view.isAway()) view.joinVisitor(walk.at);
      options.onRoam();
    },
  );
  view.scene.add(world.root, building.root, neighbours.root, walk.root);
  view.scene.add(signs.root, people.root);

  let shown: Shown = NOTHING;
  let [selected, level]: [string | null, number | null] = [null, null];
  let hasArrived = options.before !== null;
  if (options.before) view.resume(options.before.eye, options.before.target);
  let [time, lookedAt] = [0, 0];

  const show = (): void => {
    lookedAt = time;
    // A new floor below lifts the one that the visitor looks at, and the visitor with it.
    const here = walk.isOn() ? walk.level() : building.openLevel();
    const key = building.keyAt(here ?? 0);
    building.show(shown);
    const moved = key && here ? building.levelOf(key) - here : 0;
    if (moved && building.levelOf(key)) {
      view.drift(new Vector3(0, heightOf(moved), 0));
      if (walk.isOn()) walk.shift(moved);
    }
    neighbours.show(shown.neighbours.length);
    people.show(shown.self, shown.neighbours);
    world.show((lot) => lot <= neighbours.count());
    view.setCeiling(building.height() + 2);
  };

  const flyTo = (to: number): void =>
    view.flyTo(building.middleOf(to), building.hasWing() ? WIDER : 1);

  /** On foot by lift, and otherwise through the air. */
  const visit = (to: number): void => {
    const wanted = Math.min(Math.max(to, 0), building.highest());
    if (shown.isStranger) {
      return view.goToDoor(new Vector3(GATE.x, 0, GATE.z).add(building.root.position));
    }
    if (!walk.isOn()) return flyTo(wanted);
    // The lift is inside, and the way there leads past the guard.
    if (!building.hasVisitor()) return options.onBlocked();
    walk.rideTo(wanted);
    if (!view.isOnFoot()) view.joinVisitor(walk.at);
  };

  const hands = createHands(canvas, {
    camera: view.camera,
    building,
    neighbours,
    offers,
    options,
    isOnFoot: walk.isOn,
    visit,
  });

  const focus = (): void => {
    const place = selected ? building.whereIs(selected) : null;
    if (place) view.follow(place);
    else flyTo(building.openLevel() ?? 1);
  };
  options.nav.camera = steeringOf(view, () => comfort, focus);

  const tick = (passed: number): void => {
    time += passed;
    if (time - lookedAt > LOOK_AGAIN) show();
    hands.tick();
    const { position: eye, quaternion } = view.camera;
    const noticed = hands.agent() ?? walk.near() ?? selected;
    // From high above, the same key goes further.
    const pace = walk.isOn() ? WALK : Math.min(Math.max(view.distance() * 0.75, 7), 45);
    const speed = roam.tick(passed, pace * comfort.speed);
    if (walk.isOn()) {
      walk.tick(passed, speed, { cars: world.carBoxes(), people: people.circles() });
    } else view.drift(speed.multiplyScalar(passed));
    const isOnFoot = walk.isOn() && view.isOnFoot();
    walk.hide(view.hidesBody() && !talk.screen());
    const visitor = walk.now(isOnFoot);
    building.tick({
      time,
      passed,
      noticed,
      eye,
      view: quaternion,
      focus: view.target.y,
      reach: view.reach(),
      walker: walk.isOn() && !view.isAway() ? visitor : null,
      isGuardNoticed: hands.isOnGuard(),
    });
    offers.tick();
    const isInside = building.hasVisitor();
    // On the street, no floor is that of the visitor.
    const open = isOnFoot && !isInside ? null : building.openLevel();
    if (open !== level) options.onLevel((level = open));
    signs.tick(
      {
        time: isCalm ? 0 : time,
        eye,
        view: quaternion,
        level: walk.level(),
        isOnFoot,
        isRiding: walk.isRiding(),
        rain: world.rain(),
      },
      shown,
    );
    const isOutside = walk.isOn() && walk.level() === 0;
    people.tick(passed, quaternion, isOutside && !isInside);
    const stroller = isOutside ? walk.at : null;
    neighbours.tick({
      time,
      passed,
      walker: stroller,
      isPushing: visitor.isPushing,
      view: quaternion,
      words: shown.labels.guard,
    });
    makeNoise(world.rain(), eye.y);
    world.enrich(view.level());
    world.tick({
      time: isCalm ? 0 : time,
      passed: isCalm ? 0 : passed,
      eye,
      subject: view.target,
      walker: isOutside ? walk.at : null,
    });
    talk.tick(selected);
    view.tick(passed, {
      robot: selected ? building.whereIs(selected) : null,
      hasPanel: (selected !== null && talk.isAside()) || shown.meeting !== null,
      screen: talk.screen(),
      visitor: walk.isOn() ? walk.at : null,
      isSitting: walk.isSitting(),
      sideways: roam.sideways(),
      look: look.take(),
      walls: walk.isOn() ? building.wallsFor(visitor) : null,
      comfort,
    });
    if (!walk.isOn()) options.nav.onTurn?.(view.facing());
  };
  show();
  const stop = startClock(view.isDue, tick);

  return {
    show: (next: Shown): void => {
      const wasStranger = shown.isStranger;
      const isWarm = shown !== NOTHING;
      shown = next;
      show();
      if (!isWarm) view.warm();
      // From high above down to the first floor, once. And in, when the owner opened the door.
      const isNew = !hasArrived || wasStranger !== next.isStranger;
      if (isNew && !walk.isOn()) visit(1);
      hasArrived = true;
    },
    visit,
    /** To the table in the meeting room. */
    gather: (): void => {
      if (!walk.isOn()) {
        const { x, z } = MEETING.table;
        return view.flyTo(new Vector3(x, 0, z).add(building.root.position), 0.42);
      }
      walk.joinMeeting();
      if (view.isOnFoot()) view.face(EAST);
      else view.joinVisitor(walk.at, EAST);
    },
    /** Does what is offered. */
    act: offers.act,
    jump: walk.jump,
    wear: walk.wear,
    hurry: view.hurry,
    emote: people.emote,
    setForecast: world.setForecast,
    setComfort: (next: Comfort): void => {
      comfort = next;
    },
    /** The camera goes up or down until this is called with 0. */
    lift: roam.push,
    steer: roam.steer,
    select: (id: string | null): void => {
      selected = id;
      const place = id ? building.whereIs(id) : null;
      // On foot the camera stays with the visitor. The panel tells everything.
      if (place && !walk.isOn()) view.follow(place);
      else if (walk.isOn() && view.isAway()) view.joinVisitor(walk.at);
    },
    look: createEntering(walk, view, options.before, visit),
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
      stop();
      options.nav.camera = null;
      hands.dispose();
      people.dispose();
      roam.dispose();
      look.dispose();
      clean(view.scene);
      view.dispose();
    },
  };
}

// While developing: a running world cannot take over new code, so the page starts again.
import.meta.hot?.accept(() => location.reload());
