import React, { useMemo, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { MOODS } from '../data/meditationData';
import {
  CustomLanguagePack,
  Language,
  MoodId,
  SessionRecord,
} from '../types/meditation';
import { getCopy, getCustomPack, resolveField } from '../utils/i18n';

interface JournalSectionProps {
  language: Language;
  customPacks: CustomLanguagePack[];
  entries: SessionRecord[];
  pendingSession: { durationMinutes: number; practiceTitle: string } | null;
  onClearPendingSession: () => void;
  onAddEntry: (entry: Omit<SessionRecord, 'id' | 'dateIso'>) => void;
  onDeleteEntry: (id: string) => void;
}

export const JournalSection: React.FC<JournalSectionProps> = ({
  language,
  customPacks,
  entries,
  pendingSession,
  onClearPendingSession,
  onAddEntry,
  onDeleteEntry,
}) => {
  const copy = getCopy(language, customPacks);
  const customPack = getCustomPack(language, customPacks);
  const [selectedMood, setSelectedMood] = useState<MoodId>('serene');
  const [note, setNote] = useState('');

  const stats = useMemo(() => {
    const totalMinutes = entries.reduce((sum, e) => sum + e.durationMinutes, 0);
    const totalSessions = entries.length;

    const daySet = new Set(entries.map((e) => e.dateIso.slice(0, 10)));
    let streak = 0;
    const today = new Date();
    for (let offset = 0; offset < 365; offset++) {
      const d = new Date(today);
      d.setDate(today.getDate() - offset);
      const iso = d.toISOString().slice(0, 10);
      if (daySet.has(iso)) {
        streak += 1;
      } else if (offset === 0) {
        continue;
      } else {
        break;
      }
    }

    const last7: { label: string; minutes: number; iso: string }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const iso = d.toISOString().slice(0, 10);
      const dayIdx = (d.getDay() + 6) % 7;
      const mins = entries
        .filter((e) => e.dateIso.slice(0, 10) === iso)
        .reduce((acc, item) => acc + item.durationMinutes, 0);
      last7.push({
        label: copy.weekdays[dayIdx] ?? '',
        minutes: mins,
        iso,
      });
    }

    const maxDayMinutes = Math.max(15, ...last7.map((d) => d.minutes));
    return { totalMinutes, totalSessions, streak, last7, maxDayMinutes };
  }, [entries, copy.weekdays]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onAddEntry({
      durationMinutes: pendingSession?.durationMinutes ?? 5,
      practiceTitle: pendingSession?.practiceTitle ?? copy.checkInTitle,
      mood: selectedMood,
      note: note.trim(),
    });
    setNote('');
    onClearPendingSession();
  };

  return (
    <section
      id="journal"
      className="border-t border-[#CFDAD0] dark:border-[#22342C] bg-[#E6EEE5]/50 dark:bg-[#0C1511]"
    >
      <div className="mx-auto max-w-6xl px-6 py-16">
        <div className="max-w-2xl">
          <h2 className="font-editorial text-3xl sm:text-4xl font-medium text-[#122019] dark:text-[#ECF2EC]">
            {copy.journalTitle}
          </h2>
          <p className="mt-2 text-sm sm:text-base text-[#46594E] dark:text-[#94AA9D]">
            {copy.journalLead}
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="grid grid-cols-3 gap-4 lg:col-span-6">
            <div className="rounded-2xl border border-[#CFDAD0] dark:border-[#22342C] bg-[#FAFBF9] dark:bg-[#121D19] p-5">
              <div className="text-xs text-[#46594E] dark:text-[#94AA9D]">{copy.statMinutes}</div>
              <div className="mt-2 font-mono text-2xl sm:text-3xl font-medium tabular-nums text-[#122019] dark:text-[#ECF2EC]">
                {stats.totalMinutes}
                <span className="ml-1 text-xs font-sans text-[#46594E] dark:text-[#94AA9D]">
                  {copy.minutesUnit}
                </span>
              </div>
            </div>

            <div className="rounded-2xl border border-[#CFDAD0] dark:border-[#22342C] bg-[#FAFBF9] dark:bg-[#121D19] p-5">
              <div className="text-xs text-[#46594E] dark:text-[#94AA9D]">{copy.statSessions}</div>
              <div className="mt-2 font-mono text-2xl sm:text-3xl font-medium tabular-nums text-[#122019] dark:text-[#ECF2EC]">
                {stats.totalSessions}
              </div>
            </div>

            <div className="rounded-2xl border border-[#CFDAD0] dark:border-[#22342C] bg-[#FAFBF9] dark:bg-[#121D19] p-5">
              <div className="text-xs text-[#46594E] dark:text-[#94AA9D]">{copy.statStreak}</div>
              <div className="mt-2 font-mono text-2xl sm:text-3xl font-medium tabular-nums text-[#19543E] dark:text-[#6DB894]">
                {stats.streak}
                <span className="ml-1 text-xs font-sans text-[#46594E] dark:text-[#94AA9D]">
                  {copy.daysUnit}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-2xl border border-[#CFDAD0] dark:border-[#22342C] bg-[#FAFBF9] dark:bg-[#121D19] p-5 lg:col-span-6">
            <div className="flex items-center justify-between text-xs text-[#46594E] dark:text-[#94AA9D]">
              <span>{copy.weeklyRhythm}</span>
              <span className="font-mono tabular-nums">
                {stats.last7.reduce((s, d) => s + d.minutes, 0)} {copy.minutesUnit}
              </span>
            </div>

            <div className="mt-4 grid grid-cols-7 items-end gap-2 h-20">
              {stats.last7.map((day) => {
                const heightPct =
                  day.minutes > 0
                    ? Math.max(16, Math.round((day.minutes / stats.maxDayMinutes) * 100))
                    : 8;
                return (
                  <div key={day.iso} className="flex flex-col items-center gap-1.5 h-full justify-end">
                    <div className="w-full flex items-end justify-center h-14">
                      <div
                        title={`${day.minutes} ${copy.minutesUnit}`}
                        className={`w-full max-w-[26px] rounded-md transition-all ${
                          day.minutes > 0
                            ? 'bg-[#1D6B68] dark:bg-[#5EB0AD]'
                            : 'bg-[#DDE6DC] dark:bg-[#1E2E27]'
                        }`}
                        style={{ height: `${heightPct}%` }}
                      />
                    </div>
                    <span className="text-[11px] font-medium text-[#46594E] dark:text-[#94AA9D]">
                      {day.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <form
            onSubmit={handleSubmit}
            className="rounded-2xl border border-[#CFDAD0] dark:border-[#22342C] bg-[#FAFBF9] dark:bg-[#121D19] p-6 lg:col-span-5"
          >
            {pendingSession && (
              <div className="mb-4 rounded-xl border border-[#19543E]/25 dark:border-[#6DB894]/35 bg-[#19543E]/8 dark:bg-[#6DB894]/12 p-3.5">
                <div className="text-xs font-semibold text-[#19543E] dark:text-[#6DB894]">
                  {copy.sessionCompleteTitle}
                </div>
                <div className="mt-0.5 text-xs text-[#46594E] dark:text-[#94AA9D]">
                  {pendingSession.practiceTitle} · {pendingSession.durationMinutes} {copy.minutesUnit}
                </div>
              </div>
            )}

            <h3 className="font-editorial text-xl font-medium text-[#122019] dark:text-[#ECF2EC]">
              {copy.checkInTitle}
            </h3>

            <div className="mt-4">
              <span className="block text-xs font-medium text-[#46594E] dark:text-[#94AA9D]">
                {copy.moodLabel}
              </span>
              <div className="mt-2 flex flex-wrap gap-2">
                {MOODS.map((mood) => {
                  const active = selectedMood === mood.id;
                  const mLabel = resolveField(
                    mood.label,
                    language,
                    customPack?.moods?.[mood.id]
                  );
                  return (
                    <button
                      key={mood.id}
                      type="button"
                      onClick={() => setSelectedMood(mood.id)}
                      className={`min-h-[40px] rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'border-[#19543E] dark:border-[#6DB894] bg-[#19543E] dark:bg-[#6DB894] text-white dark:text-[#0B1310]'
                          : 'border-[#CFDAD0] dark:border-[#22342C] text-[#122019] dark:text-[#ECF2EC] hover:bg-[#E4ECE3] dark:hover:bg-[#1A2822]'
                      }`}
                    >
                      {mLabel}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-4">
              <textarea
                rows={3}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={copy.notePlaceholder}
                className="w-full rounded-xl border border-[#CFDAD0] dark:border-[#22342C] bg-[#F1F5F0] dark:bg-[#0B1310] px-4 py-3 text-sm text-[#122019] dark:text-[#ECF2EC] placeholder:text-[#46594E]/70 dark:placeholder:text-[#94AA9D]/60"
              />
            </div>

            <div className="mt-4 flex items-center gap-3">
              <button
                type="submit"
                className="min-h-[44px] flex-1 rounded-xl bg-[#19543E] dark:bg-[#6DB894] px-5 py-2.5 text-sm font-medium text-white dark:text-[#0B1310] hover:bg-[#134030] dark:hover:bg-[#80C7A5] transition-colors cursor-pointer"
              >
                {copy.saveEntry}
              </button>
              {pendingSession && (
                <button
                  type="button"
                  onClick={onClearPendingSession}
                  className="min-h-[44px] rounded-xl border border-[#CFDAD0] dark:border-[#22342C] px-4 py-2.5 text-sm font-medium text-[#46594E] dark:text-[#94AA9D] hover:text-[#122019] dark:hover:text-[#ECF2EC] transition-colors cursor-pointer"
                >
                  {copy.close}
                </button>
              )}
            </div>
          </form>

          <div className="rounded-2xl border border-[#CFDAD0] dark:border-[#22342C] bg-[#FAFBF9] dark:bg-[#121D19] p-6 lg:col-span-7">
            <h3 className="font-editorial text-xl font-medium text-[#122019] dark:text-[#ECF2EC]">
              {copy.savedHistory}
            </h3>

            {entries.length === 0 ? (
              <p className="mt-6 text-sm text-[#46594E] dark:text-[#94AA9D]">
                {copy.emptyHistory}
              </p>
            ) : (
              <ul className="mt-4 divide-y divide-[#CFDAD0]/75 dark:divide-[#22342C]">
                {entries.slice(0, 8).map((item) => {
                  const moodObj = MOODS.find((m) => m.id === item.mood);
                  const moodLabel = moodObj
                    ? resolveField(moodObj.label, language, customPack?.moods?.[moodObj.id])
                    : item.mood;
                  const formattedDate = new Date(item.dateIso).toLocaleDateString(
                    language === 'zh' ? 'zh-CN' : language === 'en' ? 'en-US' : 'ru-RU',
                    { month: 'short', day: 'numeric' }
                  );

                  return (
                    <li
                      key={item.id}
                      className="flex items-start justify-between gap-4 py-4 first:pt-2 last:pb-0"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[#46594E] dark:text-[#94AA9D]">
                          <span className="font-mono tabular-nums">{formattedDate}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">
                            {item.durationMinutes} {copy.minutesUnit}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-medium text-[#19543E] dark:text-[#6DB894]">
                            {moodLabel}
                          </span>
                        </div>
                        <div className="mt-1 text-sm font-medium text-[#122019] dark:text-[#ECF2EC]">
                          {item.practiceTitle}
                        </div>
                        {item.note && (
                          <p className="mt-1 text-sm leading-relaxed text-[#46594E] dark:text-[#94AA9D]">
                            {item.note}
                          </p>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => onDeleteEntry(item.id)}
                        aria-label={copy.deleteEntry}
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
      </div>
    </section>
  );
};
