import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';

import type { Agent, Alert } from '../../shared/types.ts';
import { useNow } from '../data/use-now.ts';
import { alertText } from '../i18n/format.ts';
import { useLanguage } from '../i18n/language.tsx';
import { Icon } from './icon.tsx';
import type { IconName } from './icon-shapes.ts';

const ICONS: Record<Alert['type'], IconName> = {
  question: 'ask',
  limit: 'limit',
  conflict: 'clash',
  loop: 'again',
  silent: 'wait',
};

interface Props {
  alerts: Alert[];
  agents: Agent[];
  onSelect: (id: string) => void;
}

/** What needs a person: the most urgent thing, and the others on request. */
export function AlertList({ alerts, agents, onSelect }: Props) {
  const { t } = useLanguage();
  const now = useNow();
  const [isOpen, setIsOpen] = useState(false);
  const more = alerts.length - 1;
  return (
    <ul className="alerts" aria-live="polite">
      <AnimatePresence initial={false}>
        {alerts.slice(0, isOpen ? undefined : 1).map((alert, i) => {
          const id = alert.agentIds[0]!;
          const name = agents.find((agent) => agent.id === id)?.name ?? '';
          return (
            <motion.li
              key={alert.id}
              layout
              initial={{ opacity: 0, x: -24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -24 }}
              transition={{ duration: 0.22, ease: [0.2, 0.8, 0.2, 1] }}
            >
              <button
                type="button"
                className="alert"
                data-type={alert.type}
                onClick={() => onSelect(id)}
              >
                <Icon name={ICONS[alert.type]} />
                <span>{alertText(alert, name, now, t)}</span>
              </button>
              {i === 0 && more > 0 && (
                <button
                  type="button"
                  className="alert more"
                  aria-expanded={isOpen}
                  aria-label={t('alert.more', { count: more })}
                  onClick={() => setIsOpen(!isOpen)}
                >
                  {isOpen ? <Icon name="up" /> : `+${more}`}
                </button>
              )}
            </motion.li>
          );
        })}
      </AnimatePresence>
    </ul>
  );
}
