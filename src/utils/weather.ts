import { useEffect, useState } from 'react';
import {
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudMoon,
  CloudRain,
  CloudSnow,
  CloudSun,
  LucideIcon,
  Moon,
  Sun,
} from 'lucide-react';
import { CountryWeather, Language } from '../types/meditation';

const DEFAULT_COUNTRY = 'KG';
const STORAGE_COUNTRY_KEY = 'dem_weather_country_v1';
const REFRESH_MS = 15 * 60 * 1000;

type Label = Record<'ky' | 'ru' | 'en' | 'zh', string>;

interface Condition {
  /** Highest WMO weather code this entry covers */
  upTo: number;
  label: Label;
  day: LucideIcon;
  night?: LucideIcon;
}

// WMO weather interpretation codes, ascending
const CONDITIONS: Condition[] = [
  { upTo: 0, label: { ky: 'Ачык', ru: 'Ясно', en: 'Clear', zh: '晴' }, day: Sun, night: Moon },
  { upTo: 2, label: { ky: 'Ала булут', ru: 'Переменная облачность', en: 'Partly cloudy', zh: '多云' }, day: CloudSun, night: CloudMoon },
  { upTo: 3, label: { ky: 'Булуттуу', ru: 'Пасмурно', en: 'Overcast', zh: '阴' }, day: Cloud },
  { upTo: 48, label: { ky: 'Туман', ru: 'Туман', en: 'Fog', zh: '雾' }, day: CloudFog },
  { upTo: 57, label: { ky: 'Майда жаан', ru: 'Морось', en: 'Drizzle', zh: '毛毛雨' }, day: CloudDrizzle },
  { upTo: 67, label: { ky: 'Жаан', ru: 'Дождь', en: 'Rain', zh: '雨' }, day: CloudRain },
  { upTo: 77, label: { ky: 'Кар', ru: 'Снег', en: 'Snow', zh: '雪' }, day: CloudSnow },
  { upTo: 82, label: { ky: 'Нөшөр', ru: 'Ливень', en: 'Showers', zh: '阵雨' }, day: CloudRain },
  { upTo: 86, label: { ky: 'Кар жаап турат', ru: 'Снегопад', en: 'Snow showers', zh: '阵雪' }, day: CloudSnow },
  { upTo: 99, label: { ky: 'Чагылгандуу жаан', ru: 'Гроза', en: 'Thunderstorm', zh: '雷雨' }, day: CloudLightning },
];

export function describeWeather(code: number, isDay: boolean, lang: Language): { text: string; Icon: LucideIcon } {
  const condition = CONDITIONS.find((c) => code <= c.upTo) ?? CONDITIONS[2];
  return {
    text: condition.label[lang as keyof Label] ?? condition.label.en,
    Icon: (!isDay && condition.night) || condition.day,
  };
}

/** Rounded without ever producing "-0". */
export function formatDegrees(value: number): string {
  return `${Math.round(value) || 0}°`;
}

/** Country of the visitor's connection, else the last one seen, else the browser locale's region. */
async function detectCountry(): Promise<string> {
  try {
    const res = await fetch('https://get.geojs.io/v1/ip/country.json', { signal: AbortSignal.timeout(6000) });
    const { country } = (await res.json()) as { country?: string };
    if (country && /^[A-Z]{2}$/.test(country)) {
      localStorage.setItem(STORAGE_COUNTRY_KEY, country);
      return country;
    }
  } catch {
    // Offline or blocked: fall through
  }
  return (
    localStorage.getItem(STORAGE_COUNTRY_KEY) ??
    navigator.language.match(/-([A-Z]{2})\b/)?.[1] ??
    DEFAULT_COUNTRY
  );
}

export function useCountryWeather(language: Language): CountryWeather | null {
  const [country, setCountry] = useState<string | null>(null);
  const [data, setData] = useState<CountryWeather | null>(null);

  useEffect(() => {
    let cancelled = false;
    void detectCountry().then((code) => {
      if (!cancelled) setCountry(code);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!country) return;
    let cancelled = false;
    const load = async () => {
      try {
        const res = await fetch(`/api/country-weather?${new URLSearchParams({ country, lang: language })}`);
        if (cancelled) return;
        if (res.status === 404 && country !== DEFAULT_COUNTRY) {
          setCountry(DEFAULT_COUNTRY);
        } else if (res.ok) {
          const next = (await res.json()) as CountryWeather;
          if (!cancelled) setData(next);
        }
      } catch {
        // Keep the last known weather; the next tick retries
      }
    };
    void load();
    const id = window.setInterval(load, REFRESH_MS);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [country, language]);

  return data;
}
