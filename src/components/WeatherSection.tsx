import { useCallback, useEffect, useRef, useState } from 'react';
import { Compass, Droplets, MapPin, RefreshCw, Thermometer, Wind } from 'lucide-react';
import { ItelgiAvatar } from './ItelgiAvatar';
import { CountryWeather, CustomLanguagePack, Language, WeatherApiResponse } from '../types/meditation';
import { getCopy } from '../utils/i18n';
import { describeWeather, formatDegrees } from '../utils/weather';

interface WeatherSectionProps {
  language: Language;
  customPacks: CustomLanguagePack[];
  countryWeather: CountryWeather | null;
}

const LOCALES: Record<string, string> = { ru: 'ru-RU', zh: 'zh-CN' };
// Browsers often ship no Kyrgyz date names and fall back to another language
const KY_WEEKDAYS = ['жек', 'дүй', 'шейш', 'шарш', 'бейш', 'жума', 'ишм'];

function formatForecastDate(isoDate: string, lang: Language): string {
  const [year, month, day] = isoDate.split('-').map(Number);
  if (lang === 'ky') {
    const weekday = KY_WEEKDAYS[new Date(year, month - 1, day).getDay()];
    return `${weekday}, ${String(day).padStart(2, '0')}.${String(month).padStart(2, '0')}`;
  }
  return new Intl.DateTimeFormat(LOCALES[lang] ?? 'en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  }).format(new Date(year, month - 1, day));
}

const chipClass = (active: boolean) =>
  `inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
    active
      ? 'border-[#19543E] bg-[#19543E] text-white dark:border-[#6DB894] dark:bg-[#6DB894] dark:text-[#0B1310]'
      : 'border-[#CFDAD0] bg-[#F1F5F0] text-[#46594E] hover:text-[#122019] dark:border-[#22342C] dark:bg-[#121D19] dark:text-[#94AA9D] dark:hover:text-[#ECF2EC]'
  }`;

const actionClass =
  'inline-flex items-center gap-2 rounded-lg border border-[#CFDAD0] dark:border-[#22342C] bg-[#F1F5F0] dark:bg-[#121D19] px-3.5 py-2 text-xs font-medium text-[#122019] dark:text-[#ECF2EC] hover:border-[#19543E] dark:hover:border-[#6DB894] transition-colors disabled:opacity-60';

export function WeatherSection({ language, customPacks, countryWeather }: WeatherSectionProps) {
  const copy = getCopy(language, customPacks);
  const [selectedCityId, setSelectedCityId] = useState<number | null>(null);
  const [customCoords, setCustomCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [useCustom, setUseCustom] = useState(false);
  const [weather, setWeather] = useState<WeatherApiResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);
  const [locationNotice, setLocationNotice] = useState<string | null>(null);
  const latestRequest = useRef(0);

  const cities = countryWeather?.cities ?? [];
  const activeCity = cities.find((c) => c.id === selectedCityId) ?? cities[0];
  const customActive = useCustom && customCoords !== null;
  const active = customActive ? customCoords : activeCity;
  const activeLabel = customActive
    ? `${customCoords.lat.toFixed(2)}, ${customCoords.lng.toFixed(2)}`
    : activeCity?.name;
  const lat = active?.lat;
  const lng = active?.lng;

  const fetchWeather = useCallback(
    async (refresh: boolean) => {
      if (lat === undefined || lng === undefined) return;
      const request = ++latestRequest.current;
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams({
          lat: lat.toFixed(4),
          lng: lng.toFixed(4),
          ...(refresh ? { refresh: '1' } : {}),
        });
        const res = await fetch(`/api/weather?${params}`);
        if (!res.ok) throw new Error(String(res.status));
        const data = (await res.json()) as WeatherApiResponse;
        if (request === latestRequest.current) setWeather(data);
      } catch {
        if (request === latestRequest.current) {
          setWeather(null);
          setError(copy.weatherError);
        }
      } finally {
        if (request === latestRequest.current) setLoading(false);
      }
    },
    [lat, lng, copy.weatherError]
  );

  useEffect(() => {
    void fetchWeather(false);
  }, [fetchWeather]);

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) {
      setLocationNotice(copy.weatherLocationDenied);
      return;
    }
    setLocating(true);
    setLocationNotice(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCustomCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setUseCustom(true);
        setLocating(false);
      },
      () => {
        setLocationNotice(copy.weatherLocationDenied);
        setLocating(false);
      },
      { timeout: 10000 }
    );
  };

  const now = weather ? describeWeather(weather.current.code, weather.current.isDay, language) : null;
  const details = weather
    ? [
        { Icon: Thermometer, label: copy.weatherFeelsLike, value: `${formatDegrees(weather.current.feelsLike)}C` },
        { Icon: Droplets, label: copy.weatherHumidity, value: `${weather.current.humidity}%` },
        { Icon: Wind, label: copy.weatherWind, value: `${Math.round(weather.current.windSpeed)} km/h` },
      ]
    : [];

  return (
    <section
      id="weather"
      className="scroll-mt-28 border-t border-[#CFDAD0] dark:border-[#22342C] bg-[#FAFBF9] dark:bg-[#0E1814] py-20"
    >
      <div className="mx-auto max-w-6xl px-6">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-2xl">
            <div className="mb-3 flex items-center gap-2.5 text-xs font-medium tracking-wider uppercase text-[#19543E] dark:text-[#6DB894]">
              <ItelgiAvatar size="xs" alt={copy.companionName} />
              <span>{countryWeather?.countryName ?? copy.weatherLoading}</span>
            </div>
            <h2 className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight text-[#122019] dark:text-[#ECF2EC]">
              {copy.weatherTitle}
            </h2>
            <p className="mt-3 text-sm sm:text-base leading-relaxed text-[#46594E] dark:text-[#94AA9D]">
              {copy.weatherLead}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button type="button" onClick={handleUseMyLocation} disabled={locating} className={actionClass}>
              <Compass className="h-3.5 w-3.5 text-[#19543E] dark:text-[#6DB894]" />
              <span>{locating ? copy.weatherLocating : copy.weatherUseLocation}</span>
            </button>
            <button type="button" onClick={() => void fetchWeather(true)} disabled={loading} className={actionClass}>
              <RefreshCw className={`h-3.5 w-3.5 text-[#19543E] dark:text-[#6DB894] ${loading ? 'animate-spin' : ''}`} />
              <span>{copy.weatherRefresh}</span>
            </button>
          </div>
        </div>

        <div className="mb-6 flex flex-wrap items-center gap-2">
          {cities.map((city) => (
            <button
              key={city.id}
              type="button"
              onClick={() => {
                setLocationNotice(null);
                setUseCustom(false);
                setSelectedCityId(city.id);
              }}
              className={chipClass(!customActive && city.id === activeCity?.id)}
            >
              <MapPin className="h-3 w-3" />
              <span>{city.name}</span>
            </button>
          ))}
          {customCoords && (
            <button type="button" onClick={() => setUseCustom(true)} className={chipClass(customActive)}>
              <Compass className="h-3 w-3" />
              <span>{`${customCoords.lat.toFixed(2)}, ${customCoords.lng.toFixed(2)}`}</span>
            </button>
          )}
        </div>

        {locationNotice && <p className="mb-4 text-xs text-[#8E5B1E] dark:text-[#E2B576]">{locationNotice}</p>}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-xl border border-[#CFDAD0] dark:border-[#22342C] bg-[#F1F5F0] dark:bg-[#121D19] p-5 sm:p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-xs font-medium text-[#46594E] dark:text-[#94AA9D]">
                  <MapPin className="h-3.5 w-3.5 text-[#19543E] dark:text-[#6DB894]" />
                  <span>{activeLabel ?? '—'}</span>
                </div>
                {error ? (
                  <p className="mt-4 text-sm text-[#7E3A2F] dark:text-[#E39A8E]">{error}</p>
                ) : weather && now ? (
                  <>
                    <div className="mt-2 font-serif text-5xl font-semibold tracking-tight text-[#122019] dark:text-[#ECF2EC]">
                      {formatDegrees(weather.current.temperature)}C
                    </div>
                    <p className="mt-1 text-sm text-[#46594E] dark:text-[#94AA9D]">{now.text}</p>
                  </>
                ) : (
                  <div className="mt-4 h-12 w-28 animate-pulse rounded bg-[#CFDAD0]/60 dark:bg-[#22342C]" />
                )}
              </div>
              {now && <now.Icon className="h-14 w-14 shrink-0 text-[#19543E] dark:text-[#6DB894]" aria-hidden="true" />}
            </div>

            {details.length > 0 && (
              <dl className="mt-6 space-y-3 border-t border-[#CFDAD0] dark:border-[#22342C] pt-4 text-xs">
                {details.map(({ Icon, label, value }) => (
                  <div key={label} className="flex items-center justify-between text-[#46594E] dark:text-[#94AA9D]">
                    <dt className="inline-flex items-center gap-1.5">
                      <Icon className="h-3.5 w-3.5 text-[#1D6B68] dark:text-[#5EB0AD]" aria-hidden="true" />
                      {label}
                    </dt>
                    <dd className="font-medium text-[#122019] dark:text-[#ECF2EC]">{value}</dd>
                  </div>
                ))}
              </dl>
            )}
          </div>

          {weather && (
            <div className="rounded-xl border border-[#CFDAD0] dark:border-[#22342C] bg-[#F1F5F0] dark:bg-[#121D19] p-5 sm:p-6">
              <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[#46594E] dark:text-[#94AA9D]">
                {copy.weatherForecastTitle}
              </h3>
              <div className="divide-y divide-[#CFDAD0]/70 dark:divide-[#22342C]">
                {weather.days.map((day) => {
                  const { text, Icon } = describeWeather(day.code, true, language);
                  return (
                    <div key={day.date} className="flex items-center justify-between gap-3 py-2.5 text-xs">
                      <span className="w-20 shrink-0 font-medium sm:w-28 text-[#122019] dark:text-[#ECF2EC]">
                        {formatForecastDate(day.date, language)}
                      </span>
                      <span className="flex min-w-0 flex-1 items-center gap-2 text-[#46594E] dark:text-[#94AA9D]">
                        <Icon className="h-4 w-4 shrink-0 text-[#19543E] dark:text-[#6DB894]" aria-hidden="true" />
                        {text}
                      </span>
                      {day.rainChance !== null && (
                        <span
                          title={copy.weatherPrecipitation}
                          className="inline-flex items-center gap-1 tabular-nums text-[#1D6B68] dark:text-[#5EB0AD]"
                        >
                          <Droplets className="h-3 w-3" aria-hidden="true" />
                          {day.rainChance}%
                        </span>
                      )}
                      <span className="w-16 shrink-0 whitespace-nowrap text-right sm:w-20 font-medium tabular-nums text-[#122019] dark:text-[#ECF2EC]">
                        {formatDegrees(day.max)}
                        <span className="ml-1.5 font-normal text-[#46594E] dark:text-[#94AA9D]">
                          {formatDegrees(day.min)}
                        </span>
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <p className="mt-4 text-xs text-[#46594E] dark:text-[#94AA9D]">
          <a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer" className="hover:underline">
            Open-Meteo
          </a>
          {' · '}
          <a href="https://www.geonames.org/" target="_blank" rel="noopener noreferrer" className="hover:underline">
            GeoNames
          </a>
        </p>
      </div>
    </section>
  );
}
