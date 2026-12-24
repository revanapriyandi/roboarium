import { useLanguage } from '../i18n/language.tsx';

/** The start page of a relay, for those who came without a link. */
export function WatchStart() {
  const { t } = useLanguage();
  return (
    <section className="empty-room">
      <h2>{t('watch.title')}</h2>
      <p>{t('watch.text')}</p>
      <pre>{`npx roboarium connect --relay ${location.origin}`}</pre>
      <p>{t('watch.private')}</p>
    </section>
  );
}
