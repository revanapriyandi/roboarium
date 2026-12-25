import { AnimatePresence, motion } from 'motion/react';

import type { Agent } from '../../../shared/types.ts';
import { useLanguage } from '../../i18n/language.tsx';

/** The part of the day, as people greet each other. */
export function dayPart(hour: number): 'morning' | 'noon' | 'evening' | 'night' {
  if (hour >= 4 && hour < 11) return 'morning';
  if (hour >= 11 && hour < 18) return 'noon';
  return hour >= 18 && hour < 22 ? 'evening' : 'night';
}

interface Props {
  isOn: boolean;
  name: string;
  agents: Agent[];
}

/** A word to whoever comes in, and what goes on in the building. */
export function Greeting({ isOn, name, agents }: Props) {
  const { t } = useLanguage();
  const hello = t(`hello.${dayPart(new Date().getHours())}`);
  const words = (name ? `${hello}, ${name}` : hello).split(' ');
  const asking = agents.filter(({ state }) => state === 'asking').length;
  const working = agents.filter(({ state }) => state === 'working').length;
  return (
    <AnimatePresence>
      {isOn && (
        <motion.div className="greeting" role="status" exit={{ opacity: 0, y: -26 }}>
          <h2>
            {words.map((word, i) => (
              <span key={i}>
                <motion.span
                  initial={{ y: '110%', rotate: 7 }}
                  animate={{ y: 0, rotate: 0 }}
                  transition={{ type: 'spring', stiffness: 210, damping: 21, delay: i * 0.11 }}
                >
                  {word}
                </motion.span>{' '}
              </span>
            ))}
          </h2>
          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6, duration: 0.5 }}
          >
            {agents.length ? t('hello.agents', { working, asking }) : t('hello.nobody')}
          </motion.p>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
