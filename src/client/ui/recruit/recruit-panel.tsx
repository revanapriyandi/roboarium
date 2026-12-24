import { motion } from 'motion/react';
import { useEffect, useState } from 'react';

import {
  ADVICE,
  folderName,
  MOST,
  type NewProject,
  type Role,
  ROLES,
} from '../../../shared/team.ts';
import type { Room, Tool } from '../../../shared/types.ts';
import { api } from '../../data/api.ts';
import { useAccount } from '../../data/use-account.ts';
import { useAction } from '../../data/use-action.ts';
import { toolName } from '../../i18n/format.ts';
import { useLanguage } from '../../i18n/language.tsx';
import type { Meeting } from '../../scene/meeting.ts';
import { AccountSelect } from '../account-select.tsx';
import { IconButton } from '../icon-button.tsx';
import { Portrait } from '../portrait.tsx';
import { Select } from '../select.tsx';
import { ProjectStep } from './project-step.tsx';
import { lookId, RoleCard } from './role-card.tsx';
import { RoleDetail } from './role-detail.tsx';

const STEPS = ['new.step.project', 'new.step.team', 'new.step.start'] as const;

interface Props {
  room: Room;
  /** What the meeting room shows: the name, and who sits at the table. */
  onMeeting: (meeting: Meeting) => void;
  onClose: () => void;
  onStarted: (id: string) => void;
}

/** A new project, from its name to the team that begins with it. */
export function RecruitPanel({ room, onMeeting, onClose, onStarted }: Props) {
  const { t, roles } = useLanguage();
  const { isBusy, error, run } = useAction();
  const { places = [], starters, accounts } = room;
  const [step, setStep] = useState(0);
  const [opened, setOpened] = useState<Role | null>(null);
  const [tool, setTool] = useState<Tool | undefined>(starters[0]);
  const { ready, account, setAccount } = useAccount(accounts, tool);
  const [draft, setDraft] = useState<NewProject>({
    name: '',
    place: places[0] ?? '',
    kind: 'web',
    goal: '',
    team: ADVICE.web,
  });
  const { name, team, kind, goal } = draft;
  const isFull = team.length >= MOST;
  const canGoOn = folderName(name) !== null && goal.trim() !== '' && draft.place !== '';

  useEffect(() => {
    // Nobody comes to the table before there is something to talk about.
    onMeeting({ title: name.trim(), team: step ? team.map(lookId) : [] });
  }, [onMeeting, name, team, step]);

  // Another kind of project needs another team, as long as nobody chose one by hand.
  const change = (part: Partial<NewProject>): void =>
    setDraft((was) => ({ ...was, ...part, ...(part.kind && { team: ADVICE[part.kind] }) }));
  const toggle = (role: Role): void =>
    change({ team: team.includes(role) ? team.filter((one) => one !== role) : [...team, role] });
  const start = async (): Promise<void> => {
    if (!tool) return;
    const started = await run(() => api.newProject({ ...draft, tool, account }));
    if (started) onStarted(started.id);
  };

  return (
    <motion.aside
      className="panel recruit"
      aria-label={t('new.title')}
      initial={{ opacity: 0, x: 60 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 60 }}
      transition={{ type: 'spring', stiffness: 260, damping: 28 }}
      onKeyDown={({ key }) => key === 'Escape' && onClose()}
    >
      <header className="panel-head">
        <div>
          <h2>{t('new.title')}</h2>
          <ol className="steps">
            {STEPS.map((label, i) => (
              <li key={label} aria-current={i === step ? 'step' : undefined}>
                <button
                  type="button"
                  disabled={i > step && !canGoOn}
                  onClick={() => {
                    setStep(i);
                    setOpened(null);
                  }}
                >
                  {t(label)}
                </button>
              </li>
            ))}
          </ol>
        </div>
        <IconButton icon="close" label={t('panel.close')} onClick={onClose} />
      </header>
      <div className="panel-body" key={`${step}/${opened}`}>
        {step === 0 && <ProjectStep draft={draft} places={places} onChange={change} />}
        {step === 1 && opened && (
          <RoleDetail
            role={opened}
            isIn={team.includes(opened)}
            isFull={isFull}
            onToggle={() => toggle(opened)}
            onBack={() => setOpened(null)}
          />
        )}
        {step === 1 && !opened && (
          <>
            <p>{t('team.advice', { count: team.length, most: MOST })}</p>
            <ul className="roles">
              {[...ROLES]
                .sort((a, b) => Number(ADVICE[kind].includes(b)) - Number(ADVICE[kind].includes(a)))
                .map((role) => (
                  <RoleCard
                    key={role}
                    role={role}
                    isIn={team.includes(role)}
                    isAdvised={ADVICE[kind].includes(role)}
                    isFull={isFull}
                    onToggle={() => toggle(role)}
                    onOpen={() => setOpened(role)}
                  />
                ))}
            </ul>
          </>
        )}
        {step === 2 && (
          <>
            <ul className="team">
              {team.map((role) => (
                <li key={role}>
                  <Portrait id={lookId(role)} isLead={role === 'architect'} size={44} />
                  {roles[role].name}
                </li>
              ))}
            </ul>
            <p className="new-path">{`${draft.place}/${folderName(name) ?? ''}`}</p>
            {tool ? (
              <Select
                label={t('task.tool')}
                value={tool}
                choices={starters.map((one) => ({ value: one, label: toolName(one, t) }))}
                onChange={setTool}
              />
            ) : (
              <p>{t('task.noTool')}</p>
            )}
            <AccountSelect accounts={ready} value={account} onChange={setAccount} />
            <p className="hint">{t('new.what')}</p>
          </>
        )}
        {error && <p role="alert">{error}</p>}
      </div>
      {!opened && (
        <footer className="recruit-foot">
          {step < 2 ? (
            <button
              type="button"
              className="button primary"
              disabled={!canGoOn}
              onClick={() => setStep(step + 1)}
            >
              {t(step ? 'new.toStart' : 'new.toTeam')}
            </button>
          ) : (
            <button
              type="button"
              className="button primary"
              disabled={isBusy || !tool || !canGoOn}
              onClick={() => void start()}
            >
              {t('new.start')}
            </button>
          )}
        </footer>
      )}
    </motion.aside>
  );
}
