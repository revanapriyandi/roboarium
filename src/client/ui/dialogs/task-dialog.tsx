import { type FormEvent, useState } from 'react';

import type { Room, Tool } from '../../../shared/types.ts';
import { api, type Mode } from '../../data/api.ts';
import { useAccount } from '../../data/use-account.ts';
import { useAction } from '../../data/use-action.ts';
import { toolName } from '../../i18n/format.ts';
import { useLanguage } from '../../i18n/language.tsx';
import { AccountSelect } from '../account-select.tsx';
import { ModeSelect } from '../mode-select.tsx';
import { Select } from '../select.tsx';
import { Dialog } from './dialog.tsx';

interface Props {
  room: Room;
  project: string;
  onClose: () => void;
  onStarted: (id: string) => void;
}

export function TaskDialog({ room, project, onClose, onStarted }: Props) {
  const { t } = useLanguage();
  const { isBusy, error, run } = useAction();
  const { projects, starters } = room;
  const [tool, setTool] = useState<Tool | undefined>(starters[0]);
  const [cwd, setCwd] = useState(project || projects[0]?.path);
  const { ready, account, setAccount } = useAccount(room.accounts, tool);
  const [mode, setMode] = useState<Mode>('edit');
  const [text, setText] = useState('');

  if (!tool || !cwd) {
    return (
      <Dialog title={t('task.title')} onClose={onClose}>
        <p>{t(tool ? 'task.noProject' : 'task.noTool')}</p>
      </Dialog>
    );
  }
  const start = async (event: FormEvent): Promise<void> => {
    event.preventDefault();
    const started = await run(() => api.start({ tool, cwd, text, mode, account }));
    if (started) onStarted(started.id);
  };
  return (
    <Dialog title={t('task.title')} onClose={onClose}>
      <form onSubmit={(event) => void start(event)}>
        <label className="field">
          <span>{t('task.text')}</span>
          <textarea
            rows={5}
            value={text}
            onChange={({ target }) => setText(target.value)}
            required
            autoFocus
          />
        </label>
        <div className="fields">
          <Select
            label={t('bar.project')}
            value={cwd}
            choices={projects.map(({ path, name }) => ({ value: path, label: name }))}
            onChange={setCwd}
          />
          <Select
            label={t('task.tool')}
            value={tool}
            choices={starters.map((one) => ({ value: one, label: toolName(one, t) }))}
            onChange={setTool}
          />
          <ModeSelect value={mode} onChange={setMode} />
          <AccountSelect accounts={ready} value={account} onChange={setAccount} />
        </div>
        {error && <p role="alert">{error}</p>}
        <button className="button primary" disabled={isBusy || !text.trim()}>
          {t('task.start')}
        </button>
      </form>
    </Dialog>
  );
}
