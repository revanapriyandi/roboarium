import { type FormEvent, useState } from 'react';

import type { Room, Tool } from '../../../shared/types.ts';
import { api, type Mode } from '../../data/api.ts';
import { useAction } from '../../data/use-action.ts';
import { toolName } from '../../i18n/format.ts';
import { useLanguage } from '../../i18n/language.tsx';
import { AccountSelect } from '../account-select.tsx';
import { ModeSelect } from '../mode-select.tsx';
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
  const ready = room.accounts.filter(({ isReady }) => isReady);
  const [tool, setTool] = useState<Tool | undefined>(starters[0]);
  const [cwd, setCwd] = useState(project || projects[0]?.path);
  const [account, setAccount] = useState(ready[0]?.id ?? '');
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
    const about = { tool, cwd, text, mode, account: tool === 'claude' ? account : undefined };
    const started = await run(() => api.start(about));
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
          <label className="field">
            <span>{t('bar.project')}</span>
            <select value={cwd} onChange={({ target }) => setCwd(target.value)}>
              {projects.map(({ path, name }) => (
                <option key={path} value={path}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>{t('task.tool')}</span>
            <select value={tool} onChange={({ target }) => setTool(target.value as Tool)}>
              {starters.map((one) => (
                <option key={one} value={one}>
                  {toolName(one, t)}
                </option>
              ))}
            </select>
          </label>
          <ModeSelect value={mode} onChange={setMode} />
          {tool === 'claude' && (
            <AccountSelect accounts={ready} value={account} onChange={setAccount} />
          )}
        </div>
        {error && <p role="alert">{error}</p>}
        <button className="button primary" disabled={isBusy || !text.trim()}>
          {t('task.start')}
        </button>
      </form>
    </Dialog>
  );
}
