import type { Mode } from '../data/api.ts';
import { useLanguage } from '../i18n/language.tsx';

export function ModeSelect({ value, onChange }: { value: Mode; onChange: (mode: Mode) => void }) {
  const { t } = useLanguage();
  return (
    <label className="field">
      <span>{t('mode.label')}</span>
      <select value={value} onChange={({ target }) => onChange(target.value as Mode)}>
        <option value="edit">{t('mode.edit')}</option>
        <option value="look">{t('mode.look')}</option>
      </select>
    </label>
  );
}
