import React, { useEffect, useState } from 'react';
import { ArrowUpRight, Check, Minus, Plus } from 'lucide-react';
import {
  CheckInBreathingState,
  CheckInThreeLevel,
  CustomLanguagePack,
  DailyCheckInRecord,
  Language,
} from '../types/meditation';
import { getCopy } from '../utils/i18n';
import { ItelgiAvatar } from './ItelgiAvatar';

interface DailyCheckInSectionProps {
  language: Language;
  customPacks: CustomLanguagePack[];
  checkIns: DailyCheckInRecord[];
  onSaveCheckIn: (
    payload: Omit<DailyCheckInRecord, 'id' | 'dateKey' | 'updatedAt'>
  ) => Promise<void> | void;
  onGoStudio: () => void;
}

export const DailyCheckInSection: React.FC<DailyCheckInSectionProps> = ({
  language,
  customPacks,
  checkIns,
  onSaveCheckIn,
  onGoStudio,
}) => {
  const copy = getCopy(language, customPacks);
  const todayKey = new Date().toISOString().slice(0, 10);
  const todayExisting = checkIns.find((c) => c.dateKey === todayKey) ?? null;

  const [sleepHours, setSleepHours] = useState<number>(todayExisting?.sleepHours ?? 7);
  const [bodyHeaviness, setBodyHeaviness] = useState<CheckInThreeLevel>(
    todayExisting?.bodyHeaviness ?? 'none'
  );
  const [resentment, setResentment] = useState<CheckInThreeLevel>(
    todayExisting?.resentment ?? 'none'
  );
  const [anger, setAnger] = useState<CheckInThreeLevel>(todayExisting?.anger ?? 'none');
  const [fear, setFear] = useState<CheckInThreeLevel>(todayExisting?.fear ?? 'none');
  const [financialWorry, setFinancialWorry] = useState<CheckInThreeLevel>(
    todayExisting?.financialWorry ?? 'none'
  );
  const [innerPeace, setInnerPeace] = useState<number>(todayExisting?.innerPeace ?? 4);
  const [breathingState, setBreathingState] = useState<CheckInBreathingState>(
    todayExisting?.breathingState ?? 'steady'
  );
  const [justSaved, setJustSaved] = useState(false);

  // Sync form if user signs in and today's record loads from server
  useEffect(() => {
    if (!todayExisting) return;
    setSleepHours(todayExisting.sleepHours);
    setBodyHeaviness(todayExisting.bodyHeaviness);
    setResentment(todayExisting.resentment);
    setAnger(todayExisting.anger);
    setFear(todayExisting.fear);
    setFinancialWorry(todayExisting.financialWorry ?? 'none');
    setInnerPeace(todayExisting.innerPeace);
    setBreathingState(todayExisting.breathingState);
  }, [todayExisting]);

  const threeOptions: { id: CheckInThreeLevel; label: string }[] = [
    { id: 'none', label: copy.checkInOptNone },
    { id: 'mild', label: copy.checkInOptMild },
    { id: 'yes', label: copy.checkInOptYes },
  ];

  const breathOptions: { id: CheckInBreathingState; label: string }[] = [
    { id: 'tight', label: copy.checkInBreathTight },
    { id: 'steady', label: copy.checkInBreathSteady },
    { id: 'deep', label: copy.checkInBreathDeep },
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSaveCheckIn({
      sleepHours,
      bodyHeaviness,
      resentment,
      anger,
      fear,
      financialWorry,
      innerPeace,
      breathingState,
    });
    setJustSaved(true);
    window.setTimeout(() => setJustSaved(false), 3500);
  };

  const hasTension =
    bodyHeaviness === 'yes' ||
    resentment === 'yes' ||
    anger === 'yes' ||
    fear === 'yes' ||
    financialWorry === 'yes' ||
    breathingState === 'tight' ||
    innerPeace <= 2;

  const recommendationText = hasTension
    ? copy.checkInRecCalm
    : sleepHours < 6
      ? copy.checkInRecSleep
      : copy.checkInRecSteady;

  const tailoredAdvices: { id: string; text: string }[] = [];
  if (financialWorry === 'mild' || financialWorry === 'yes') {
    tailoredAdvices.push({ id: 'finance', text: copy.checkInAdviceFinance });
  }
  if (resentment === 'mild' || resentment === 'yes') {
    tailoredAdvices.push({ id: 'resentment', text: copy.checkInAdviceResentment });
  }
  if (fear === 'mild' || fear === 'yes') {
    tailoredAdvices.push({ id: 'fear', text: copy.checkInAdviceFear });
  }
  tailoredAdvices.push({ id: 'charity', text: copy.checkInAdviceCharity });

  const levelLabel = (lvl: CheckInThreeLevel) =>
    lvl === 'none' ? copy.checkInOptNone : lvl === 'mild' ? copy.checkInOptMild : copy.checkInOptYes;

  const breathLabel = (b: CheckInBreathingState) =>
    b === 'tight'
      ? copy.checkInBreathTight
      : b === 'steady'
        ? copy.checkInBreathSteady
        : copy.checkInBreathDeep;

  return (
    <section
      id="checkin"
      className="border-t border-[#CFDAD0] dark:border-[#22342C] bg-[#FAFBF9] dark:bg-[#0E1814]"
    >
      <div className="mx-auto max-w-6xl px-6 py-16">
        <div className="max-w-2xl">
          <h2 className="font-editorial text-3xl sm:text-4xl font-medium text-[#122019] dark:text-[#ECF2EC]">
            {copy.checkInSectionTitle}
          </h2>
          <p className="mt-2 text-sm sm:text-base text-[#46594E] dark:text-[#94AA9D]">
            {copy.checkInSectionLead}
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
          {/* 8-Question Daily Form */}
          <form
            onSubmit={(e) => void handleSubmit(e)}
            className="rounded-2xl border border-[#CFDAD0] dark:border-[#22342C] bg-[#F1F5F0] dark:bg-[#121D19] p-6 sm:p-7 lg:col-span-7"
          >
            <div className="divide-y divide-[#CFDAD0]/80 dark:divide-[#22342C]">
              {/* 1. Sleep Hours */}
              <div className="flex flex-wrap items-center justify-between gap-4 pb-5">
                <span className="text-sm font-medium text-[#122019] dark:text-[#ECF2EC]">
                  01. {copy.checkInQSleep}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-label="Decrease sleep hours"
                    onClick={() => setSleepHours((h) => Math.max(0, Math.round((h - 0.5) * 2) / 2))}
                    className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#CFDAD0] dark:border-[#22342C] bg-[#FAFBF9] dark:bg-[#172520] text-[#122019] dark:text-[#ECF2EC] hover:bg-[#E4ECE3] dark:hover:bg-[#1E2E27] cursor-pointer"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="min-w-[78px] text-center font-mono text-base font-medium tabular-nums text-[#122019] dark:text-[#ECF2EC]">
                    {sleepHours} {copy.checkInHoursUnit}
                  </span>
                  <button
                    type="button"
                    aria-label="Increase sleep hours"
                    onClick={() => setSleepHours((h) => Math.min(16, Math.round((h + 0.5) * 2) / 2))}
                    className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#CFDAD0] dark:border-[#22342C] bg-[#FAFBF9] dark:bg-[#172520] text-[#122019] dark:text-[#ECF2EC] hover:bg-[#E4ECE3] dark:hover:bg-[#1E2E27] cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* 2–6. Body Heaviness, Resentment, Anger, Fear, Financial Worry */}
              {(
                [
                  {
                    key: '02',
                    label: copy.checkInQBodyHeaviness,
                    value: bodyHeaviness,
                    onChange: setBodyHeaviness,
                  },
                  {
                    key: '03',
                    label: copy.checkInQResentment,
                    value: resentment,
                    onChange: setResentment,
                  },
                  {
                    key: '04',
                    label: copy.checkInQAnger,
                    value: anger,
                    onChange: setAnger,
                  },
                  {
                    key: '05',
                    label: copy.checkInQFear,
                    value: fear,
                    onChange: setFear,
                  },
                  {
                    key: '06',
                    label: copy.checkInQFinancialWorry,
                    value: financialWorry,
                    onChange: setFinancialWorry,
                  },
                ] as const
              ).map((q) => (
                <div
                  key={q.key}
                  className="flex flex-wrap items-center justify-between gap-3 py-4"
                >
                  <span className="text-sm font-medium text-[#122019] dark:text-[#ECF2EC]">
                    {q.key}. {q.label}
                  </span>
                  <div className="flex items-center gap-1 rounded-xl bg-[#E4ECE3] dark:bg-[#0B1310] p-1">
                    {threeOptions.map((opt) => {
                      const active = q.value === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => q.onChange(opt.id)}
                          className={`min-h-[36px] rounded-lg px-3 py-1 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                            active
                              ? 'bg-[#19543E] dark:bg-[#6DB894] text-white dark:text-[#0B1310]'
                              : 'text-[#46594E] dark:text-[#94AA9D] hover:text-[#122019] dark:hover:text-[#ECF2EC]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}

              {/* 7. Inner Peace (1-5 Scale) */}
              <div className="flex flex-wrap items-center justify-between gap-3 py-4">
                <div>
                  <span className="text-sm font-medium text-[#122019] dark:text-[#ECF2EC]">
                    07. {copy.checkInQInnerPeace}
                  </span>
                  <div className="mt-0.5 text-xs text-[#46594E] dark:text-[#94AA9D]">
                    1 · {copy.checkInPeaceLow} — 5 · {copy.checkInPeaceHigh}
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((num) => {
                    const active = innerPeace === num;
                    return (
                      <button
                        key={num}
                        type="button"
                        onClick={() => setInnerPeace(num)}
                        className={`flex h-10 w-10 items-center justify-center rounded-xl border font-mono text-sm font-medium tabular-nums transition-colors cursor-pointer ${
                          active
                            ? 'border-[#19543E] dark:border-[#6DB894] bg-[#19543E] dark:bg-[#6DB894] text-white dark:text-[#0B1310]'
                            : 'border-[#CFDAD0] dark:border-[#22342C] bg-[#FAFBF9] dark:bg-[#172520] text-[#122019] dark:text-[#ECF2EC]'
                        }`}
                      >
                        {num}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 8. Breathing State */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-4">
                <span className="text-sm font-medium text-[#122019] dark:text-[#ECF2EC]">
                  08. {copy.checkInQBreathing}
                </span>
                <div className="flex flex-wrap items-center gap-1 rounded-xl bg-[#E4ECE3] dark:bg-[#0B1310] p-1">
                  {breathOptions.map((opt) => {
                    const active = breathingState === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setBreathingState(opt.id)}
                        className={`min-h-[36px] rounded-lg px-3 py-1 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                          active
                            ? 'bg-[#1D6B68] dark:bg-[#5EB0AD] text-white dark:text-[#0B1310]'
                            : 'text-[#46594E] dark:text-[#94AA9D] hover:text-[#122019] dark:hover:text-[#ECF2EC]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#CFDAD0] dark:border-[#22342C] pt-5">
              <button
                type="submit"
                className="flex min-h-[44px] items-center gap-2 rounded-xl bg-[#19543E] dark:bg-[#6DB894] px-6 py-2.5 text-sm font-medium text-white dark:text-[#0B1310] hover:bg-[#134030] dark:hover:bg-[#80C7A5] transition-colors cursor-pointer"
              >
                <Check className="h-4 w-4" />
                <span>{todayExisting ? copy.checkInUpdate : copy.checkInSubmit}</span>
              </button>

              {justSaved && (
                <span className="text-xs font-medium text-[#19543E] dark:text-[#6DB894]">
                  {copy.checkInSavedBanner}
                </span>
              )}
            </div>
          </form>

          {/* Right Column: Personalized Guidance + Recent Check-Ins */}
          <div className="flex flex-col gap-6 lg:col-span-5">
            <div className="overflow-hidden rounded-2xl border border-[#CFDAD0] dark:border-[#22342C] bg-[#E6EEE5]/70 dark:bg-[#121D19]">
              <div className="relative h-36 w-full overflow-hidden bg-[#172B23]">
                <img
                  src="/src/assets/images/juniper_pine_valley_mist_1797064901650.jpg"
                  alt="Juniper, pine trees, green meadow, and mountain stream"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0A1812]/75 via-[#0A1812]/15 to-transparent" />
              </div>

              <div className="p-6">
                <div className="mb-3 flex items-center gap-2.5">
                  <ItelgiAvatar size="sm" alt={copy.companionName} />
                  <span className="text-xs font-semibold text-[#19543E] dark:text-[#6DB894]">
                    {copy.companionAdviceLabel}
                  </span>
                </div>
                <p className="font-editorial text-lg leading-relaxed text-[#122019] dark:text-[#ECF2EC]">
                  {recommendationText}
                </p>

                <div className="mt-5 border-t border-[#CFDAD0]/85 dark:border-[#22342C] pt-4">
                  <div className="text-xs font-medium text-[#46594E] dark:text-[#94AA9D]">
                    {copy.checkInAdviceTitle}
                  </div>
                  <ul className="mt-2.5 divide-y divide-[#CFDAD0]/65 dark:divide-[#22342C]/80">
                    {tailoredAdvices.map((advice, idx) => (
                      <li
                        key={advice.id}
                        className="flex items-start gap-2.5 py-2.5 first:pt-1 last:pb-0 text-sm leading-relaxed text-[#122019] dark:text-[#ECF2EC]"
                      >
                        <span className="mt-0.5 font-mono text-xs font-medium tabular-nums text-[#19543E] dark:text-[#6DB894] shrink-0">
                          {String(idx + 1).padStart(2, '0')}.
                        </span>
                        <span>{advice.text}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={onGoStudio}
                  className="mt-5 inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#19543E]/35 dark:border-[#6DB894]/40 bg-[#FAFBF9] dark:bg-[#172520] px-4 py-2 text-xs font-semibold text-[#19543E] dark:text-[#6DB894] hover:bg-[#19543E]/8 transition-colors cursor-pointer"
                >
                  <span>{copy.checkInGoStudio}</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="rounded-2xl border border-[#CFDAD0] dark:border-[#22342C] bg-[#F1F5F0] dark:bg-[#121D19] p-6">
              <h3 className="font-editorial text-xl font-medium text-[#122019] dark:text-[#ECF2EC]">
                {copy.checkInRecentTitle}
              </h3>

              {checkIns.length === 0 ? (
                <p className="mt-4 text-sm text-[#46594E] dark:text-[#94AA9D]">
                  {copy.checkInEmptyHistory}
                </p>
              ) : (
                <ul className="mt-4 divide-y divide-[#CFDAD0]/75 dark:divide-[#22342C]">
                  {checkIns.slice(0, 5).map((item) => (
                    <li key={item.id} className="py-3.5 first:pt-1 last:pb-0">
                      <div className="flex items-center justify-between text-xs text-[#46594E] dark:text-[#94AA9D]">
                        <span className="font-mono tabular-nums">{item.dateKey}</span>
                        <span className="font-mono tabular-nums">
                          {item.sleepHours} {copy.checkInHoursUnit} · {item.innerPeace}/5
                        </span>
                      </div>
                      <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-xs text-[#122019] dark:text-[#ECF2EC]">
                        <span>{breathLabel(item.breathingState)}</span>
                        <span aria-hidden="true" className="text-[#46594E]">·</span>
                        <span>
                          {copy.checkInQBodyHeaviness.replace('?', '')}: {levelLabel(item.bodyHeaviness)}
                        </span>
                        {(item.resentment !== 'none' ||
                          item.anger !== 'none' ||
                          item.fear !== 'none' ||
                          (item.financialWorry && item.financialWorry !== 'none')) && (
                          <>
                            <span aria-hidden="true" className="text-[#46594E]">·</span>
                            <span className="text-[#46594E] dark:text-[#94AA9D]">
                              {[
                                item.resentment !== 'none' ? `${copy.checkInQResentment.replace('?', '')}: ${levelLabel(item.resentment)}` : null,
                                item.anger !== 'none' ? `${copy.checkInQAnger.replace('?', '')}: ${levelLabel(item.anger)}` : null,
                                item.fear !== 'none' ? `${copy.checkInQFear.replace('?', '')}: ${levelLabel(item.fear)}` : null,
                                item.financialWorry && item.financialWorry !== 'none'
                                  ? `${copy.checkInQFinancialWorry.replace('?', '')}: ${levelLabel(item.financialWorry)}`
                                  : null,
                              ]
                                .filter(Boolean)
                                .join(' · ')}
                            </span>
                          </>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
