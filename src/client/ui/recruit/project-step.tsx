import { KINDS, type NewProject, type ProjectKind } from '../../../shared/team.ts';
import { useLanguage } from '../../i18n/language.tsx';
import { Icon } from '../icon.tsx';
import type { IconName } from '../icon-shapes.ts';
import { Select } from '../select.tsx';

const ICONS: Record<ProjectKind, IconName> = {
  web: 'web',
  api: 'serve',
  app: 'screen',
  data: 'files',
  tool: 'run',
  other: 'plus',
};

interface Props {
  draft: NewProject;
  places: string[];
  onChange: (change: Partial<NewProject>) => void;
}

export function ProjectStep({ draft, places, onChange }: Props) {
  const { t } = useLanguage();
  return (
    <>
      <label className="field">
        <span>{t('new.name')}</span>
        <input
          value={draft.name}
          maxLength={60}
          autoFocus
          onChange={({ target }) => onChange({ name: target.value })}
        />
      </label>
      <fieldset className="kinds">
        <legend>{t('new.kind')}</legend>
        {KINDS.map((kind) => (
          <button
            key={kind}
            type="button"
            aria-pressed={draft.kind === kind}
            onClick={() => onChange({ kind })}
          >
            <Icon name={ICONS[kind]} size={22} />
            {t(`kind.${kind}`)}
          </button>
        ))}
      </fieldset>
      <label className="field">
        <span>{t('new.goal')}</span>
        <textarea
          rows={4}
          value={draft.goal}
          onChange={({ target }) => onChange({ goal: target.value })}
        />
      </label>
      <Select
        label={t('new.place')}
        value={draft.place}
        choices={places.map((place) => ({ value: place, label: place }))}
        onChange={(place) => onChange({ place })}
      />
    </>
  );
}
