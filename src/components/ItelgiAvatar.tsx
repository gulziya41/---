import React, { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { GENERATED_IMAGES } from '../data/meditationData';
import { CustomLanguagePack, Language } from '../types/meditation';
import { getCopy } from '../utils/i18n';

interface ItelgiAvatarProps {
  size?: 'xs' | 'sm' | 'md' | 'lg';
  alt?: string;
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<ItelgiAvatarProps['size']>, string> = {
  xs: 'h-7 w-7 text-[11px]',
  sm: 'h-9 w-9 text-xs',
  md: 'h-12 w-12 text-sm',
  lg: 'h-14 w-14 text-base',
};

export const ItelgiAvatar: React.FC<ItelgiAvatarProps> = ({
  size = 'md',
  alt = 'Ителги',
  className = '',
}) => {
  const [failed, setFailed] = useState(false);

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#19543E]/30 dark:border-[#6DB894]/40 bg-[#19543E] shadow-xs ${SIZE_CLASSES[size]} ${className}`}
    >
      {!failed ? (
        <img
          src={GENERATED_IMAGES.appAvatar}
          alt={alt}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="h-full w-full scale-125 object-cover"
        />
      ) : (
        <span className="font-editorial font-semibold text-white">И</span>
      )}
    </span>
  );
};

interface ItelgiDailyCompanionProps {
  language: Language;
  customPacks: CustomLanguagePack[];
  morningGratitudeDone: boolean;
  eveningGratitudeDone: boolean;
  checkInDone: boolean;
  tasksDoneCount: number;
  totalTasksCount: number;
  onNavigateSection: (sectionId: 'studio' | 'checkin' | 'gratitude' | 'tasks') => void;
}

export const ItelgiDailyCompanion: React.FC<ItelgiDailyCompanionProps> = ({
  language,
  customPacks,
  morningGratitudeDone,
  eveningGratitudeDone,
  checkInDone,
  tasksDoneCount,
  totalTasksCount,
  onNavigateSection,
}) => {
  const copy = getCopy(language, customPacks);
  const hour = new Date().getHours();

  const greeting =
    hour >= 5 && hour < 12
      ? copy.companionMorning
      : hour >= 12 && hour < 18
        ? copy.companionDay
        : hour >= 18 && hour < 22
          ? copy.companionEvening
          : copy.companionNight;

  const isEveningOrNight = hour >= 18 || hour < 5;
  const tasksComplete = tasksDoneCount >= totalTasksCount;

  let nextPrompt = copy.companionAllDone;
  let targetSection: 'studio' | 'checkin' | 'gratitude' | 'tasks' | null = null;

  if (!morningGratitudeDone && hour >= 5 && hour < 14) {
    nextPrompt = copy.companionNextMorningGratitude;
    targetSection = 'gratitude';
  } else if (!checkInDone) {
    nextPrompt = copy.companionNextCheckIn;
    targetSection = 'checkin';
  } else if (!tasksComplete) {
    nextPrompt = copy.companionNextTasks;
    targetSection = 'tasks';
  } else if (!eveningGratitudeDone && isEveningOrNight) {
    nextPrompt = copy.companionNextEveningGratitude;
    targetSection = 'gratitude';
  } else if (!morningGratitudeDone) {
    nextPrompt = copy.companionNextMorningGratitude;
    targetSection = 'gratitude';
  } else if (!eveningGratitudeDone) {
    nextPrompt = copy.companionNextEveningGratitude;
    targetSection = 'gratitude';
  }

  const dailyStepsDone =
    (morningGratitudeDone ? 1 : 0) +
    (checkInDone ? 1 : 0) +
    (tasksComplete ? 1 : 0) +
    (eveningGratitudeDone ? 1 : 0);

  return (
    <div className="rounded-2xl border border-white/20 bg-[#0B1813]/68 p-5 backdrop-blur-md">
      <div className="flex items-start gap-3.5">
        <ItelgiAvatar size="md" alt={copy.companionName} className="border-white/35" />

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-[#F6FAF5]">{copy.companionName}</span>
              <span aria-hidden="true" className="text-[#95CEB6]/70">·</span>
              <span className="text-[#B8D7C8]">{copy.companionRole}</span>
            </div>
            <span className="font-mono tabular-nums text-[#95CEB6]">
              {dailyStepsDone} / 4
            </span>
          </div>

          <p className="mt-2 text-sm leading-relaxed text-[#E7F0E9]">
            {greeting}
          </p>

          <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-white/15 pt-3">
            <span className="text-xs text-[#C4D6CB]">{nextPrompt}</span>

            {targetSection && (
              <button
                type="button"
                onClick={() => onNavigateSection(targetSection)}
                className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-[#6DB894] px-3 py-1 text-xs font-semibold text-[#0B1310] hover:bg-[#82C9A7] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>{copy.companionGoAction}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
