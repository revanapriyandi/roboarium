import type { Forecast, Room } from '../../shared/types.ts';
import { isRelay } from '../data/watch.ts';
import { useLanguage } from '../i18n/language.tsx';
import type { DialogName } from './dialogs/dialogs.tsx';
import { FullscreenButton } from './fullscreen-button.tsx';
import { Icon } from './icon.tsx';
import { IconButton } from './icon-button.tsx';
import { Menu, MenuItem } from './menu.tsx';
import { Select } from './select.tsx';
import type { ViewName } from '../scene/options.ts';
import { WeatherChip } from './weather-chip.tsx';

const VIEWS = { body: 'walk', eyes: 'eye', air: 'fly' } as const;

interface Props {
  room: Room;
  forecast: Forecast | undefined;
  project: string;
  isDark: boolean;
  view: ViewName;
  onProject: (path: string) => void;
  onTheme: () => void;
  onView: () => void;
  onOpen: (dialog: DialogName) => void;
  isLoud: boolean;
  onSound: () => void;
}

export function TopBar(props: Props) {
  const { room, project, isDark, view, onProject, onTheme, onView, onOpen, isLoud, onSound } =
    props;
  const { t, notices, toggle } = useLanguage();
  const { projects, isConnected, isDemo } = room;
  return (
    <header className="top-bar">
      <div className="brand">
        <img src="/favicon.svg" alt="" width="26" height="26" />
        <h1>Roboarium</h1>
        {projects.length > 1 && (
          <Select
            isBare
            label={t('bar.project')}
            value={project}
            choices={[
              { value: '', label: t('bar.allProjects') },
              ...projects.map(({ path, name }) => ({ value: path, label: name })),
            ]}
            onChange={onProject}
          />
        )}
        {isRelay && <span className="chip is-watching">{t('watch.only')}</span>}
        {isDemo && !isRelay && (
          <span className="chip" title={t('bar.demo')}>
            Demo
          </span>
        )}
      </div>
      <nav className="tools" aria-label="Roboarium">
        <IconButton icon="home" label={t('bar.home')} onClick={() => onProject(project)} />
        <IconButton
          icon={VIEWS[view]}
          label={`${t('bar.view')}: ${t(`view.${view}`)}`}
          className="with-label"
          onClick={onView}
        >
          {t(`view.${view}`)}
        </IconButton>
        <Menu>
          {room.building && (
            <MenuItem
              icon="card"
              label={t('bar.access')}
              shortcut="K"
              onClick={() => onOpen('access')}
            />
          )}
          <MenuItem icon="smile" label={t('profile.title')} onClick={() => onOpen('me')} />
          {!isRelay && (
            <>
              <MenuItem
                icon={isConnected ? 'plug' : 'unplug'}
                label={t('bar.connect')}
                onClick={() => onOpen('connect')}
              />
              <MenuItem
                icon="account"
                label={t('bar.accounts')}
                onClick={() => onOpen('accounts')}
              />
            </>
          )}
          <FullscreenButton />
          <MenuItem
            icon={isDark ? 'sun' : 'moon'}
            label={t(isDark ? 'bar.light' : 'bar.dark')}
            shortcut="T"
            onClick={onTheme}
          />
          <MenuItem
            icon={isLoud ? 'mute' : 'sound'}
            label={t(isLoud ? 'bar.mute' : 'bar.sound')}
            shortcut="M"
            onClick={onSound}
          />
          <MenuItem icon="language" label={t('bar.language')} onClick={toggle} />
          <MenuItem
            icon="settings"
            label={t('comfort.title')}
            shortcut="O"
            onClick={() => onOpen('comfort')}
          />
          <MenuItem
            icon="help"
            label={t('keys.title')}
            shortcut="?"
            onClick={() => onOpen('keys')}
          />
          <a className="menu-item" href="/privacy" target="_blank">
            <Icon name="lock" />
            <span>{notices.privacy.title}</span>
          </a>
        </Menu>
      </nav>
      <WeatherChip forecast={props.forecast} isDark={isDark} />
    </header>
  );
}
