import { useLanguage } from '../i18n/language.tsx';

/** Outside a building, until its owner lets this device in. */
export function Door({ code }: { code: string }) {
  const { t } = useLanguage();
  return (
    <section className="empty-room" role="status">
      <h2>{t('door.title')}</h2>
      <p>{t('door.text')}</p>
      <strong className="door-code">{code}</strong>
    </section>
  );
}
