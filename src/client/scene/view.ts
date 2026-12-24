// Renderer and camera: flying to a place, following a robot, and looking around freely.
import {
  NeutralToneMapping,
  type Object3D,
  PerspectiveCamera,
  Scene,
  Vector3,
  WebGLRenderer,
} from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

import { BODY, createEyes, type Walls } from './eyes.ts';
import type { Comfort } from './comfort.ts';
import type { Turn } from './look.ts';
import { createFlight } from './flight.ts';
import { FOCUS } from './house.ts';
import { ease } from './kit.ts';
import { createQuality, type Level, sharpnessOf } from './quality.ts';
import { EDGE } from './world/lots.ts';

const FROM = new Vector3(0.46, 0.4, 0.86).normalize();
/** Of the camera, as seen from a door. */
const AT_DOOR = new Vector3(2.4, 1.6, 12.5);
const HIGH_ABOVE = new Vector3(38, 74, 104);
/** Enough for a whole floor when the window is at least this wide for its height. */
const FAR = 25;
const WIDEST = 1.55;
const CLOSE = 11;
const FARTHEST = 135;
const CLOSEST = 4;
/** Just above the ground, in radians from straight down. */
const LOWEST = 1.5;
/** Of the camera in the air, in degrees from top to bottom. */
const LENS = 46;
/** Radians for every point that the mouse goes with the right button down. */
const SPIN = 0.003;
/** Up there the same turn of the wheel goes much further, so it counts less. */
const IN_AIR = 0.5;
const UP = new Vector3(0, 1, 0);
/** The same width at which the panel becomes a sheet, in panel.css. */
const NARROW = 720;

/** Whom the camera looks at. */
export interface Company {
  /** The robot that is selected. It stands beside an open panel. */
  robot: Vector3 | null;
  /** The visitor, while walking. */
  visitor: Vector3 | null;
  /** From -1 for left to 1 for right, with the arrow keys. */
  sideways: number;
  look: Turn;
  /** What the camera may not go through. */
  walls: Walls | null;
  comfort: Comfort;
  /** Something covers one side of the picture. */
  hasPanel: boolean;
  isSitting: boolean;
}

