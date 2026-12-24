import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';

import type { Agent } from '../../shared/types.ts';
import { teamsOf } from '../data/teams.ts';
import { useLanguage } from '../i18n/language.tsx';
import { CrewFace, doing } from './crew-face.tsx';
import { Icon } from './icon.tsx';

const POP = { type: 'spring', stiffness: 420, damping: 30 } as const;

interface Props {
  agents: Agent[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  /** Left out where nothing can be started. */
  onNewTask?: () => void;
  onNewProject?: () => void;
}

/** The whole name stands on the tile already, so nothing has to stand above it. */
function isReadable(tile: HTMLElement): boolean {
  const lines = [...(tile.querySelector('.crew-text')?.children ?? [])];
  return (
    lines.length > 0 && lines.every((one) => one.clientWidth >= one.scrollWidth && one.clientWidth)
  );
}

/** Everybody in the room, team by team. Whoever needs an answer comes first. */
export function CrewBar({ agents, selectedId, onSelect, onNewTask, onNewProject }: Props) {
  const { t } = useLanguage();
  const list = useRef<HTMLUListElement>(null);
  const [pointed, setPointed] = useState<{ id: string; x: number } | null>(null);
  // Whoever was chosen in the room comes into view here too.
  useEffect(() => {
    const chosen = list.current?.querySelector('[aria-pressed=true]');
    if (selectedId) chosen?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [selectedId]);
  const named = agents.find(({ id }) => id === pointed?.id);
  const onPoint = (id: string, tile: HTMLElement | null): void => {
    if (!tile || isReadable(tile)) return setPointed(null);
    const { left, width } = tile.getBoundingClientRect();
    setPointed({ id, x: left + width / 2 });
  };
  const faceOf = (agent: Agent, isLead: boolean) => (
    <CrewFace
      agent={agent}
      isLead={isLead}
      isSelected={agent.id === selectedId}
      onSelect={onSelect}
      onPoint={onPoint}
    />
  );
  return (
    <footer className="crew-bar">
      <AnimatePresence>
        {named && pointed && (
          <motion.p
            className="crew-label"
            aria-hidden="true"
            initial={{ opacity: 0, y: 8, left: pointed.x }}
            animate={{ opacity: 1, y: 0, left: pointed.x }}
            exit={{ opacity: 0, y: 8 }}
            transition={POP}
          >
            <strong>{named.name}</strong>
            {doing(named, t)}
          </motion.p>
        )}
      </AnimatePresence>
      <div className="crew-frame">
        <ul
          ref={list}
          className="crew"
          aria-label={t('crew.label')}
          // A plain mouse wheel only goes up and down.
          onWheel={({ currentTarget, deltaX, deltaY }) => {
            if (!deltaX) currentTarget.scrollLeft += deltaY;
          }}
        >
          <AnimatePresence initial={false}>
            {teamsOf(agents).map(({ lead, helpers }) => (
              <motion.li
                key={lead.id}
                className="crew-team"
                layout="position"
                initial={{ opacity: 0, scale: 0.4 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.4 }}
                transition={POP}
              >
                {faceOf(lead, true)}
                {helpers.length > 0 && (
                  <ul aria-label={t('crew.helpers', { name: lead.name })}>
                    {helpers.map((helper) => (
                      <li key={helper.id}>{faceOf(helper, false)}</li>
                    ))}
                  </ul>
                )}
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
        {(onNewProject || onNewTask) && (
          <div className="crew-tools">
            {onNewProject && (
              <button
                type="button"
                className="new-task is-project"
                aria-label={t('new.title')}
                title={t('new.title')}
                onClick={onNewProject}
              >
                <Icon name="build" size={20} />
              </button>
            )}
            {onNewTask && (
              <button
                type="button"
                className="new-task"
                aria-label={t('crew.new')}
                title={t('crew.new')}
                onClick={onNewTask}
              >
                <Icon name="plus" size={20} />
              </button>
            )}
          </div>
        )}
      </div>
    </footer>
  );
}
