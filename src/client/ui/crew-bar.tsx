import { useEffect, useRef } from 'react';

import type { Agent, State } from '../../shared/types.ts';
import { actionText } from '../i18n/format.ts';
import { useLanguage } from '../i18n/language.tsx';
import { Icon } from './icon.tsx';
import type { IconName } from './icon-shapes.ts';
import { Portrait } from './portrait.tsx';

const ICONS: Record<Exclude<State, 'working'>, IconName> = {
  watching: 'delegate',
  asking: 'ask',
  idle: 'sleep',
  done: 'done',
  stopped: 'stop',
};
const ORDER: State[] = ['asking', 'working', 'watching', 'idle', 'stopped', 'done'];

interface Props {
  agents: Agent[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  /** Left out where nothing can be started. */
  onNewTask?: () => void;
}

/** Everybody in the room as a button: for keyboards, screen readers and small screens. */
export function CrewBar({ agents, selectedId, onSelect, onNewTask }: Props) {
  const { t } = useLanguage();
  const list = useRef<HTMLUListElement>(null);
  // Whoever was chosen in the room comes into view here too.
  useEffect(() => {
    const chosen = list.current?.querySelector('[aria-pressed=true]');
    if (selectedId) chosen?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [selectedId]);
  const sorted = [...agents].sort(
    (a, b) => ORDER.indexOf(a.state) - ORDER.indexOf(b.state) || a.startedAt - b.startedAt,
  );
  return (
    <footer className="crew-bar">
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
          {sorted.map((agent) => {
            const { id, name, state, now, todos } = agent;
            const isSelected = id === selectedId;
            return (
              <li key={id}>
                <button
                  type="button"
                  className="crew-member"
                  data-state={state}
                  aria-pressed={isSelected}
                  title={state === 'working' ? actionText(now, t) : t(`state.${state}`)}
                  onClick={() => onSelect(isSelected ? null : id)}
                >
                  <Portrait id={id} isLead={!agent.parentId} />
                  <span className="crew-name">{name}</span>
                  <Icon name={state === 'working' ? now.verb : ICONS[state]} size={16} />
                  {todos.total > 0 && (
                    <progress
                      value={todos.done}
                      max={todos.total}
                      aria-label={t('panel.progress', todos)}
                    />
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
      {onNewTask && (
        <button type="button" className="button primary" onClick={onNewTask}>
          <Icon name="plus" />
          {t('crew.new')}
        </button>
      )}
    </footer>
  );
}
