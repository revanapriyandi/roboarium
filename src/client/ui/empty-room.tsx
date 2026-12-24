import { useLanguage } from '../i18n/language.tsx';

export function EmptyRoom() {
  const { t } = useLanguage();
  return (
    <section className="empty-room">
      <h2>{t('empty.title')}</h2>
      <p>{t('empty.text')}</p>
    </section>
  );
}
