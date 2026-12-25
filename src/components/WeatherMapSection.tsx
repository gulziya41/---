import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CloudRain,
  Compass,
  Droplets,
  MapPin,
  RefreshCw,
  Sun,
  Wind,
} from 'lucide-react';
import { ItelgiAvatar } from './ItelgiAvatar';
import { CustomLanguagePack, Language, WeatherApiResponse } from '../types/meditation';
import { getCopy } from '../utils/i18n';

interface WeatherMapSectionProps {
  language: Language;
  customPacks: CustomLanguagePack[];
}

interface PresetPlace {
  id: string;
  label: Record<'ky' | 'ru' | 'en' | 'zh', string>;
  lat: number;
  lng: number;
  zoom: number;
}

const PRESET_PLACES: PresetPlace[] = [
  {
    id: 'bishkek',
    label: { ky: 'Бишкек', ru: 'Бишкек', en: 'Bishkek', zh: '比什凯克' },
    lat: 42.8746,
    lng: 74.5698,
    zoom: 12,
  },
  {
    id: 'ala-archa',
    label: { ky: 'Ала-Арча', ru: 'Ала-Арча', en: 'Ala-Archa', zh: '阿拉阿尔查' },
    lat: 42.5673,
    lng: 74.482,
    zoom: 13,
  },
  {
    id: 'cholpon-ata',
    label: { ky: 'Ысык-Көл', ru: 'Иссык-Куль', en: 'Issyk-Kul', zh: '伊塞克湖' },
    lat: 42.6486,
    lng: 77.0846,
    zoom: 11,
  },
  {
    id: 'karakol',
    label: { ky: 'Каракол', ru: 'Каракол', en: 'Karakol', zh: '卡拉科尔' },
    lat: 42.4907,
    lng: 78.3936,
    zoom: 12,
  },
  {
    id: 'osh',
    label: { ky: 'Ош', ru: 'Ош', en: 'Osh', zh: '奥什' },
    lat: 40.5283,
    lng: 72.7985,
    zoom: 12,
  },
  {
    id: 'naryn',
    label: { ky: 'Нарын', ru: 'Нарын', en: 'Naryn', zh: '纳伦' },
    lat: 41.4287,
    lng: 76.0002,
    zoom: 12,
  },
];

function formatForecastDate(
  day: { year?: number; month?: number; day?: number } | undefined,
  lang: Language
): string {
  if (!day?.year || !day?.month || !day?.day) return '';
  const date = new Date(day.year, day.month - 1, day.day);
  const locale = lang === 'ru' ? 'ru-RU' : lang === 'en' ? 'en-US' : lang === 'zh' ? 'zh-CN' : 'ky-KG';
  try {
    return new Intl.DateTimeFormat(locale, { weekday: 'short', month: 'short', day: 'numeric' }).format(date);
  } catch {
    return `${String(day.day).padStart(2, '0')}.${String(day.month).padStart(2, '0')}`;
  }
}

function getPlaceLabel(place: PresetPlace, lang: Language): string {
  if (lang === 'ky' || lang === 'ru' || lang === 'en' || lang === 'zh') {
    return place.label[lang];
  }
  return place.label.en;
}

function toEmbedLanguage(lang: Language): string {
  if (lang === 'ky') return 'ky';
  if (lang === 'ru') return 'ru';
  if (lang === 'zh') return 'zh-CN';
  return 'en';
}

function safeIconUri(uri: string | undefined): string | null {
  if (!uri) return null;
  try {
    const parsed = new URL(`${uri}.svg`);
    if (parsed.protocol === 'https:' && parsed.hostname === 'maps.gstatic.com') {
      return parsed.toString();
    }
  } catch {
    return null;
  }
  return null;
}

