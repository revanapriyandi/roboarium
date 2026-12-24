// Renderer and camera: flying to a place, following a robot, and looking around freely.
import { NeutralToneMapping, PerspectiveCamera, Scene, Vector3, WebGLRenderer } from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

import { ease } from './kit.ts';
import { createQuality, type Level, sharpnessOf } from './quality.ts';
import { EDGE } from './world/lots.ts';

const FROM = new Vector3(0.46, 0.4, 0.86).normalize();
const HIGH_ABOVE = new Vector3(38, 74, 104);
/** Enough for a whole workshop when the window is at least this wide for its height. */
const FAR = 25;
const WIDEST = 1.55;
const CLOSE = 11;
const FARTHEST = 135;
/** Behind the shoulder of the visitor who walks. */
const BEHIND = new Vector3(0, 3, 6.6);
const FARTHEST_BEHIND = 16;
const EYES = 1.45;
/** Walking sideways turns the camera as well, so that one hand is enough. */
const TURN = 1.1; // radians per second
const UP = new Vector3(0, 1, 0);
/** The same width at which the panel becomes a sheet, in panel.css. */
const NARROW = 720;

/** Whom the camera looks at. */
export interface Company {
  /** The robot that is selected. It stands beside an open panel. */
  robot: Vector3 | null;
  /** The visitor, while walking. */
  visitor: Vector3 | null;
  /** Which way the visitor walks sideways. */
  sideways: number;
}

interface Flight {
  to: Vector3;
  offset: Vector3;
}

export function createView(canvas: HTMLCanvasElement, isCalm: boolean, onRoam: () => void) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'low-power' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.autoUpdate = false;
  renderer.toneMapping = NeutralToneMapping;

  const quality = createQuality();
  let shown: Level | null = null;
  let pictures = 0;
  const scene = new Scene();
  const camera = new PerspectiveCamera(46, 1, 0.5, 900);
  const controls = new OrbitControls(camera, canvas);
  const { target } = controls;
  controls.enableDamping = !isCalm;
  controls.screenSpacePanning = false;
  controls.minDistance = 4;
  controls.maxDistance = FARTHEST;
  controls.minPolarAngle = 0.15;
  controls.maxPolarAngle = 1.5;
  camera.position.copy(HIGH_ABOVE);

  let flight: Flight | null = null;
  let isFollowing = false;
  const offset = new Vector3();
  const goal = new Vector3();

  const letGo = (): void => {
    [flight, isFollowing] = [null, false];
    onRoam();
  };
  // The camera keeps following somebody while the visitor turns it or zooms.
  controls.addEventListener('start', () => {
    flight = null;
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

  /** From here a whole workshop fits into the window. */
  const reach = (): number => Math.min(FAR * Math.max(WIDEST / camera.aspect, 1), 70);

  const fly = (passed: number): void => {
    if (!flight) return;
    const share = isCalm ? 1 : ease(2.6, passed);
    target.lerp(flight.to, share);
    offset.lerp(flight.offset, share);
    if (offset.distanceTo(flight.offset) + target.distanceTo(flight.to) < 0.05) flight = null;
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
    /** Moves over the land, without the visitor. */
    drift: (way: Vector3): void => {
      target.add(way);
      camera.position.add(way);
    },
    /** Goes behind the visitor. The tick then stays there. */
    joinVisitor: (at: Vector3): void => {
      isFollowing = false;
      flight = { to: at.clone().setY(EYES), offset: BEHIND.clone() };
    },
    reach,
    isAway: (): boolean => isFollowing,
    /** Looks from where somebody looked before. */
    resume: (eye: Vector3, at: Vector3): void => {
      camera.position.copy(eye);
      target.copy(at);
    },
    /** Shows a whole workshop from the front. */
    flyTo: (middle: Vector3): void => {
      isFollowing = false;
      flight = {
        to: middle.clone().add(new Vector3(0, 0.6, 0.6)),
        offset: FROM.clone().multiplyScalar(reach()),
      };
    },
    /** Goes near a robot, and stays with it wherever it rolls. */
    follow: (place: Vector3): void => {
      offset.subVectors(camera.position, target).normalize();
      offset.setY(Math.min(Math.max(offset.y, 0.3), 0.6)).setLength(CLOSE);
      flight = { to: place.clone().setY(1.2), offset: offset.clone() };
      isFollowing = true;
    },
    tick: (passed: number, { robot, visitor, sideways }: Company): void => {
      offset.subVectors(camera.position, target);
      const isWithRobot = robot !== null && isFollowing;
      const subject = isWithRobot ? robot : visitor;
      if (subject) {
        goal.copy(subject).setY(isWithRobot ? 1.2 : subject.y + EYES);
        if (flight) flight.to.copy(goal);
        else target.lerp(goal, isCalm ? 1 : ease(isWithRobot ? 4 : 10, passed));
      }
      fly(passed);
      const isBehind = visitor !== null && !isWithRobot;
      if (isBehind) offset.applyAxisAngle(UP, -sideways * TURN * passed);
      controls.enablePan = visitor === null;
      controls.maxDistance = isBehind && !flight ? FARTHEST_BEHIND : FARTHEST;
      target.set(
        Math.min(Math.max(target.x, -EDGE), EDGE),
        Math.min(Math.max(target.y, 0.4), 4),
        Math.min(Math.max(target.z, -EDGE), EDGE),
      );
      camera.position.addVectors(target, offset);
      controls.update();
      makeRoom(robot !== null, passed);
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
