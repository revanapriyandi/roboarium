import type { Account } from '../../shared/types.ts';
import { useLanguage } from '../i18n/language.tsx';

interface Props {
  accounts: Account[];
  value: string;
  onChange: (id: string) => void;
}

/** Only worth a question when there is more than one account to choose from. */
export function AccountSelect({ accounts, value, onChange }: Props) {
  const { t } = useLanguage();
  if (accounts.length < 2) return null;
  return (
    <label className="field">
      <span>{t('message.account')}</span>
      <select value={value} onChange={({ target }) => onChange(target.value)}>
        {accounts.map(({ id, name, plan }) => (
          <option key={id} value={id}>
            {plan ? `${name} (${plan})` : name}
          </option>
        ))}
      </select>
    </label>
  );
}
