import type { Forecast } from '../../shared/types.ts';
import { useLanguage } from '../i18n/language.tsx';
import { weatherAt } from '../scene/world/weather.ts';
import { Icon } from './icon.tsx';

/** The weather outside, and who measured it. BMKG asks to be named wherever its data is shown. */
export function WeatherChip({ forecast, isDark }: { forecast?: Forecast; isDark: boolean }) {
  const { t } = useLanguage();
  if (!forecast) return null;
  const { source, place, hours } = forecast;
  const now = Date.now();
  const { clouds, rain } = weatherAt(now, forecast);
  const { degrees } = hours.reduce((a, b) => (Math.abs(b.at - now) < Math.abs(a.at - now) ? b : a));
  const kind = rain > 0.08 ? 'rain' : clouds > 0.5 ? 'cloud' : isDark ? 'moon' : 'sun';
  const name = t(kind === 'rain' ? 'sky.rain' : kind === 'cloud' ? 'sky.clouds' : 'sky.clear');
  return (
    <p className="weather" title={t('sky.source', { source, place })}>
      <Icon name={kind} size={16} />
      <strong>{Math.round(degrees)}°</strong>
      <span>
        {name}, {place} · {source}
      </span>
    </p>
  );
}
