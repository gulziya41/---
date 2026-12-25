import React, { useEffect, useMemo, useState } from 'react';
import { Check, Pause, Play, RotateCcw, Volume2, X } from 'lucide-react';
import {
  CustomLanguagePack,
  GuidedPractice,
  Language,
  SoundLayerId,
} from '../types/meditation';
import { soundEngine } from '../audio/soundEngine';
import { getCopy, getCustomPack, resolveField } from '../utils/i18n';
import { ItelgiAvatar } from './ItelgiAvatar';

interface ActivePracticeModalProps {
  practice: GuidedPractice | null;
  language: Language;
  customPacks: CustomLanguagePack[];
  onClose: () => void;
  onApplySoundPreset: (levels: Record<SoundLayerId, number>) => void;
  onComplete: (durationMinutes: number, practiceTitle: string) => void;
}

export const ActivePracticeModal: React.FC<ActivePracticeModalProps> = ({
  practice,
  language,
  customPacks,
  onClose,
  onApplySoundPreset,
  onComplete,
}) => {
  const copy = getCopy(language, customPacks);
  const customPack = getCustomPack(language, customPacks);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [isRunning, setIsRunning] = useState(false);

  useEffect(() => {
    if (!practice) return;
    setSecondsLeft(practice.durationMinutes * 60);
    setIsRunning(false);
  }, [practice]);

  const totalSeconds = practice ? practice.durationMinutes * 60 : 1;
  const elapsedPercent = ((totalSeconds - secondsLeft) / totalSeconds) * 100;

  const currentStepIndex = useMemo(() => {
    if (!practice) return 0;
    const sorted = [...practice.steps].sort((a, b) => a.atPercent - b.atPercent);
    let idx = 0;
    sorted.forEach((step, i) => {
      if (elapsedPercent >= step.atPercent) idx = i;
    });
    return idx;
  }, [practice, elapsedPercent]);

  const practiceTitle = practice
    ? resolveField(practice.title, language, customPack?.practices?.[practice.id]?.title)
    : '';

  useEffect(() => {
    if (!practice || !isRunning) return;

    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setIsRunning(false);
          soundEngine.playSingingBowl(0.32);
          onComplete(practice.durationMinutes, practiceTitle);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(id);
  }, [practice, isRunning, onComplete, practiceTitle]);

  if (!practice) return null;

  const currentStepObj = practice.steps[currentStepIndex] ?? practice.steps[0];
  const currentStepCue = currentStepObj
    ? resolveField(
        currentStepObj.cue,
        language,
        customPack?.practices?.[practice.id]?.cues?.[currentStepIndex]
      )
    : '';

  const formatted = `${String(Math.floor(secondsLeft / 60)).padStart(2, '0')}:${String(
    secondsLeft % 60
  ).padStart(2, '0')}`;
  const progress = Math.min(1, Math.max(0, (totalSeconds - secondsLeft) / totalSeconds));

  const handleTogglePlay = () => {
    if (!isRunning && secondsLeft === totalSeconds) {
      soundEngine.playSingingBowl(0.26);
      onApplySoundPreset(practice.recommendedSoundPreset);
    }
    setIsRunning((prev) => !prev);
  };

  const handleFinish = () => {
    const elapsedSeconds = totalSeconds - secondsLeft;
    const mins = Math.max(1, Math.round(elapsedSeconds / 60));
    setIsRunning(false);
    soundEngine.playSingingBowl(0.28);
    onComplete(mins, practiceTitle);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="active-practice-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4"
    >
      <div className="relative w-full max-w-xl rounded-3xl border border-[#CFDAD0] dark:border-[#22342C] bg-[#F1F5F0] dark:bg-[#0E1814] p-6 sm:p-8 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs text-[#46594E] dark:text-[#94AA9D]">
              <span className="font-mono tabular-nums">{practice.indexLabel}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {practice.durationMinutes} {copy.minutesUnit}
              </span>
            </div>
            <h2
              id="active-practice-title"
              className="mt-1 font-editorial text-2xl font-medium text-[#122019] dark:text-[#ECF2EC]"
            >
              {practiceTitle}
            </h2>
          </div>

          <button
            type="button"
            onClick={() => {
              setIsRunning(false);
              onClose();
            }}
            aria-label={copy.close}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#CFDAD0] dark:border-[#22342C] bg-[#FAFBF9] dark:bg-[#121D19] text-[#46594E] dark:text-[#94AA9D] hover:text-[#122019] dark:hover:text-[#ECF2EC] transition-colors cursor-pointer shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="my-8 flex flex-col items-center">
          <div className="relative flex h-48 w-48 items-center justify-center">
            <svg className="h-full w-full -rotate-90" viewBox="0 0 180 180" aria-hidden="true">
              <circle
                cx="90"
                cy="90"
                r="78"
                fill="none"
                stroke="currentColor"
                strokeWidth="3"
                className="text-[#CFDAD0] dark:text-[#22342C]"
              />
              <circle
                cx="90"
                cy="90"
                r="78"
                fill="none"
                stroke="currentColor"
                strokeWidth="4"
                strokeLinecap="round"
                strokeDasharray={2 * Math.PI * 78}
                strokeDashoffset={2 * Math.PI * 78 * (1 - progress)}
                className="text-[#1D6B68] dark:text-[#5EB0AD] transition-[stroke-dashoffset] duration-300"
              />
            </svg>
            <span className="absolute font-mono text-4xl font-medium tabular-nums text-[#122019] dark:text-[#ECF2EC]">
              {formatted}
            </span>
          </div>

          {currentStepCue && (
            <div className="mt-6 w-full rounded-2xl border border-[#CFDAD0] dark:border-[#22342C] bg-[#FAFBF9] dark:bg-[#121D19] p-5 text-center">
              <div className="flex items-center justify-center gap-2 text-xs font-medium text-[#19543E] dark:text-[#6DB894]">
                <ItelgiAvatar size="xs" alt={copy.companionName} />
                <span>{copy.activeStep}</span>
              </div>
              <p className="mt-2 font-editorial text-lg leading-relaxed text-[#122019] dark:text-[#ECF2EC]">
                {currentStepCue}
              </p>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onApplySoundPreset(practice.recommendedSoundPreset)}
            className="flex min-h-[42px] items-center gap-2 rounded-xl border border-[#CFDAD0] dark:border-[#22342C] bg-[#FAFBF9] dark:bg-[#121D19] px-3.5 py-2 text-xs font-medium text-[#46594E] dark:text-[#94AA9D] hover:text-[#122019] dark:hover:text-[#ECF2EC] transition-colors cursor-pointer"
          >
            <Volume2 className="h-3.5 w-3.5 text-[#1D6B68] dark:text-[#5EB0AD]" />
            <span>{copy.soundsTitle}</span>
          </button>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                setIsRunning(false);
                setSecondsLeft(totalSeconds);
              }}
              aria-label={copy.reset}
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#CFDAD0] dark:border-[#22342C] bg-[#FAFBF9] dark:bg-[#121D19] text-[#122019] dark:text-[#ECF2EC] hover:bg-[#E4ECE3] dark:hover:bg-[#1A2822] transition-colors cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={handleTogglePlay}
              className="flex min-h-[44px] items-center gap-2 rounded-xl bg-[#19543E] dark:bg-[#6DB894] px-5 py-2.5 text-sm font-medium text-white dark:text-[#0B1310] hover:bg-[#134030] dark:hover:bg-[#80C7A5] transition-colors cursor-pointer whitespace-nowrap"
            >
              {isRunning ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              <span>
                {isRunning
                  ? copy.pause
                  : secondsLeft < totalSeconds
                    ? copy.resume
                    : copy.startBreath}
              </span>
            </button>

            {secondsLeft < totalSeconds && (
              <button
                type="button"
                onClick={handleFinish}
                className="flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#19543E]/30 dark:border-[#6DB894]/40 bg-[#19543E]/10 dark:bg-[#6DB894]/15 px-4 py-2.5 text-sm font-medium text-[#19543E] dark:text-[#6DB894] transition-colors cursor-pointer whitespace-nowrap"
              >
                <Check className="h-4 w-4" />
                <span>{copy.completeAndSave}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
