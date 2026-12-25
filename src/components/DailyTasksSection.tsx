import React from 'react';
import { ArrowRight, Check } from 'lucide-react';
import { DAILY_TASKS } from '../data/meditationData';
import { CustomLanguagePack, DailyTaskItem, Language } from '../types/meditation';
import { getCopy, getCustomPack, resolveField } from '../utils/i18n';
import { ItelgiAvatar } from './ItelgiAvatar';

interface DailyTasksSectionProps {
  language: Language;
  customPacks: CustomLanguagePack[];
  completedIds: string[];
  onToggleTask: (taskId: DailyTaskItem['id']) => void;
  onNavigateSection: (section: DailyTaskItem['targetSection']) => void;
}

export const DailyTasksSection: React.FC<DailyTasksSectionProps> = ({
  language,
  customPacks,
  completedIds,
  onToggleTask,
  onNavigateSection,
}) => {
  const copy = getCopy(language, customPacks);
  const customPack = getCustomPack(language, customPacks);
  const doneCount = DAILY_TASKS.filter((t) => completedIds.includes(t.id)).length;
  const pct = Math.round((doneCount / DAILY_TASKS.length) * 100);

  return (
    <section
      id="tasks"
      className="border-t border-[#CFDAD0] dark:border-[#22342C] bg-[#FAFBF9] dark:bg-[#0E1814]"
    >
      <div className="mx-auto max-w-6xl px-6 py-16">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-2xl">
            <h2 className="font-editorial text-3xl sm:text-4xl font-medium text-[#122019] dark:text-[#ECF2EC]">
              {copy.tasksTitle}
            </h2>
            <p className="mt-2 text-sm sm:text-base text-[#46594E] dark:text-[#94AA9D]">
              {copy.tasksLead}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <ItelgiAvatar size="sm" alt={copy.companionName} />
            <span className="font-mono text-sm font-medium tabular-nums text-[#122019] dark:text-[#ECF2EC]">
              {doneCount} / {DAILY_TASKS.length}
            </span>
            <span className="text-xs text-[#46594E] dark:text-[#94AA9D]">
              {copy.tasksDoneCount}
            </span>
          </div>
        </div>

        <div className="mt-6 h-2 w-full overflow-hidden rounded-full bg-[#DDE6DC] dark:bg-[#1E2E27]">
          <div
            className="h-full rounded-full bg-[#19543E] dark:bg-[#6DB894] transition-all duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>

        {doneCount === DAILY_TASKS.length && (
          <div className="mt-4 flex items-center gap-3 rounded-xl border border-[#19543E]/30 dark:border-[#6DB894]/40 bg-[#19543E]/8 dark:bg-[#6DB894]/12 px-4 py-3 text-sm font-medium text-[#19543E] dark:text-[#6DB894]">
            <ItelgiAvatar size="xs" alt={copy.companionName} />
            <span>{copy.tasksAllDoneBanner}</span>
          </div>
        )}

        <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2">
          {DAILY_TASKS.map((task) => {
            const isDone = completedIds.includes(task.id);
            const tTitle = resolveField(
              task.title,
              language,
              customPack?.tasks?.[task.id]?.title
            );
            const tSubtitle = resolveField(
              task.subtitle,
              language,
              customPack?.tasks?.[task.id]?.subtitle
            );
            const tDuration = resolveField(
              task.durationLabel,
              language,
              customPack?.tasks?.[task.id]?.durationLabel
            );

            return (
              <div
                key={task.id}
                className={`flex items-start justify-between gap-4 rounded-2xl border p-5 transition-colors ${
                  isDone
                    ? 'border-[#19543E]/45 dark:border-[#6DB894]/50 bg-[#19543E]/5 dark:bg-[#6DB894]/10'
                    : 'border-[#CFDAD0] dark:border-[#22342C] bg-[#F1F5F0] dark:bg-[#121D19]'
                }`}
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={isDone}
                    aria-label={tTitle}
                    onClick={() => onToggleTask(task.id)}
                    className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border transition-colors cursor-pointer ${
                      isDone
                        ? 'border-[#19543E] dark:border-[#6DB894] bg-[#19543E] dark:bg-[#6DB894] text-white dark:text-[#0B1310]'
                        : 'border-[#A7B9AC] dark:border-[#365045] bg-[#FAFBF9] dark:bg-transparent hover:border-[#19543E] dark:hover:border-[#6DB894]'
                    }`}
                  >
                    {isDone && <Check className="h-3.5 w-3.5 stroke-[2.5]" />}
                  </button>

                  <div className="min-w-0">
                    <div
                      className={`text-sm sm:text-base font-medium ${
                        isDone
                          ? 'line-through text-[#46594E] dark:text-[#94AA9D]'
                          : 'text-[#122019] dark:text-[#ECF2EC]'
                      }`}
                    >
                      {tTitle}
                    </div>
                    <p className="mt-1 text-xs sm:text-sm leading-relaxed text-[#46594E] dark:text-[#94AA9D]">
                      {tSubtitle}
                    </p>
                    <div className="mt-2 font-mono text-xs tabular-nums text-[#46594E] dark:text-[#94AA9D]">
                      {tDuration}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onNavigateSection(task.targetSection)}
                  className="flex min-h-[38px] shrink-0 items-center gap-1 rounded-lg border border-[#CFDAD0] dark:border-[#22342C] bg-[#FAFBF9] dark:bg-[#172520] px-3 py-1.5 text-xs font-medium text-[#122019] dark:text-[#ECF2EC] hover:bg-[#E4ECE3] dark:hover:bg-[#1E2E27] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>{copy.goToSection}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
