import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';

const SHOWN = 2200;

interface Props {
  /** The floor that is open. Null outside of the building. */
  level: number | null;
  name: string;
}

/** The name of the place that you have just come to, as in a game. */
export function LevelTitle({ level, name }: Props) {
  const [last, setLast] = useState<number | null>(null);
  useEffect(() => {
    if (level === null) return undefined;
    // Floors that the lift only passes are not worth a title.
    const start = setTimeout(() => setLast(level), 350);
    const end = setTimeout(() => setLast(null), 350 + SHOWN);
    return () => {
      clearTimeout(start);
      clearTimeout(end);
    };
  }, [level]);
  return (
    <AnimatePresence>
      {last !== null && last === level && (
        <motion.div
          key={last}
          className="level-title"
          aria-hidden="true"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, y: -14 }}
          transition={{ duration: 0.3 }}
        >
          <motion.b
            initial={{ y: 40, scale: 0.6 }}
            animate={{ y: 0, scale: 1 }}
            transition={{ type: 'spring', stiffness: 320, damping: 20 }}
          >
            {last || 'L'}
          </motion.b>
          <motion.span
            initial={{ x: -30, clipPath: 'inset(0 100% 0 0)' }}
            animate={{ x: 0, clipPath: 'inset(0 0% 0 0)' }}
            transition={{ duration: 0.45, delay: 0.1, ease: [0.2, 0.8, 0.2, 1] }}
          >
            {name}
          </motion.span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
