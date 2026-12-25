import { useEffect, useRef, useState } from 'react';

import type { Forecast } from '../../shared/types.ts';
import { crowd } from '../data/crowd.ts';
import { nav } from '../data/nav.ts';
import { sound } from '../sound/sound.ts';
import type { Moves } from '../data/use-moves.ts';
import { useLanguage } from '../i18n/language.tsx';
import type { Shown } from '../scene/shown.ts';
import type { Manner } from '../scene/manner.ts';
import type { GuardOf, Hit } from '../scene/pointer.ts';
import type { Comfort } from '../scene/comfort.ts';
import type { Offer, Stay, ViewName } from '../scene/options.ts';
import { createScene } from '../scene/scene.ts';

interface Props {
  /** Null until the server has said something. */
  shown: Shown | null;
  /** The floor to go to. `at` changes with every request, also for the same floor. */
  visit: { level: number; at: number };
  /** 1 while the camera goes up, and -1 while it goes down. */
  lift: number;
  selectedId: string | null;
  isDark: boolean;
  view: ViewName;
  comfort: Comfort;
  onPick: (id: string | null) => void;
  onHover: (hit: Hit, x: number, y: number) => void;
  onRoam: () => void;
  onNear: (id: string | null) => void;
  onGuard: (guard: GuardOf) => void;
  /** The curtain is up, and the visitor may come in. */
  isOpen: boolean;
  /** The first picture is there. */
  onDrawn: () => void;
  shirt: string;
  onManner: (manner: Manner | null, isOnScreen: boolean) => void;
  onLevel: (level: number | null) => void;
  onOffer: (offer: Offer) => void;
  onUse: (thing: Exclude<Offer, null>) => void;
  onBlocked: () => void;
  moves: Moves;
  forecast: Forecast | undefined;
  /** Changes when everybody goes to the meeting room. */
  gatheredAt: number;
}

type Scene = ReturnType<typeof createScene>;

/** Once for every new time, and not again when the light changes and the scene is made anew. */
function useCall(scene: Scene | null, at: number, call: (scene: Scene) => void): void {
  const last = useRef(0);
  useEffect(() => {
    if (!scene || !at || at === last.current) return;
    last.current = at;
    call(scene);
  }, [scene, at, call]);
}

/** The canvas. Everything in it can also be reached through the list of agents. */
export function Stage(props: Props) {
  const { shown, visit, lift, selectedId, isDark, view, comfort } = props;
  const {
    onPick,
    onHover,
    onRoam,
    onNear,
    onGuard,
    onManner,
    onLevel,
    onOffer,
    onUse,
    onBlocked,
    isOpen,
    onDrawn,
    shirt,
    moves: { steer, actedAt, jumpedAt, emote },
    forecast,
    gatheredAt,
  } = props;
  const { t } = useLanguage();
  const canvas = useRef<HTMLCanvasElement>(null);
  const stay = useRef<Stay | null>(null);
  const [scene, setScene] = useState<Scene | null>(null);
  const [hasFailed, setHasFailed] = useState(false);

  useEffect(() => {
    const isCalm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    try {
      const made = createScene(canvas.current!, {
        isDark,
        isCalm,
        before: stay.current,
        crowd,
        nav,
        sound,
        onPick,
        onHover,
        onRoam,
        onNear,
        onGuard,
        onManner,
        onLevel,
        onOffer,
        onUse,
        onBlocked,
      });
      setScene(made);
      return () => {
        stay.current = made.stay();
        made.dispose();
      };
    } catch (error) {
      console.error(error);
      setHasFailed(true);
      return undefined;
    }
  }, [
    isDark,
    onPick,
    onHover,
    onRoam,
    onNear,
    onGuard,
    onManner,
    onLevel,
    onOffer,
    onUse,
    onBlocked,
  ]);

  useEffect(() => {
    if (shown) scene?.show(shown);
  }, [scene, shown]);
  useEffect(() => scene?.setComfort(comfort), [scene, comfort]);
  useEffect(() => {
    if (isOpen) scene?.look(view);
  }, [scene, view, isOpen]);
  useEffect(() => scene?.wear(shirt), [scene, shirt]);
  useEffect(() => {
    if (!scene) return undefined;
    const frame = requestAnimationFrame(() => requestAnimationFrame(onDrawn));
    return () => cancelAnimationFrame(frame);
  }, [scene, onDrawn]);
  useEffect(() => {
    if (!isOpen || !scene) return undefined;
    const events = ['pointerdown', 'keydown'] as const;
    for (const event of events) window.addEventListener(event, scene.hurry);
    return () => events.forEach((event) => window.removeEventListener(event, scene.hurry));
  }, [scene, isOpen]);
  useCall(scene, visit.at, (one) => one.visit(visit.level));
  useCall(scene, actedAt, (one) => one.act());
  useCall(scene, jumpedAt, (one) => one.jump());
  useCall(scene, gatheredAt, (one) => one.gather());
  useEffect(() => {
    if (emote) scene?.emote(emote.name);
  }, [scene, emote]);
  useEffect(() => scene?.setForecast(forecast), [scene, forecast]);
  useEffect(() => scene?.steer(steer.right, steer.ahead), [scene, steer]);
  useEffect(() => scene?.lift(lift), [scene, lift]);
  useEffect(() => scene?.select(selectedId), [scene, selectedId]);

  return (
    <div className="stage">
      <canvas ref={canvas} role="img" aria-label={t('scene.label')} />
      {hasFailed && <p className="stage-failed">{t('scene.failed')}</p>}
    </div>
  );
}
