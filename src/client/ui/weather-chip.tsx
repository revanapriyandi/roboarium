import type { Forecast, SkyKind } from '../../shared/types.ts';
import { useLanguage } from '../i18n/language.tsx';
import { Icon } from './icon.tsx';
import type { IconName } from './icon-shapes.ts';

const ICONS: Record<SkyKind, IconName> = {
  clear: 'sun',
  partly: 'partly',
  cloudy: 'cloud',
  haze: 'fog',
  fog: 'fog',
  drizzle: 'rain',
  rain: 'rain',
  downpour: 'rain',
  shower: 'rain',
  storm: 'storm',
};
const AT_NIGHT = { sun: 'moon', partly: 'evening' } as const;

/** The weather outside, and who measured it. BMKG asks to be named wherever its data is shown. */
export function WeatherChip({ forecast, isDark }: { forecast?: Forecast; isDark: boolean }) {
  const { t } = useLanguage();
  if (!forecast) return null;
  const { source, place, hours } = forecast;
  const now = Date.now();
  // The hour that is closest counts for the words. The sky turns slowly from one to the next.
  const hour = hours.reduce((a, b) => (Math.abs(b.at - now) < Math.abs(a.at - now) ? b : a));
  const icon = ICONS[hour.kind];
  return (
    <p className="weather" title={t('sky.source', { source, place })}>
      <Icon
        name={isDark && icon in AT_NIGHT ? AT_NIGHT[icon as keyof typeof AT_NIGHT] : icon}
        size={16}
      />
      <strong>{Math.round(hour.degrees)}°</strong>
      <span>
        {t(`sky.${hour.kind}`)}, {place} · {source}
      </span>
    </p>
  );
}
