import { type Role } from '../../../shared/team.ts';
import { useLanguage } from '../../i18n/language.tsx';
import { Icon } from '../icon.tsx';
import type { IconName } from '../icon-shapes.ts';
import { Portrait } from '../portrait.tsx';

export const ROLE_ICONS: Record<Role, IconName> = {
  architect: 'plan',
  frontend: 'screen',
  backend: 'serve',
  mobile: 'tool',
  designer: 'edit',
  database: 'files',
  tester: 'test',
  security: 'lock',
  devops: 'build',
  writer: 'read',
  data: 'search',
  reviewer: 'look',
};
/** The same robot on the card, at the table, and in the room. */
export const lookId = (role: Role): string => `role:${role}`;

interface Props {
  role: Role;
  isIn: boolean;
  isAdvised: boolean;
  isFull: boolean;
  onToggle: () => void;
  onOpen: () => void;
}

export function RoleCard({ role, isIn, isAdvised, isFull, onToggle, onOpen }: Props) {
  const { t, roles } = useLanguage();
  const { name, short } = roles[role];
  return (
    <li className="role-card" data-in={isIn || undefined}>
      <button type="button" className="role-open" onClick={onOpen}>
        <Portrait id={lookId(role)} isLead={role === 'architect'} size={46} />
        <strong>
          {name}
          {isAdvised && <Icon name="done" size={14} />}
        </strong>
        <small>{short}</small>
      </button>
      <button
        type="button"
        className="role-add"
        aria-pressed={isIn}
        aria-label={`${t(isIn ? 'team.remove' : 'team.add')}: ${name}`}
        disabled={isFull && !isIn}
        onClick={onToggle}
      >
        <Icon name={isIn ? 'check' : 'plus'} />
      </button>
    </li>
  );
}
