import type { Mode } from '../data/api.ts';
import { useLanguage } from '../i18n/language.tsx';
import { Select } from './select.tsx';

export function ModeSelect({ value, onChange }: { value: Mode; onChange: (mode: Mode) => void }) {
  const { t } = useLanguage();
  return (
    <Select
      label={t('mode.label')}
      value={value}
      choices={[
        { value: 'edit', label: t('mode.edit') },
        { value: 'look', label: t('mode.look') },
      ]}
      onChange={onChange}
    />
  );
}
