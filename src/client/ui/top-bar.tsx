import type { Room } from '../../shared/types.ts';
import { isRelay } from '../data/watch.ts';
import { useLanguage } from '../i18n/language.tsx';
import { FullscreenButton } from './fullscreen-button.tsx';
import { IconButton } from './icon-button.tsx';

export type DialogName = 'task' | 'connect' | 'accounts';

interface Props {
  room: Room;
  project: string;
  isDark: boolean;
  isWalking: boolean;
  onProject: (path: string) => void;
  onTheme: () => void;
  onWalk: () => void;
  onOpen: (dialog: DialogName) => void;
}

export function TopBar(props: Props) {
  const { room, project, isDark, isWalking, onProject, onTheme, onWalk, onOpen } = props;
  const { t, toggle } = useLanguage();
  const { projects, isConnected, isDemo } = room;
  return (
    <header className="top-bar">
      <div className="brand">
        <img src="/favicon.svg" alt="" width="28" height="28" />
        <h1>Roboarium</h1>
        {projects.length > 1 && (
          <select
            aria-label={t('bar.project')}
            value={project}
            onChange={({ target }) => onProject(target.value)}
          >
            <option value="">{t('bar.allProjects')}</option>
            {projects.map(({ path, name }) => (
              <option key={path} value={path}>
                {name}
              </option>
            ))}
          </select>
        )}
        {isRelay && <span className="demo-note">{t('watch.only')}</span>}
        {isDemo && !isRelay && <span className="demo-note">{t('bar.demo')}</span>}
      </div>
      <nav className="tools" aria-label="Roboarium">
        <IconButton icon="home" label={t('bar.home')} onClick={() => onProject(project)} />
        <IconButton icon="walk" label={t('bar.walk')} aria-pressed={isWalking} onClick={onWalk} />
        <FullscreenButton />
        {!isRelay && (
          <>
            <IconButton
              icon={isConnected ? 'plug' : 'unplug'}
              label={t('bar.connect')}
              onClick={() => onOpen('connect')}
            />
            <IconButton
              icon="account"
              label={t('bar.accounts')}
              onClick={() => onOpen('accounts')}
            />
          </>
        )}
        <IconButton icon="language" label={t('bar.language')} onClick={toggle} />
        <IconButton
          icon={isDark ? 'sun' : 'moon'}
          label={t(isDark ? 'bar.light' : 'bar.dark')}
          onClick={onTheme}
        />
      </nav>
    </header>
  );
}
