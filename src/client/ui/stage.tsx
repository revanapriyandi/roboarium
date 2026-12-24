import { useEffect, useRef, useState } from 'react';

import { useLanguage } from '../i18n/language.tsx';
import type { Hit } from '../scene/pointer.ts';
import { createScene, type Stay } from '../scene/scene.ts';
import type { RoomPart } from '../scene/sites.ts';

interface Props {
  /** Null until the server has said something. */
  room: RoomPart | null;
  /** The project to fly to. `at` changes with every request, also for the same project. */
  visit: { path: string; at: number };
  selectedId: string | null;
  isDark: boolean;
  isWalking: boolean;
  onPick: (id: string | null) => void;
  onHover: (hit: Hit, x: number, y: number) => void;
  onRoam: () => void;
  onNear: (id: string | null) => void;
}

type Scene = ReturnType<typeof createScene>;

/** The canvas. Everything in it can also be reached through the list of agents. */
export function Stage(props: Props) {
  const { room, visit, selectedId, isDark, isWalking, onPick, onHover, onRoam, onNear } = props;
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
        onPick,
        onHover,
        onRoam,
        onNear,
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
  }, [isDark, onPick, onHover, onRoam, onNear]);

  useEffect(() => {
    if (room) scene?.show(room);
  }, [scene, room]);
  useEffect(() => scene?.walk(isWalking), [scene, isWalking]);
  useEffect(() => {
    if (visit.at) scene?.visit(visit.path);
  }, [scene, visit]);
  useEffect(() => scene?.select(selectedId), [scene, selectedId]);

  return (
    <div className="stage">
      <canvas ref={canvas} role="img" aria-label={t('scene.label')} />
      {hasFailed && <p className="stage-failed">{t('scene.failed')}</p>}
    </div>
  );
}
