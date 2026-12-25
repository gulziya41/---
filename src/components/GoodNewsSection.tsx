import React, { useCallback, useEffect, useState } from 'react';
import { ExternalLink, RefreshCw, Sunrise } from 'lucide-react';
import {
  CustomLanguagePack,
  GoodNewsDigest,
  Language,
} from '../types/meditation';
import { getCopy, getCustomPack, isBuiltInLanguage } from '../utils/i18n';
import { ItelgiAvatar } from './ItelgiAvatar';

interface GoodNewsSectionProps {
  language: Language;
  customPacks: CustomLanguagePack[];
}

function getActiveEditionKey(now: Date): string {
  const d = new Date(now);
  if (d.getHours() < 8) {
    d.setDate(d.getDate() - 1);
  }
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function safeHref(raw: string): string | null {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.toString() : null;
  } catch {
    return null;
  }
}

export const GoodNewsSection: React.FC<GoodNewsSectionProps> = ({
  language,
  customPacks,
}) => {
  const copy = getCopy(language, customPacks);
  const customPack = getCustomPack(language, customPacks);
  const [editionKey, setEditionKey] = useState<string>(() => getActiveEditionKey(new Date()));
  const [isBeforeEight, setIsBeforeEight] = useState<boolean>(() => new Date().getHours() < 8);
  const [digest, setDigest] = useState<GoodNewsDigest | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadNews = useCallback(
    async (targetEdition: string, forceRefresh = false) => {
      setLoading(true);
      setErrorMsg(null);
      try {
        const params = new URLSearchParams({
          lang: language,
          edition: targetEdition,
        });
        if (!isBuiltInLanguage(language) && customPack?.languageName) {
          params.set('langName', customPack.languageName);
        }
        if (forceRefresh) {
          params.set('refresh', '1');
        }

        const res = await fetch(`/api/good-news?${params.toString()}`);
        const data = (await res.json()) as { digest?: GoodNewsDigest; error?: string };

        if (!res.ok || !data.digest) {
          setErrorMsg(data.error || copy.goodNewsError);
          setDigest(null);
          return;
        }
        setDigest(data.digest);
      } catch {
        setErrorMsg(copy.goodNewsError);
        setDigest(null);
      } finally {
        setLoading(false);
      }
    },
    [language, customPack?.languageName, copy.goodNewsError]
  );

  // Fetch active morning edition when mounted, language changes, or 08:00 rollover occurs
  useEffect(() => {
    void loadNews(editionKey, false);
  }, [editionKey, loadNews]);

  // Check every minute for 08:00 morning rollover so fresh good news arrives automatically
  useEffect(() => {
    const id = window.setInterval(() => {
      const now = new Date();
      setIsBeforeEight(now.getHours() < 8);
      const nextEdition = getActiveEditionKey(now);
      setEditionKey((prev) => (prev === nextEdition ? prev : nextEdition));
    }, 60_000);
    return () => clearInterval(id);
  }, []);

  const validSources = (digest?.sources ?? [])
    .map((src) => {
      const href = safeHref(src.url);
      return href ? { ...src, url: href } : null;
    })
    .filter((s): s is { url: string; title?: string } => Boolean(s));

  return (
    <section
      id="good-news"
      className="border-t border-[#CFDAD0] dark:border-[#22342C] bg-[#FAFBF9] dark:bg-[#0E1814]"
    >
      <div className="mx-auto max-w-6xl px-6 py-16">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#19543E] dark:text-[#6DB894]">
              <Sunrise className="h-3.5 w-3.5" />
              <span className="tabular-nums">{copy.goodNewsScheduleLabel}</span>
              <span aria-hidden="true" className="text-[#46594E]/60">·</span>
              <span className="font-mono tabular-nums text-[#46594E] dark:text-[#94AA9D]">
                {copy.goodNewsEditionLabel}: {editionKey}
              </span>
            </div>
            <h2 className="mt-2 font-editorial text-3xl sm:text-4xl font-medium text-[#122019] dark:text-[#ECF2EC]">
              {copy.goodNewsTitle}
            </h2>
            <p className="mt-2 text-sm sm:text-base text-[#46594E] dark:text-[#94AA9D]">
              {copy.goodNewsLead}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2.5 text-xs text-[#46594E] dark:text-[#94AA9D]">
              <ItelgiAvatar size="sm" alt={copy.companionName} />
              <span>
                {copy.goodNewsNextLabel}:{' '}
                <strong className="font-medium text-[#122019] dark:text-[#ECF2EC]">
                  {isBeforeEight ? copy.goodNewsTodayAt8 : copy.goodNewsTomorrowAt8}
                </strong>
              </span>
            </div>

            <button
              type="button"
              disabled={loading}
              onClick={() => void loadNews(editionKey, true)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#CFDAD0] dark:border-[#22342C] bg-[#F1F5F0] dark:bg-[#121D19] px-4 py-2 text-xs font-medium text-[#122019] dark:text-[#ECF2EC] hover:bg-[#E4ECE3] dark:hover:bg-[#1B2A23] transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>{copy.goodNewsRefresh}</span>
            </button>
          </div>
        </div>

        {loading && (
          <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((idx) => (
              <div
                key={idx}
                className="rounded-2xl border border-[#CFDAD0] dark:border-[#22342C] bg-[#F1F5F0] dark:bg-[#121D19] p-6 animate-pulse"
              >
                <div className="h-3 w-20 rounded bg-[#D4DFD5] dark:bg-[#22342C]" />
                <div className="mt-4 h-5 w-4/5 rounded bg-[#D4DFD5] dark:bg-[#22342C]" />
                <div className="mt-3 h-3 w-full rounded bg-[#DDE6DC] dark:bg-[#1B2A24]" />
                <div className="mt-2 h-3 w-2/3 rounded bg-[#DDE6DC] dark:bg-[#1B2A24]" />
              </div>
            ))}
            <div className="md:col-span-2 lg:col-span-3 text-xs text-[#46594E] dark:text-[#94AA9D]">
              {copy.goodNewsLoading}
            </div>
          </div>
        )}

        {!loading && errorMsg && (
          <div className="mt-8 rounded-2xl border border-[#CFDAD0] dark:border-[#22342C] bg-[#F1F5F0] dark:bg-[#121D19] p-6">
            <p className="text-sm text-[#122019] dark:text-[#ECF2EC]">{errorMsg}</p>
            <button
              type="button"
              onClick={() => void loadNews(editionKey, true)}
              className="mt-4 inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#19543E] dark:bg-[#6DB894] px-4 py-2 text-xs font-medium text-white dark:text-[#0B1310] hover:bg-[#134030] dark:hover:bg-[#80C7A5] transition-colors cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>{copy.goodNewsRefresh}</span>
            </button>
          </div>
        )}

        {!loading && !errorMsg && (!digest || digest.items.length === 0) && (
          <div className="mt-8 rounded-2xl border border-[#CFDAD0] dark:border-[#22342C] bg-[#F1F5F0] dark:bg-[#121D19] p-6 text-sm text-[#46594E] dark:text-[#94AA9D]">
            {copy.goodNewsEmpty}
          </div>
        )}

        {!loading && !errorMsg && digest && digest.items.length > 0 && (
          <>
            <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {digest.items.map((item, idx) => (
                <article
                  key={`${item.title}-${idx}`}
                  className="flex flex-col justify-between rounded-2xl border border-[#CFDAD0] dark:border-[#22342C] bg-[#F1F5F0] dark:bg-[#121D19] p-6"
                >
                  <div>
                    <div className="flex items-center gap-2 text-xs text-[#46594E] dark:text-[#94AA9D]">
                      <span className="font-mono tabular-nums text-[#19543E] dark:text-[#6DB894]">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{item.category}</span>
                    </div>
                    <h3 className="mt-3 font-editorial text-xl font-medium leading-snug text-[#122019] dark:text-[#ECF2EC]">
                      {item.url && safeHref(item.url) ? (
                        <a
                          href={safeHref(item.url) ?? undefined}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="underline-offset-4 hover:underline"
                        >
                          {item.title}
                        </a>
                      ) : (
                        item.title
                      )}
                    </h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-[#46594E] dark:text-[#94AA9D]">
                      {item.summary}
                    </p>
                  </div>
                </article>
              ))}
            </div>

            {validSources.length > 0 && (
              <div className="mt-6 border-t border-[#CFDAD0]/80 dark:border-[#22342C] pt-4 text-xs text-[#46594E] dark:text-[#94AA9D]">
                <span className="font-medium text-[#122019] dark:text-[#ECF2EC]">
                  {copy.goodNewsSourcesTitle}:
                </span>{' '}
                <span className="inline-flex flex-wrap items-center gap-x-4 gap-y-1.5 ml-1">
                  {validSources.map((src) => {
                    let label = src.title || src.url;
                    if (!src.title) {
                      try {
                        label = new URL(src.url).hostname.replace(/^www\./, '');
                      } catch {
                        label = src.url;
                      }
                    }
                    return (
                      <a
                        key={src.url}
                        href={src.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 underline-offset-4 hover:underline text-[#1D6B68] dark:text-[#5EB0AD]"
                      >
                        <span className="max-w-[200px] truncate">{label}</span>
                        <ExternalLink className="h-3 w-3 shrink-0" />
                      </a>
                    );
                  })}
                </span>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
};
