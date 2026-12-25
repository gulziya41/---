import type { CSSProperties } from 'react';
import { MapPin } from 'lucide-react';
import { CountryWeather, Language } from '../types/meditation';
import { describeWeather, formatDegrees } from '../utils/weather';

interface WeatherTickerProps {
  language: Language;
  data: CountryWeather | null;
}

const SECONDS_PER_CITY = 6;
const MIN_ITEMS = 8;

export function WeatherTicker({ language, data }: WeatherTickerProps) {
  // Small countries have few cities: repeat them so the strip has no long gaps
  const repeats = data ? Math.ceil(MIN_ITEMS / data.cities.length) : 0;

  const renderCities = (repeat: number) =>
    data?.cities.map((city) => {
      const { text, Icon } = describeWeather(city.code, city.isDay, language);
      return (
        <li key={`${repeat}-${city.id}`} aria-hidden={repeat > 0} className="flex items-center gap-2 whitespace-nowrap px-5">
          <Icon className="h-4 w-4 shrink-0 text-[#19543E] dark:text-[#6DB894]" aria-hidden="true" />
          <span className="font-medium text-[#122019] dark:text-[#ECF2EC]">{city.name}</span>
          <span className="tabular-nums font-semibold text-[#19543E] dark:text-[#6DB894]">
            {formatDegrees(city.temperature)}
          </span>
          <span>{text}</span>
        </li>
      );
    });

  const cities = Array.from({ length: repeats }, (_, i) => renderCities(i));
  const listClass = 'flex min-w-[50%] shrink-0 items-center justify-around';

  // The strip keeps its height while loading so the page does not jump
  return (
    <div className="flex h-9 items-center border-t border-[#CFDAD0] dark:border-[#22342C] text-xs text-[#46594E] dark:text-[#94AA9D]">
      {data && (
        <>
          <a
            href="#weather"
            className="flex h-full shrink-0 items-center gap-1.5 border-r border-[#CFDAD0] dark:border-[#22342C] px-4 font-semibold text-[#19543E] dark:text-[#6DB894]"
          >
            <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
            {data.countryName}
          </a>
          <div className="weather-ticker min-w-0 flex-1 overflow-hidden">
            <div
              className="weather-ticker-track"
              style={{ '--ticker-duration': `${repeats * data.cities.length * SECONDS_PER_CITY}s` } as CSSProperties}
            >
              <ul className={listClass}>{cities}</ul>
              <ul className={`${listClass} weather-ticker-copy`} aria-hidden="true">
                {cities}
              </ul>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
