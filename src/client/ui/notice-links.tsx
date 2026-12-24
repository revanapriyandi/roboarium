import { useLanguage } from '../i18n/language.tsx';

/** Next to what somebody agrees to. In a tab of their own, so that nothing here is lost. */
export function NoticeLinks() {
  const { t, notices } = useLanguage();
  return (
    <span className="notice-links">
      <a href="/privacy" target="_blank">
        {notices.privacy.title}
      </a>
      <a href="/terms" target="_blank">
        {notices.terms.title}
      </a>
      <span className="unseen">{t('notice.newTab')}</span>
    </span>
  );
}
