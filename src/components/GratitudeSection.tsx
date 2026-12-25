import React, { useEffect, useState } from 'react';
import { Check, Moon, Sun, Trash2 } from 'lucide-react';
import { GENERATED_IMAGES } from '../data/meditationData';
import {
  CustomLanguagePack,
  DailyGratitudeRecord,
  GratitudePeriod,
  Language,
} from '../types/meditation';
import { getCopy } from '../utils/i18n';
import { ItelgiAvatar } from './ItelgiAvatar';

interface GratitudeSectionProps {
  language: Language;
  customPacks: CustomLanguagePack[];
  entries: DailyGratitudeRecord[];
  onSaveGratitude: (period: GratitudePeriod, text: string) => Promise<void> | void;
  onDeleteGratitude: (id: string) => Promise<void> | void;
}

export const GratitudeSection: React.FC<GratitudeSectionProps> = ({
  language,
  customPacks,
  entries,
  onSaveGratitude,
  onDeleteGratitude,
}) => {
  const copy = getCopy(language, customPacks);
  const todayKey = new Date().toISOString().slice(0, 10);

  const todayMorning =
    entries.find((e) => e.dateKey === todayKey && e.period === 'morning') ?? null;
  const todayEvening =
    entries.find((e) => e.dateKey === todayKey && e.period === 'evening') ?? null;

  const [morningText, setMorningText] = useState(todayMorning?.text ?? '');
  const [eveningText, setEveningText] = useState(todayEvening?.text ?? '');
  const [savedPeriod, setSavedPeriod] = useState<GratitudePeriod | null>(null);
  const [morningImgFailed, setMorningImgFailed] = useState(false);
  const [eveningImgFailed, setEveningImgFailed] = useState(false);

  // Sync if records load from account sign-in
  useEffect(() => {
    if (todayMorning) {
      setMorningText(todayMorning.text);
    }
  }, [todayMorning]);

  useEffect(() => {
    if (todayEvening) {
      setEveningText(todayEvening.text);
    }
  }, [todayEvening]);

  const appendChip = (period: GratitudePeriod, phrase: string) => {
    const current = period === 'morning' ? morningText : eveningText;
    const trimmed = current.trim();
    const next = trimmed
      ? trimmed.includes(phrase)
        ? trimmed
        : `${trimmed}, ${phrase.toLowerCase()}`
      : phrase;

    if (period === 'morning') {
      setMorningText(next);
    } else {
      setEveningText(next);
    }
  };

  const handleSubmit = async (e: React.FormEvent, period: GratitudePeriod) => {
    e.preventDefault();
    const text = (period === 'morning' ? morningText : eveningText).trim();
    if (text.length < 2) return;
    await onSaveGratitude(period, text);
    setSavedPeriod(period);
    window.setTimeout(() => {
      setSavedPeriod((curr) => (curr === period ? null : curr));
    }, 3500);
  };

  const morningChips = Array.isArray(copy.gratitudeMorningChips)
    ? copy.gratitudeMorningChips
    : [];
  const eveningChips = Array.isArray(copy.gratitudeEveningChips)
    ? copy.gratitudeEveningChips
    : [];

  return (
    <section
      id="gratitude"
      className="border-t border-[#CFDAD0] dark:border-[#22342C] bg-[#E6EEE5]/55 dark:bg-[#0C1511]"
    >
      <div className="mx-auto max-w-6xl px-6 py-16">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-2xl">
            <h2 className="font-editorial text-3xl sm:text-4xl font-medium text-[#122019] dark:text-[#ECF2EC]">
              {copy.gratitudeSectionTitle}
            </h2>
            <p className="mt-2 text-sm sm:text-base text-[#46594E] dark:text-[#94AA9D]">
              {copy.gratitudeSectionLead}
            </p>
          </div>

          <div className="flex items-center gap-3 rounded-xl border border-[#CFDAD0] dark:border-[#22342C] bg-[#FAFBF9] dark:bg-[#121D19] px-4 py-2.5 text-xs">
            <ItelgiAvatar size="sm" alt={copy.companionName} />
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[#46594E] dark:text-[#94AA9D]">
              <span className="font-medium text-[#122019] dark:text-[#ECF2EC]">
                {copy.gratitudeMorningTimeLabel}:{' '}
                <span className={todayMorning ? 'text-[#19543E] dark:text-[#6DB894]' : ''}>
                  {todayMorning ? copy.companionDoneLabel : copy.companionPendingLabel}
                </span>
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-medium text-[#122019] dark:text-[#ECF2EC]">
                {copy.gratitudeEveningTimeLabel}:{' '}
                <span className={todayEvening ? 'text-[#1D6B68] dark:text-[#5EB0AD]' : ''}>
                  {todayEvening ? copy.companionDoneLabel : copy.companionPendingLabel}
                </span>
              </span>
            </div>
          </div>
        </div>

        {/* Side-by-side Morning (upon waking) and Bedtime (before sleep) Gratitude Rituals */}
        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2 lg:items-stretch">
          {/* 01. Morning Gratitude */}
          <form
            onSubmit={(e) => void handleSubmit(e, 'morning')}
            className="flex flex-col justify-between overflow-hidden rounded-2xl border border-[#CFDAD0] dark:border-[#22342C] bg-[#FAFBF9] dark:bg-[#121D19]"
          >
            <div>
              <div className="relative h-36 w-full overflow-hidden bg-[#183328]">
                {!morningImgFailed ? (
                  <img
                    src={GENERATED_IMAGES.warmStone}
                    alt={copy.gratitudeMorningTitle}
                    referrerPolicy="no-referrer"
                    onError={() => setMorningImgFailed(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="h-full w-full bg-gradient-to-br from-[#19543E] to-[#276B53]" />
                )}
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0A1812]/80 via-[#0A1812]/20 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 flex items-center justify-between px-6 pb-3.5 text-xs font-medium text-[#D8E5DC]">
                  <span className="flex items-center gap-2">
                    <Sun className="h-4 w-4 text-[#95CEB6]" />
                    <span>
                      01 · {copy.gratitudeMorningTimeLabel}
                    </span>
                  </span>
                  {todayMorning && (
                    <span className="font-mono text-[11px] tabular-nums text-[#95CEB6]">
                      {todayKey}
                    </span>
                  )}
                </div>
              </div>

              <div className="p-6">
                <h3 className="font-editorial text-2xl font-medium text-[#122019] dark:text-[#ECF2EC]">
                  {copy.gratitudeMorningTitle}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#46594E] dark:text-[#94AA9D]">
                  {copy.gratitudeMorningPrompt}
                </p>

                <div className="mt-4 flex flex-wrap gap-2">
                  {morningChips.map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => appendChip('morning', chip)}
                      className="min-h-[36px] rounded-lg border border-[#CFDAD0] dark:border-[#22342C] bg-[#F1F5F0] dark:bg-[#172520] px-3 py-1.5 text-xs font-medium text-[#122019] dark:text-[#ECF2EC] hover:border-[#19543E] dark:hover:border-[#6DB894] hover:bg-[#E4ECE3] dark:hover:bg-[#1E2E27] transition-colors cursor-pointer whitespace-nowrap"
                    >
                      + {chip}
                    </button>
                  ))}
                </div>

                <textarea
                  rows={3}
                  value={morningText}
                  onChange={(e) => setMorningText(e.target.value)}
                  placeholder={copy.gratitudeMorningPlaceholder}
                  className="mt-4 w-full rounded-xl border border-[#CFDAD0] dark:border-[#22342C] bg-[#F1F5F0] dark:bg-[#0B1310] px-4 py-3 text-sm text-[#122019] dark:text-[#ECF2EC] placeholder:text-[#46594E]/70 dark:placeholder:text-[#94AA9D]/60"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#CFDAD0]/80 dark:border-[#22342C] px-6 py-4">
              <button
                type="submit"
                disabled={morningText.trim().length < 2}
                className="flex min-h-[44px] items-center gap-2 rounded-xl bg-[#19543E] dark:bg-[#6DB894] px-5 py-2.5 text-sm font-medium text-white dark:text-[#0B1310] hover:bg-[#134030] dark:hover:bg-[#80C7A5] transition-colors cursor-pointer disabled:opacity-50"
              >
                <Check className="h-4 w-4" />
                <span>
                  {todayMorning ? copy.gratitudeMorningUpdate : copy.gratitudeMorningSubmit}
                </span>
              </button>

              {savedPeriod === 'morning' && (
                <span className="text-xs font-medium text-[#19543E] dark:text-[#6DB894]">
                  {copy.gratitudeSavedBanner}
                </span>
              )}
            </div>
          </form>

          {/* 02. Bedtime Gratitude */}
          <form
            onSubmit={(e) => void handleSubmit(e, 'evening')}
            className="flex flex-col justify-between overflow-hidden rounded-2xl border border-[#CFDAD0] dark:border-[#22342C] bg-[#FAFBF9] dark:bg-[#121D19]"
          >
            <div>
              <div className="relative h-36 w-full overflow-hidden bg-[#122625]">
                {!eveningImgFailed ? (
                  <img
                    src={GENERATED_IMAGES.nightLake}
                    alt={copy.gratitudeEveningTitle}
                    referrerPolicy="no-referrer"
                    onError={() => setEveningImgFailed(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="h-full w-full bg-gradient-to-br from-[#143736] to-[#0E1E1D]" />
                )}
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#081312]/85 via-[#0A1918]/25 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 flex items-center justify-between px-6 pb-3.5 text-xs font-medium text-[#D5E6E4]">
                  <span className="flex items-center gap-2">
                    <Moon className="h-4 w-4 text-[#8ED0CE]" />
                    <span>
                      02 · {copy.gratitudeEveningTimeLabel}
                    </span>
                  </span>
                  {todayEvening && (
                    <span className="font-mono text-[11px] tabular-nums text-[#8ED0CE]">
                      {todayKey}
                    </span>
                  )}
                </div>
              </div>

              <div className="p-6">
                <h3 className="font-editorial text-2xl font-medium text-[#122019] dark:text-[#ECF2EC]">
                  {copy.gratitudeEveningTitle}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#46594E] dark:text-[#94AA9D]">
                  {copy.gratitudeEveningPrompt}
                </p>

                <div className="mt-4 flex flex-wrap gap-2">
                  {eveningChips.map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => appendChip('evening', chip)}
                      className="min-h-[36px] rounded-lg border border-[#CFDAD0] dark:border-[#22342C] bg-[#F1F5F0] dark:bg-[#172520] px-3 py-1.5 text-xs font-medium text-[#122019] dark:text-[#ECF2EC] hover:border-[#1D6B68] dark:hover:border-[#5EB0AD] hover:bg-[#E4ECE3] dark:hover:bg-[#1E2E27] transition-colors cursor-pointer whitespace-nowrap"
                    >
                      + {chip}
                    </button>
                  ))}
                </div>

                <textarea
                  rows={3}
                  value={eveningText}
                  onChange={(e) => setEveningText(e.target.value)}
                  placeholder={copy.gratitudeEveningPlaceholder}
                  className="mt-4 w-full rounded-xl border border-[#CFDAD0] dark:border-[#22342C] bg-[#F1F5F0] dark:bg-[#0B1310] px-4 py-3 text-sm text-[#122019] dark:text-[#ECF2EC] placeholder:text-[#46594E]/70 dark:placeholder:text-[#94AA9D]/60"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#CFDAD0]/80 dark:border-[#22342C] px-6 py-4">
              <button
                type="submit"
                disabled={eveningText.trim().length < 2}
                className="flex min-h-[44px] items-center gap-2 rounded-xl bg-[#1D6B68] dark:bg-[#5EB0AD] px-5 py-2.5 text-sm font-medium text-white dark:text-[#0B1310] hover:bg-[#165552] dark:hover:bg-[#74C1BE] transition-colors cursor-pointer disabled:opacity-50"
              >
                <Check className="h-4 w-4" />
                <span>
                  {todayEvening ? copy.gratitudeEveningUpdate : copy.gratitudeEveningSubmit}
                </span>
              </button>

              {savedPeriod === 'evening' && (
                <span className="text-xs font-medium text-[#1D6B68] dark:text-[#5EB0AD]">
                  {copy.gratitudeSavedBanner}
                </span>
              )}
            </div>
          </form>
        </div>

        {/* Recent Morning & Bedtime Gratitude History */}
        <div className="mt-8 rounded-2xl border border-[#CFDAD0] dark:border-[#22342C] bg-[#FAFBF9] dark:bg-[#121D19] p-6">
          <h3 className="font-editorial text-xl font-medium text-[#122019] dark:text-[#ECF2EC]">
            {copy.gratitudeRecentTitle}
          </h3>

          {entries.length === 0 ? (
            <p className="mt-4 text-sm text-[#46594E] dark:text-[#94AA9D]">
              {copy.gratitudeEmptyHistory}
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-[#CFDAD0]/75 dark:divide-[#22342C]">
              {entries.slice(0, 8).map((item) => {
                const isMorning = item.period === 'morning';
                return (
                  <li
                    key={item.id}
                    className="flex items-start justify-between gap-4 py-3.5 first:pt-1 last:pb-0"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#46594E] dark:text-[#94AA9D]">
                        <span className="font-mono tabular-nums">{item.dateKey}</span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={`inline-flex items-center gap-1 font-medium ${
                            isMorning
                              ? 'text-[#19543E] dark:text-[#6DB894]'
                              : 'text-[#1D6B68] dark:text-[#5EB0AD]'
                          }`}
                        >
                          {isMorning ? (
                            <Sun className="h-3.5 w-3.5" />
                          ) : (
                            <Moon className="h-3.5 w-3.5" />
                          )}
                          <span>
                            {isMorning
                              ? `${copy.gratitudeMorningTitle} (${copy.gratitudeMorningTimeLabel})`
                              : `${copy.gratitudeEveningTitle} (${copy.gratitudeEveningTimeLabel})`}
                          </span>
                        </span>
                      </div>
                      <p className="mt-1.5 text-sm leading-relaxed text-[#122019] dark:text-[#ECF2EC]">
                        {item.text}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => void onDeleteGratitude(item.id)}
                      aria-label={copy.gratitudeDeleteLabel}
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#46594E] dark:text-[#94AA9D] hover:bg-[#E4ECE3] dark:hover:bg-[#1A2822] hover:text-red-700 dark:hover:text-red-400 transition-colors cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
};