export function createView(canvas: HTMLCanvasElement, isCalm: boolean, onRoam: () => void) {
  const renderer = new WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.autoUpdate = false;
  renderer.toneMapping = NeutralToneMapping;
  // The building ends where its open floor begins.
  renderer.localClippingEnabled = true;

  const quality = createQuality();
  let shown: Level | null = null;
  let pictures = 0;
  const scene = new Scene();
  const camera = new PerspectiveCamera(LENS, 1, 0.5, 900);
  const controls = new OrbitControls(camera, canvas);
  const { target } = controls;
  // The right button belongs to look.ts.
  controls.mouseButtons.RIGHT = null;
  controls.enableDamping = !isCalm;
  controls.screenSpacePanning = false;
  controls.maxDistance = FARTHEST;
  controls.minDistance = CLOSEST;
  controls.minPolarAngle = 0.15;
  controls.maxPolarAngle = LOWEST;
  camera.position.copy(HIGH_ABOVE);

  let hasVisitor = false;
  let isFollowing = false;
  /** As high as the camera may look: the roof of the building. */
  let ceiling = 4;
  const eyes = createEyes(isCalm);
  let isOnFoot = false;
  const offset = new Vector3();
  const flight = createFlight(target, offset, isCalm);
  const goal = new Vector3();

  const letGo = (): void => {
    flight.stop();
    isFollowing = false;
    onRoam();
  };
  // The camera keeps following somebody while the visitor turns it or zooms.
  controls.addEventListener('start', () => {
    flight.stop();
    onRoam();
  });

  const resize = (): void => {
    const { clientWidth: wide, clientHeight: high } = canvas;
    if (!wide || !high) return;
    renderer.setSize(wide, high, false);
    camera.aspect = wide / high;
    camera.updateProjectionMatrix();
  };
  const sharpen = (): void => {
    const wish = sharpnessOf(quality.level(), window.devicePixelRatio);
    // Also after the window moved to another screen, or the page was zoomed.
    if (renderer.getPixelRatio() !== wish) renderer.setPixelRatio(wish);
    shown = quality.level();
  };
  sharpen();
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();

  // Half of what the panel covers: beside the scene on a desk, below it on a phone.
  let aside = 0;
  const makeRoom = (isPanelOpen: boolean, passed: number): void => {
    const wish = isPanelOpen ? 1 : 0;
    if (Math.abs(wish - aside) < 0.001 && !isPanelOpen) return camera.clearViewOffset();
    aside += (wish - aside) * (isCalm ? 1 : ease(5, passed));
    const { clientWidth: wide, clientHeight: high } = canvas;
    const [x, y] = wide < NARROW ? [0, high * 0.27 * aside] : [190 * aside, 0];
    camera.setViewOffset(wide, high, x, y, wide, high);
  };

  /** From here a whole floor fits into the window. */
  const reach = (): number => Math.min(FAR * Math.max(WIDEST / camera.aspect, 1), 70);

  /** Close things would be cut open on foot, and far ones would flicker in the air. */
  const setLens = (lens: number, isClose: boolean, passed: number): void => {
    const near = isClose ? 0.1 : 0.5;
    if (Math.abs(camera.fov - lens) < 0.05 && camera.near === near) return;
    camera.near = near;
    camera.fov += (lens - camera.fov) * (isCalm ? 1 : ease(8, passed));
    camera.updateProjectionMatrix();
  };

  return {
    scene,
    camera,
    target,
    letGo,
    /** Whether this beat of the screen gets a picture, and how rich it is. */
    isDue: quality.isDue,
    level: quality.level,
    distance: (): number => camera.position.distanceTo(target),
    /**
     * Draws everything once, also what is hidden or out of sight. Otherwise the graphics card would
     * prepare it in the moment in which somebody goes there, and the picture would stand still.
     */
    warm: (): void => {
      const changed: [one: Object3D, visible: boolean, culled: boolean][] = [];
      scene.traverse((one) => {
        changed.push([one, one.visible, one.frustumCulled]);
        [one.visible, one.frustumCulled] = [true, false];
      });
      renderer.setScissorTest(true);
      renderer.setScissor(0, 0, 1, 1);
      renderer.render(scene, camera);
      renderer.setScissorTest(false);
      for (const [one, visible, culled] of changed) {
        [one.visible, one.frustumCulled] = [visible, culled];
      }
    },
    /** Moves over the land, without the visitor. */
    drift: (way: Vector3): void => {
      target.add(way);
      camera.position.add(way);
    },
    /** Goes to the visitor, and then stays with them. `theta` is which way to look, if not the same. */
    joinVisitor: (at: Vector3, theta?: number): void => {
      isFollowing = false;
      offset.subVectors(camera.position, target);
      if (theta === undefined) eyes.from(offset);
      else eyes.face(theta);
      flight.begin(at.clone(), new Vector3());
    },
    /** Looks this way from now on, as when the doors of a lift open. */
    turnTo: eyes.turnTo,
    face: eyes.face,
    /** Closer above zero, and further away below it. */
    zoom: (way: number, comfort: Comfort): void => {
      if (hasVisitor && !isFollowing) return eyes.zoom(way, comfort);
      const by = Math.exp(-way * IN_AIR);
      flight.zoom(camera.position.distanceTo(target), (wish) =>
        Math.min(Math.max(wish * by, CLOSEST), FARTHEST),
      );
      onRoam();
    },
    enterEyes: eyes.enter,
    /** The camera has arrived at the visitor, and moves with them. */
    isOnFoot: (): boolean => isOnFoot,
    /** The visitor would only be in the way of the picture. */
    hidesBody: (): boolean => isOnFoot && eyes.back() < BODY,
    reach,
    isAway: (): boolean => isFollowing,
    /** Looks from where somebody looked before. */
    resume: (eye: Vector3, at: Vector3): void => {
      camera.position.copy(eye);
      target.copy(at);
    },
    setCeiling: (height: number): void => {
      ceiling = Math.max(height, 4);
    },
    /** Shows a whole floor from the front. `share` is larger for a wider one. */
    flyTo: (middle: Vector3, share = 1): void => {
      isFollowing = false;
      flight.begin(
        middle.clone().add(new Vector3(0, FOCUS, 0.6)),
        FROM.clone().multiplyScalar(reach() * share),
      );
    },
    /** Stands in front of a door, as somebody who wants to go in. */
    goToDoor: (door: Vector3): void => {
      isFollowing = false;
      flight.begin(
        door.clone().add(new Vector3(0.6, 2.2, 0)),
        AT_DOOR.clone().multiplyScalar(Math.max(1.3 / camera.aspect, 1)),
      );
    },
    /** Goes near a robot, and stays with it wherever it rolls. */
    follow: (place: Vector3): void => {
      offset.subVectors(camera.position, target).normalize();
      offset.setY(Math.min(Math.max(offset.y, 0.3), 0.6)).setLength(CLOSE);
      flight.begin(place.clone().setY(place.y + 1.2), offset.clone());
      isFollowing = true;
    },
    tick: (passed: number, company: Company): void => {
      const { robot, visitor, look, comfort, hasPanel } = company;
      quality.choose(comfort.graphics);
      const isWithRobot = robot !== null && isFollowing;
      offset.subVectors(camera.position, target);
      isOnFoot = visitor !== null && !isWithRobot;
      hasVisitor = visitor !== null;
      if (isOnFoot) flight.holdZoom();
      const way = flight.now();
      if (visitor && isOnFoot) {
        eyes.tick({ ...company, passed, at: visitor });
        if (way) {
          way.to.copy(eyes.pivot);
          way.offset.copy(eyes.offset);
        } else {
          target.copy(eyes.pivot);
          offset.copy(eyes.offset);
        }
      } else if (robot && isWithRobot) {
        goal.copy(robot).setY(robot.y + 1.2);
        if (way) way.to.copy(goal);
        else target.lerp(goal, isCalm ? 1 : ease(4, passed));
      } else if (!way) {
        // The camera turns on the spot, and goes up or down around what it looks at.
        goal.addVectors(target, offset);
        offset.applyAxisAngle(UP, -look.x * SPIN * comfort.mouse);
        target.subVectors(goal, offset);
        offset.y = Math.max(offset.y + look.y * SPIN * comfort.mouse * offset.length(), 0.5);
      }
      flight.tick(passed);
      // On the way to the visitor it is still a camera in the air.
      if (flight.now()) isOnFoot = false;
      setLens(isOnFoot ? comfort.lens : LENS, isOnFoot, passed);
      controls.enabled = !isOnFoot;
      controls.enablePan = visitor === null;
      if (isOnFoot) {
        camera.position.addVectors(target, offset);
        camera.lookAt(target);
      } else {
        target.set(
          Math.min(Math.max(target.x, -EDGE), EDGE),
          Math.min(Math.max(target.y, 0.4), ceiling),
          Math.min(Math.max(target.z, -EDGE), EDGE),
        );
        camera.position.addVectors(target, offset);
        if (!visitor || isWithRobot) controls.update();
        else camera.lookAt(target);
      }
      makeRoom(hasPanel, passed);
      if (shown !== quality.level() || pictures % 30 === 0) sharpen();
      // Shadows cost as much as the picture itself, and may be a little late.
      renderer.shadowMap.needsUpdate = pictures % quality.level().shadowEvery === 0;
      pictures += 1;
      renderer.render(scene, camera);
    },
    dispose: (): void => {
      observer.disconnect();
      controls.dispose();
      renderer.dispose();
    },
  };
}
