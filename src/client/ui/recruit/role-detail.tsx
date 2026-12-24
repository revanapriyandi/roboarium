import { motion } from 'motion/react';

import type { Role } from '../../../shared/team.ts';
import { useLanguage } from '../../i18n/language.tsx';
import { Icon } from '../icon.tsx';
import { Portrait } from '../portrait.tsx';
import { lookId, ROLE_ICONS } from './role-card.tsx';

const READERS: Role[] = ['security', 'reviewer'];

interface Props {
  role: Role;
  isIn: boolean;
  isFull: boolean;
  onToggle: () => void;
  onBack: () => void;
}

/** One agent up close, before it is recruited. */
export function RoleDetail({ role, isIn, isFull, onToggle, onBack }: Props) {
  const { t, roles } = useLanguage();
  const { name, short, does } = roles[role];
  const isReader = READERS.includes(role);
  return (
    <motion.div
      className="role-detail"
      initial={{ opacity: 0, x: 40 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ type: 'spring', stiffness: 320, damping: 30 }}
    >
      <div className="role-hero">
        <Portrait id={lookId(role)} isLead={role === 'architect'} size={104} />
        <div>
          <h3>{name}</h3>
          <p>{short}</p>
          <span className="chip">
            <Icon name={isReader ? 'look' : 'edit'} size={13} />
            {t(isReader ? 'team.reads' : 'team.writes')}
          </span>
        </div>
        <Icon name={ROLE_ICONS[role]} size={30} />
      </div>
      <ul className="role-does">
        {does.map((line) => (
          <li key={line}>
            <Icon name="check" size={16} />
            {line}
          </li>
        ))}
      </ul>
      <div className="row">
        <button type="button" className="button" onClick={onBack}>
          {t('team.back')}
        </button>
        <button
          type="button"
          className="button primary"
          disabled={isFull && !isIn}
          onClick={onToggle}
        >
          {t(isIn ? 'team.remove' : 'team.add')}
        </button>
      </div>
    </motion.div>
  );
}