export function WeatherMapSection({ language, customPacks }: WeatherMapSectionProps) {
  const copy = getCopy(language, customPacks);
  const [selectedPlaceId, setSelectedPlaceId] = useState<string>('bishkek');
  const [customCoords, setCustomCoords] = useState<{ lat: number; lng: number; label: string } | null>(null);
  const [mapType, setMapType] = useState<'roadmap' | 'satellite'>('roadmap');
  const [weather, setWeather] = useState<WeatherApiResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [locating, setLocating] = useState<boolean>(false);
  const [locationNotice, setLocationNotice] = useState<string | null>(null);

  const activeLocation = useMemo(() => {
    if (selectedPlaceId === 'custom' && customCoords) {
      return {
        lat: customCoords.lat,
        lng: customCoords.lng,
        zoom: 13,
        label: customCoords.label,
      };
    }
    const found = PRESET_PLACES.find((p) => p.id === selectedPlaceId) ?? PRESET_PLACES[0];
    return {
      lat: found.lat,
      lng: found.lng,
      zoom: found.zoom,
      label: getPlaceLabel(found, language),
    };
  }, [selectedPlaceId, customCoords, language]);

  const fetchWeather = useCallback(
    async (lat: number, lng: number, refresh = false) => {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams({
          lat: lat.toFixed(4),
          lng: lng.toFixed(4),
          ...(refresh ? { refresh: '1' } : {}),
        });
        const res = await fetch(`/api/weather?${params.toString()}`);
        const data = (await res.json()) as WeatherApiResponse & { error?: string; quotaExceeded?: boolean };

        if (res.status === 429 || data.quotaExceeded) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }

        if (!res.ok) {
          setWeather(null);
          setError(data.error || copy.weatherError);
          return;
        }

        setWeather(data);
      } catch {
        setWeather(null);
        setError(copy.weatherError);
      } finally {
        setLoading(false);
      }
    },
    [copy.weatherError]
  );

  useEffect(() => {
    void fetchWeather(activeLocation.lat, activeLocation.lng, false);
  }, [activeLocation.lat, activeLocation.lng, fetchWeather]);

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) {
      setLocationNotice(copy.weatherLocationDenied);
      return;
    }
    setLocating(true);
    setLocationNotice(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCustomCoords({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          label: `${pos.coords.latitude.toFixed(2)}, ${pos.coords.longitude.toFixed(2)}`,
        });
        setSelectedPlaceId('custom');
        setLocating(false);
      },
      () => {
        setLocationNotice(copy.weatherLocationDenied);
        setLocating(false);
      },
      { timeout: 10000 }
    );
  };

  const mapsApiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;
  const embedSrc = useMemo(() => {
    if (!mapsApiKey) return null;
    const params = new URLSearchParams({
      key: mapsApiKey,
      center: `${activeLocation.lat},${activeLocation.lng}`,
      zoom: String(activeLocation.zoom),
      maptype: mapType,
      language: toEmbedLanguage(language),
      solution_id: 'gmp_mcp_codeassist_v1_aistudio',
    });
    return `https://www.google.com/maps/embed/v1/view?${params.toString()}`;
  }, [mapsApiKey, activeLocation.lat, activeLocation.lng, activeLocation.zoom, mapType, language]);

  const currentTemp = weather?.current?.temperature?.degrees;
  const feelsLike = weather?.current?.feelsLikeTemperature?.degrees;
  const humidity = weather?.current?.relativeHumidity;
  const windSpeed = weather?.current?.wind?.speed?.value;
  const precipPercent = weather?.current?.precipitation?.probability?.percent;
  const conditionText = weather?.current?.weatherCondition?.description?.text;
  const currentIconUrl = safeIconUri(weather?.current?.weatherCondition?.iconBaseUri);
  const forecastDays = weather?.forecastDays ?? [];

  return (
    <section
      id="weather"
      className="border-t border-[#CFDAD0] dark:border-[#22342C] bg-[#FAFBF9] dark:bg-[#0E1814] py-20"
    >
      <div className="mx-auto max-w-6xl px-6">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-2xl">
            <div className="mb-3 flex items-center gap-2.5 text-xs font-medium tracking-wider uppercase text-[#19543E] dark:text-[#6DB894]">
              <ItelgiAvatar size="xs" alt={copy.companionName} />
              <span>{copy.weatherTitle}</span>
            </div>
            <h2 className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight text-[#122019] dark:text-[#ECF2EC]">
              {copy.weatherTitle}
            </h2>
            <p className="mt-3 text-sm sm:text-base leading-relaxed text-[#46594E] dark:text-[#94AA9D]">
              {copy.weatherLead}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleUseMyLocation}
              disabled={locating}
              className="inline-flex items-center gap-2 rounded-lg border border-[#CFDAD0] dark:border-[#22342C] bg-[#F1F5F0] dark:bg-[#121D19] px-3.5 py-2 text-xs font-medium text-[#122019] dark:text-[#ECF2EC] hover:border-[#19543E] dark:hover:border-[#6DB894] transition-colors disabled:opacity-60"
            >
              <Compass className="h-3.5 w-3.5 text-[#19543E] dark:text-[#6DB894]" />
              <span>{locating ? copy.weatherLocating : copy.weatherUseLocation}</span>
            </button>
            <button
              type="button"
              onClick={() => void fetchWeather(activeLocation.lat, activeLocation.lng, true)}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-lg border border-[#CFDAD0] dark:border-[#22342C] bg-[#F1F5F0] dark:bg-[#121D19] px-3.5 py-2 text-xs font-medium text-[#122019] dark:text-[#ECF2EC] hover:border-[#19543E] dark:hover:border-[#6DB894] transition-colors disabled:opacity-60"
            >
              <RefreshCw className={`h-3.5 w-3.5 text-[#19543E] dark:text-[#6DB894] ${loading ? 'animate-spin' : ''}`} />
              <span>{copy.weatherRefresh}</span>
            </button>
          </div>
        </div>

        {/* Location selector row */}
        <div className="mb-6 flex flex-wrap items-center gap-2">
          {PRESET_PLACES.map((place) => {
            const active = selectedPlaceId === place.id;
            return (
              <button
                key={place.id}
                type="button"
                onClick={() => {
                  setLocationNotice(null);
                  setSelectedPlaceId(place.id);
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? 'border-[#19543E] bg-[#19543E] text-white dark:border-[#6DB894] dark:bg-[#6DB894] dark:text-[#0B1310]'
                    : 'border-[#CFDAD0] bg-[#F1F5F0] text-[#46594E] hover:text-[#122019] dark:border-[#22342C] dark:bg-[#121D19] dark:text-[#94AA9D] dark:hover:text-[#ECF2EC]'
                }`}
              >
                <MapPin className="h-3 w-3" />
                <span>{getPlaceLabel(place, language)}</span>
              </button>
            );
          })}
          {customCoords && (
            <button
              type="button"
              onClick={() => setSelectedPlaceId('custom')}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                selectedPlaceId === 'custom'
                  ? 'border-[#19543E] bg-[#19543E] text-white dark:border-[#6DB894] dark:bg-[#6DB894] dark:text-[#0B1310]'
                  : 'border-[#CFDAD0] bg-[#F1F5F0] text-[#46594E] dark:border-[#22342C] dark:bg-[#121D19] dark:text-[#94AA9D]'
              }`}
            >
              <Compass className="h-3 w-3" />
              <span>{customCoords.label}</span>
            </button>
          )}
        </div>

        {locationNotice && (
          <p className="mb-4 text-xs text-[#8E5B1E] dark:text-[#E2B576]">{locationNotice}</p>
        )}

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Weather panel */}
          <div className="lg:col-span-5 flex flex-col gap-5">
            <div className="rounded-xl border border-[#CFDAD0] dark:border-[#22342C] bg-[#F1F5F0] dark:bg-[#121D19] p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 text-xs font-medium text-[#46594E] dark:text-[#94AA9D]">
                    <MapPin className="h-3.5 w-3.5 text-[#19543E] dark:text-[#6DB894]" />
                    <span>{activeLocation.label}</span>
                  </div>
                  {loading && !weather ? (
                    <div className="mt-4 h-12 w-28 animate-pulse rounded bg-[#CFDAD0]/60 dark:bg-[#22342C]" />
                  ) : error ? (
                    <p className="mt-4 text-sm text-[#7E3A2F] dark:text-[#E39A8E]">{error}</p>
                  ) : (
                    <>
                      <div className="mt-2 font-serif text-5xl font-semibold tracking-tight text-[#122019] dark:text-[#ECF2EC]">
                        {typeof currentTemp === 'number' ? `${Math.round(currentTemp)}°C` : '—'}
                      </div>
                      {conditionText && (
                        <p className="mt-1 text-sm text-[#46594E] dark:text-[#94AA9D]">{conditionText}</p>
                      )}
                    </>
                  )}
                </div>

                {currentIconUrl ? (
                  <img
                    src={currentIconUrl}
                    alt={conditionText || ''}
                    className="h-14 w-14 shrink-0 object-contain"
                  />
                ) : (
                  <Sun className="h-12 w-12 shrink-0 text-[#19543E]/70 dark:text-[#6DB894]/70" />
                )}
              </div>

              {!error && weather?.current && (
                <div className="mt-6 grid grid-cols-2 gap-3 border-t border-[#CFDAD0] dark:border-[#22342C] pt-4 text-xs">
                  <div className="flex items-center justify-between text-[#46594E] dark:text-[#94AA9D]">
                    <span>{copy.weatherFeelsLike}</span>
                    <span className="font-medium text-[#122019] dark:text-[#ECF2EC]">
                      {typeof feelsLike === 'number' ? `${Math.round(feelsLike)}°C` : '—'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[#46594E] dark:text-[#94AA9D]">
                    <span className="inline-flex items-center gap-1">
                      <Droplets className="h-3.5 w-3.5 text-[#1D6B68] dark:text-[#5EB0AD]" />
                      {copy.weatherHumidity}
                    </span>
                    <span className="font-medium text-[#122019] dark:text-[#ECF2EC]">
                      {typeof humidity === 'number' ? `${humidity}%` : '—'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[#46594E] dark:text-[#94AA9D]">
                    <span className="inline-flex items-center gap-1">
                      <Wind className="h-3.5 w-3.5 text-[#19543E] dark:text-[#6DB894]" />
                      {copy.weatherWind}
                    </span>
                    <span className="font-medium text-[#122019] dark:text-[#ECF2EC]">
                      {typeof windSpeed === 'number' ? `${Math.round(windSpeed)} km/h` : '—'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[#46594E] dark:text-[#94AA9D]">
                    <span className="inline-flex items-center gap-1">
                      <CloudRain className="h-3.5 w-3.5 text-[#1D6B68] dark:text-[#5EB0AD]" />
                      {copy.weatherPrecipitation}
                    </span>
                    <span className="font-medium text-[#122019] dark:text-[#ECF2EC]">
                      {typeof precipPercent === 'number' ? `${precipPercent}%` : '0%'}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* 5-day forecast */}
            {forecastDays.length > 0 && (
              <div className="rounded-xl border border-[#CFDAD0] dark:border-[#22342C] bg-[#F1F5F0] dark:bg-[#121D19] p-5">
                <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[#46594E] dark:text-[#94AA9D]">
                  {copy.weatherForecastTitle}
                </h3>
                <div className="divide-y divide-[#CFDAD0]/70 dark:divide-[#22342C]">
                  {forecastDays.map((day, idx) => {
                    const icon = safeIconUri(day.daytimeForecast?.weatherCondition?.iconBaseUri);
                    const maxT = day.maxTemperature?.degrees;
                    const minT = day.minTemperature?.degrees;
                    const rainChance = day.daytimeForecast?.precipitation?.probability?.percent;
                    return (
                      <div key={idx} className="flex items-center justify-between py-2.5 text-xs">
                        <span className="w-24 font-medium text-[#122019] dark:text-[#ECF2EC]">
                          {formatForecastDate(day.displayDate, language)}
                        </span>
                        <div className="flex items-center gap-2 text-[#46594E] dark:text-[#94AA9D]">
                          {icon && <img src={icon} alt="" className="h-5 w-5 object-contain" />}
                          <span>{typeof rainChance === 'number' ? `${rainChance}%` : ''}</span>
                        </div>
                        <span className="font-medium tabular-nums text-[#122019] dark:text-[#ECF2EC]">
                          {typeof maxT === 'number' ? `${Math.round(maxT)}°` : '—'}
                          <span className="ml-1.5 font-normal text-[#46594E] dark:text-[#94AA9D]">
                            {typeof minT === 'number' ? `${Math.round(minT)}°` : ''}
                          </span>
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Embedded Google Maps iframe panel */}
          <div className="lg:col-span-7 flex flex-col rounded-xl border border-[#CFDAD0] dark:border-[#22342C] bg-[#F1F5F0] dark:bg-[#121D19] overflow-hidden">
            <div className="flex items-center justify-between gap-4 border-b border-[#CFDAD0] dark:border-[#22342C] px-5 py-3">
              <div className="flex items-center gap-2 text-xs font-medium text-[#122019] dark:text-[#ECF2EC]">
                <MapPin className="h-3.5 w-3.5 text-[#19543E] dark:text-[#6DB894]" />
                <span>{copy.weatherMapTitle}: {activeLocation.label}</span>
              </div>
              <div className="flex items-center gap-1 rounded-lg border border-[#CFDAD0] dark:border-[#22342C] bg-[#FAFBF9] dark:bg-[#0E1814] p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setMapType('roadmap')}
                  className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
                    mapType === 'roadmap'
                      ? 'bg-[#19543E] text-white dark:bg-[#6DB894] dark:text-[#0B1310]'
                      : 'text-[#46594E] dark:text-[#94AA9D]'
                  }`}
                >
                  {copy.weatherMapRoadmap}
                </button>
                <button
                  type="button"
                  onClick={() => setMapType('satellite')}
                  className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
                    mapType === 'satellite'
                      ? 'bg-[#19543E] text-white dark:bg-[#6DB894] dark:text-[#0B1310]'
                      : 'text-[#46594E] dark:text-[#94AA9D]'
                  }`}
                >
                  {copy.weatherMapSatellite}
                </button>
              </div>
            </div>

            {embedSrc ? (
              <iframe
                title={`${copy.weatherMapTitle} - ${activeLocation.label}`}
                src={embedSrc}
                loading="lazy"
                allowFullScreen
                referrerPolicy="strict-origin-when-cross-origin"
                className="h-[340px] sm:h-[420px] w-full flex-1 border-0"
              />
            ) : (
              <div className="flex h-[340px] sm:h-[420px] w-full items-center justify-center px-6 text-center text-sm text-[#46594E] dark:text-[#94AA9D]">
                {copy.weatherMapMissingKey}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
