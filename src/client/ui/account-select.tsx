import type { Account } from '../../shared/types.ts';
import { useLanguage } from '../i18n/language.tsx';
import { Select } from './select.tsx';

interface Props {
  accounts: Account[];
  value: string | undefined;
  onChange: (id: string) => void;
}

/** Only worth a question when there is more than one account to choose from. */
export function AccountSelect({ accounts, value, onChange }: Props) {
  const { t } = useLanguage();
  if (accounts.length < 2 || !value) return null;
  return (
    <Select
      label={t('message.account')}
      value={value}
      choices={accounts.map(({ id, name, plan }) => ({
        value: id,
        label: plan ? `${name} (${plan})` : name,
      }))}
      onChange={onChange}
    />
  );
}
