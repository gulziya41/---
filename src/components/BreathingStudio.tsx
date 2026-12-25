import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bell,
  Check,
  Globe,
  Moon,
  Pause,
  Play,
  RotateCcw,
  Sun,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { BREATHING_PATTERNS, GENERATED_IMAGES } from '../data/meditationData';
import {
  BreathingPhaseType,
  BuiltInLanguage,
  CustomLanguagePack,
  Language,
} from '../types/meditation';
import { soundEngine } from '../audio/soundEngine';
import { getCopy, getCustomPack, resolveField } from '../utils/i18n';
import { ItelgiDailyCompanion } from './ItelgiAvatar';

interface BreathingStudioProps {
  language: Language;
  customPacks: CustomLanguagePack[];
  onLanguageChange: (lang: Language) => void;
  onOpenLanguageModal: () => void;
  isDark: boolean;
  onToggleTheme: () => void;
  onCompleteSession: (durationMinutes: number, practiceTitle: string) => void;
  triggerQuickStartSignal: number;
  morningGratitudeDone: boolean;
  eveningGratitudeDone: boolean;
  checkInDone: boolean;
  tasksDoneCount: number;
  totalTasksCount: number;
  onNavigateSection: (sectionId: 'studio' | 'checkin' | 'gratitude' | 'tasks') => void;
}

const TIMER_PRESETS = [3, 5, 10, 15, 20, 30];

const BUILT_IN_LABELS: { id: BuiltInLanguage; label: string }[] = [
  { id: 'ky', label: 'Кыргызча' },
  { id: 'ru', label: 'Русский' },
  { id: 'en', label: 'English' },
  { id: 'zh', label: '中文' },
];

export const BreathingStudio: React.FC<BreathingStudioProps> = ({
  language,
  customPacks,
  onLanguageChange,
  onOpenLanguageModal,
  isDark,
  onToggleTheme,
  onCompleteSession,
  triggerQuickStartSignal,
  morningGratitudeDone,
  eveningGratitudeDone,
  checkInDone,
  tasksDoneCount,
  totalTasksCount,
  onNavigateSection,
}) => {
  const copy = getCopy(language, customPacks);
  const customPack = getCustomPack(language, customPacks);
  const [studioMode, setStudioMode] = useState<'breath' | 'timer'>('breath');

  // Breathing state
  const [selectedPatternId, setSelectedPatternId] = useState<string>(BREATHING_PATTERNS[0].id);
  const [breathRunning, setBreathRunning] = useState(false);
  const [breathChime, setBreathChime] = useState(true);
  const [cycleCount, setCycleCount] = useState(1);
  const [phaseType, setPhaseType] = useState<BreathingPhaseType>('inhale');
  const [phaseSecondsLeft, setPhaseSecondsLeft] = useState<number>(BREATHING_PATTERNS[0].inhale);
  const [orbScale, setOrbScale] = useState<number>(0.68);
  const [breathElapsedSeconds, setBreathElapsedSeconds] = useState(0);

  // Open Timer state
  const [timerMinutes, setTimerMinutes] = useState<number>(10);
  const [timerSecondsLeft, setTimerSecondsLeft] = useState<number>(10 * 60);
  const [timerRunning, setTimerRunning] = useState(false);
  const [intervalBellEvery5, setIntervalBellEvery5] = useState(false);
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const selectedPattern = useMemo(
    () => BREATHING_PATTERNS.find((p) => p.id === selectedPatternId) ?? BREATHING_PATTERNS[0],
    [selectedPatternId]
  );

  const phaseList = useMemo(() => {
    const items: { type: BreathingPhaseType; duration: number }[] = [
      { type: 'inhale', duration: selectedPattern.inhale },
    ];
    if (selectedPattern.hold > 0) items.push({ type: 'hold', duration: selectedPattern.hold });
    items.push({ type: 'exhale', duration: selectedPattern.exhale });
    if (selectedPattern.rest > 0) items.push({ type: 'rest', duration: selectedPattern.rest });
    return items;
  }, [selectedPattern]);

  const animRef = useRef<{
    phaseIndex: number;
    phaseElapsedMs: number;
    lastTick: number;
    cycles: number;
    totalSecondsAccum: number;
  }>({
    phaseIndex: 0,
    phaseElapsedMs: 0,
    lastTick: 0,
    cycles: 1,
    totalSecondsAccum: 0,
  });

  useEffect(() => {
    if (triggerQuickStartSignal > 0) {
      setStudioMode('breath');
      setBreathRunning(true);
      if (breathChime) {
        soundEngine.playSoftCue('inhale');
      }
    }
  }, [triggerQuickStartSignal, breathChime]);

  useEffect(() => {
    setBreathRunning(false);
    setCycleCount(1);
    setPhaseType('inhale');
    setPhaseSecondsLeft(selectedPattern.inhale);
    setOrbScale(0.68);
    setBreathElapsedSeconds(0);
    animRef.current = {
      phaseIndex: 0,
      phaseElapsedMs: 0,
      lastTick: 0,
      cycles: 1,
      totalSecondsAccum: 0,
    };
  }, [selectedPattern]);

  useEffect(() => {
    if (!breathRunning) return;

    let rafId = 0;
    animRef.current.lastTick = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(100, now - animRef.current.lastTick);
      animRef.current.lastTick = now;
      animRef.current.phaseElapsedMs += dt;
      animRef.current.totalSecondsAccum += dt / 1000;

      const currentPhase = phaseList[animRef.current.phaseIndex];
      const phaseDurationMs = currentPhase.duration * 1000;

      if (animRef.current.phaseElapsedMs >= phaseDurationMs) {
        animRef.current.phaseElapsedMs -= phaseDurationMs;
        let nextIndex = animRef.current.phaseIndex + 1;
        if (nextIndex >= phaseList.length) {
          nextIndex = 0;
          animRef.current.cycles += 1;
          setCycleCount(animRef.current.cycles);
        }
        animRef.current.phaseIndex = nextIndex;
        const nextPhase = phaseList[nextIndex];
        setPhaseType(nextPhase.type);

        if (breathChime) {
          if (nextPhase.type === 'inhale') soundEngine.playSoftCue('inhale');
          else if (nextPhase.type === 'hold') soundEngine.playSoftCue('hold');
          else if (nextPhase.type === 'exhale') soundEngine.playSoftCue('exhale');
        }
      }

      const activePhase = phaseList[animRef.current.phaseIndex];
      const activeDurationMs = activePhase.duration * 1000;
      const progress = Math.min(1, animRef.current.phaseElapsedMs / activeDurationMs);
      const remainingSec = Math.max(
        1,
        Math.ceil((activeDurationMs - animRef.current.phaseElapsedMs) / 1000)
      );

      setPhaseSecondsLeft(remainingSec);
      setBreathElapsedSeconds(Math.floor(animRef.current.totalSecondsAccum));

      const ease = 0.5 - 0.5 * Math.cos(Math.PI * progress);
      if (activePhase.type === 'inhale') {
        setOrbScale(0.68 + 0.32 * ease);
      } else if (activePhase.type === 'hold') {
        setOrbScale(1.0);
      } else if (activePhase.type === 'exhale') {
        setOrbScale(1.0 - 0.32 * ease);
      } else {
        setOrbScale(0.68);
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [breathRunning, phaseList, breathChime]);

  useEffect(() => {
    if (!timerRunning) return;

    const id = window.setInterval(() => {
      setTimerSecondsLeft((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          soundEngine.playSingingBowl(0.32);
          onCompleteSession(timerMinutes, copy.modeTimer);
          return timerMinutes * 60;
        }
        const next = prev - 1;
        const elapsed = timerMinutes * 60 - next;
        if (intervalBellEvery5 && elapsed > 0 && elapsed % 300 === 0) {
          soundEngine.playSingingBowl(0.18);
        }
        return next;
      });
    }, 1000);

    return () => clearInterval(id);
  }, [timerRunning, timerMinutes, intervalBellEvery5, onCompleteSession, copy.modeTimer]);

  const handleToggleBreath = () => {
    if (!breathRunning && animRef.current.phaseElapsedMs === 0 && breathChime) {
      soundEngine.playSoftCue('inhale');
    }
    setBreathRunning((prev) => !prev);
  };

  const handleResetBreath = () => {
    setBreathRunning(false);
    setCycleCount(1);
    setPhaseType('inhale');
    setPhaseSecondsLeft(selectedPattern.inhale);
    setOrbScale(0.68);
    setBreathElapsedSeconds(0);
    animRef.current = {
      phaseIndex: 0,
      phaseElapsedMs: 0,
      lastTick: 0,
      cycles: 1,
      totalSecondsAccum: 0,
    };
  };

  const handleFinishBreath = () => {
    setBreathRunning(false);
    soundEngine.playSingingBowl(0.26);
    const loggedMinutes = Math.max(1, Math.round(breathElapsedSeconds / 60));
    const title = resolveField(
      selectedPattern.name,
      language,
      customPack?.patterns?.[selectedPattern.id]?.name
    );
    onCompleteSession(loggedMinutes, title);
    handleResetBreath();
  };

  const handleSelectTimerMinutes = (mins: number) => {
    setTimerRunning(false);
    setTimerMinutes(mins);
    setTimerSecondsLeft(mins * 60);
  };

  const handleToggleTimer = () => {
    if (!timerRunning && timerSecondsLeft === timerMinutes * 60) {
      soundEngine.playSingingBowl(0.26);
    }
    setTimerRunning((prev) => !prev);
  };

  const handleResetTimer = () => {
    setTimerRunning(false);
    setTimerSecondsLeft(timerMinutes * 60);
  };

  const handleFinishTimerEarly = () => {
    const elapsedSeconds = timerMinutes * 60 - timerSecondsLeft;
    const loggedMinutes = Math.max(1, Math.round(elapsedSeconds / 60));
    setTimerRunning(false);
    soundEngine.playSingingBowl(0.28);
    onCompleteSession(loggedMinutes, copy.modeTimer);
    setTimerSecondsLeft(timerMinutes * 60);
  };

  const phaseLabel =
    phaseType === 'inhale'
      ? copy.phaseInhale
      : phaseType === 'hold'
        ? copy.phaseHold
        : phaseType === 'exhale'
          ? copy.phaseExhale
          : copy.phaseRest;

  const formattedTimer = `${String(Math.floor(timerSecondsLeft / 60)).padStart(2, '0')}:${String(
    timerSecondsLeft % 60
  ).padStart(2, '0')}`;
  const timerProgress = 1 - timerSecondsLeft / (timerMinutes * 60);

  return (
    <section id="studio" className="mx-auto max-w-6xl px-6 pt-6 pb-16">
      {/* Workspace Utility Bar: 4 Built-in Languages + Custom Translate Button + Theme */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-[#CFDAD0] dark:border-[#22342C] pb-4">
        <p className="text-xs font-medium tracking-wide text-[#46594E] dark:text-[#94AA9D]">
          {copy.heroKicker}
        </p>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* 4-Language Selector + Saved Custom Languages */}
          <div
            role="group"
            aria-label="Language"
            className="flex flex-wrap items-center rounded-lg bg-[#E4ECE3] dark:bg-[#121D19] p-0.5 border border-[#CFDAD0] dark:border-[#22342C]"
          >
            {BUILT_IN_LABELS.map((lang) => (
              <button
                key={lang.id}
                type="button"
                onClick={() => onLanguageChange(lang.id)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  language === lang.id
                    ? 'bg-[#FAFBF9] dark:bg-[#1E2E27] text-[#122019] dark:text-[#ECF2EC] shadow-xs'
                    : 'text-[#46594E] dark:text-[#94AA9D] hover:text-[#122019] dark:hover:text-[#ECF2EC]'
                }`}
              >
                {lang.label}
              </button>
            ))}

            {customPacks.map((pack) => (
              <button
                key={pack.id}
                type="button"
                onClick={() => onLanguageChange(pack.id)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  language === pack.id
                    ? 'bg-[#FAFBF9] dark:bg-[#1E2E27] text-[#122019] dark:text-[#ECF2EC] shadow-xs'
                    : 'text-[#46594E] dark:text-[#94AA9D] hover:text-[#122019] dark:hover:text-[#ECF2EC]'
                }`}
              >
                {pack.languageName}
              </button>
            ))}
          </div>

          {/* Open Custom Translator Modal */}
          <button
            type="button"
            onClick={onOpenLanguageModal}
            className="flex items-center gap-1.5 rounded-lg border border-[#19543E]/35 dark:border-[#6DB894]/40 bg-[#FAFBF9] dark:bg-[#121D19] px-3 py-1.5 text-xs font-medium text-[#19543E] dark:text-[#6DB894] hover:bg-[#19543E]/8 dark:hover:bg-[#6DB894]/12 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Globe className="h-3.5 w-3.5" />
            <span>{copy.translateButtonLabel}</span>
          </button>

          {/* Theme Toggle */}
          <button
            type="button"
            onClick={onToggleTheme}
            className="flex items-center gap-2 rounded-lg border border-[#CFDAD0] dark:border-[#22342C] bg-[#FAFBF9] dark:bg-[#121D19] px-3 py-1.5 text-xs font-medium text-[#122019] dark:text-[#ECF2EC] hover:bg-[#E4ECE3] dark:hover:bg-[#1A2822] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {isDark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            <span>{isDark ? copy.themeLight : copy.themeDark}</span>
          </button>
        </div>
      </div>

      {/* Panoramic Alpine Sanctuary: Mountain Gorge with Spruce/Juniper, Riverbank & Green Meadow */}
      <div className="relative overflow-hidden rounded-3xl border border-[#CFDAD0] dark:border-[#22342C] bg-[#13261E] shadow-sm">
        {!heroImgFailed ? (
          <img
            src={GENERATED_IMAGES.heroDawn}
            alt={copy.heroTitle}
            referrerPolicy="no-referrer"
            onError={() => setHeroImgFailed(true)}
            className="absolute inset-0 h-full w-full object-cover object-center"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-[#143326] via-[#1C473C] to-[#0D1E18]" />
        )}

        {/* Measured directional gradient scrim preserving crisp scenic river & meadow right/bottom visibility while guaranteeing >7:1 text contrast on left */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#0A1812]/90 via-[#0E221A]/68 to-[#0B1C17]/38"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#08130E]/75 via-transparent to-[#0B1913]/30"
        />

        <div className="relative z-10 grid grid-cols-1 gap-8 p-6 sm:p-8 lg:grid-cols-12 lg:items-stretch lg:p-10">
          {/* Left Column: Editorial Mountain Sanctuary Copy overlooking the pine/river valley */}
          <div className="flex flex-col justify-between gap-8 lg:col-span-5">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#B8D7C8]">
                <span>Карагай & Арча</span>
                <span aria-hidden="true">·</span>
                <span>Тоо суусу</span>
                <span aria-hidden="true">·</span>
                <span>Жашыл жайлоо</span>
              </div>

              <h1 className="mt-4 font-editorial text-4xl sm:text-5xl font-medium leading-[1.12] tracking-tight text-[#F6FAF5]">
                {copy.heroTitle}
              </h1>

              <p className="mt-4 max-w-prose text-base leading-relaxed text-[#D8E5DC]">
                {copy.heroSubtitle}
              </p>
            </div>

            {/* Daily Itelgi Falcon Companion guiding the user through the day */}
            <ItelgiDailyCompanion
              language={language}
              customPacks={customPacks}
              morningGratitudeDone={morningGratitudeDone}
              eveningGratitudeDone={eveningGratitudeDone}
              checkInDone={checkInDone}
              tasksDoneCount={tasksDoneCount}
              totalTasksCount={totalTasksCount}
              onNavigateSection={onNavigateSection}
            />
          </div>

          {/* Right Column: Interactive Breathing & Timer Studio */}
          <div className="flex flex-col justify-between rounded-2xl border border-white/45 dark:border-[#2C453A] bg-[#FAFBF9]/95 dark:bg-[#111C17]/93 backdrop-blur-md p-6 sm:p-8 lg:col-span-7 shadow-lg">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-1 rounded-lg bg-[#E4ECE3] dark:bg-[#0B1310] p-1">
                <button
                  type="button"
                  onClick={() => setStudioMode('breath')}
                  className={`rounded-md px-3.5 py-2 text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    studioMode === 'breath'
                      ? 'bg-[#FAFBF9] dark:bg-[#1E2E27] text-[#122019] dark:text-[#ECF2EC] shadow-xs'
                      : 'text-[#46594E] dark:text-[#94AA9D] hover:text-[#122019] dark:hover:text-[#ECF2EC]'
                  }`}
                >
                  {copy.modeBreath}
                </button>
                <button
                  type="button"
                  onClick={() => setStudioMode('timer')}
                  className={`rounded-md px-3.5 py-2 text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    studioMode === 'timer'
                      ? 'bg-[#FAFBF9] dark:bg-[#1E2E27] text-[#122019] dark:text-[#ECF2EC] shadow-xs'
                      : 'text-[#46594E] dark:text-[#94AA9D] hover:text-[#122019] dark:hover:text-[#ECF2EC]'
                  }`}
                >
                  {copy.modeTimer}
                </button>
              </div>

              {studioMode === 'breath' ? (
                <button
                  type="button"
                  onClick={() => setBreathChime((prev) => !prev)}
                  className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium text-[#46594E] dark:text-[#94AA9D] hover:bg-[#E4ECE3] dark:hover:bg-[#1B2A23] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  {breathChime ? (
                    <Volume2 className="h-3.5 w-3.5 text-[#19543E] dark:text-[#6DB894]" />
                  ) : (
                    <VolumeX className="h-3.5 w-3.5" />
                  )}
                  <span>{copy.chimeToggle}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => soundEngine.playSingingBowl(0.28)}
                  className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium text-[#46594E] dark:text-[#94AA9D] hover:bg-[#E4ECE3] dark:hover:bg-[#1B2A23] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Bell className="h-3.5 w-3.5 text-[#1D6B68] dark:text-[#5EB0AD]" />
                  <span>{copy.testBowl}</span>
                </button>
              )}
            </div>

            {studioMode === 'breath' ? (
              <div className="my-6 flex flex-col items-center">
                <div className="grid w-full grid-cols-2 gap-2 sm:grid-cols-4">
                  {BREATHING_PATTERNS.map((pattern) => {
                    const active = pattern.id === selectedPattern.id;
                    const pName = resolveField(
                      pattern.name,
                      language,
                      customPack?.patterns?.[pattern.id]?.name
                    );
                    const pSub = resolveField(
                      pattern.subtitle,
                      language,
                      customPack?.patterns?.[pattern.id]?.subtitle
                    );

                    return (
                      <button
                        key={pattern.id}
                        type="button"
                        onClick={() => setSelectedPatternId(pattern.id)}
                        className={`rounded-xl border px-3 py-2.5 text-left transition-colors cursor-pointer ${
                          active
                            ? 'border-[#19543E] dark:border-[#6DB894] bg-[#19543E]/8 dark:bg-[#6DB894]/12'
                            : 'border-[#CFDAD0] dark:border-[#22342C] hover:bg-[#EEF3EC] dark:hover:bg-[#182620]'
                        }`}
                      >
                        <div className="truncate text-xs font-semibold text-[#122019] dark:text-[#ECF2EC]">
                          {pName}
                        </div>
                        <div className="mt-0.5 font-mono text-[11px] tabular-nums text-[#46594E] dark:text-[#94AA9D]">
                          {pSub}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Breathing Mandala evoking pine rings & mountain river ripples */}
                <div className="relative my-8 flex h-56 w-56 items-center justify-center sm:h-64 sm:w-64">
                  <div className="absolute inset-0 rounded-full border border-[#CFDAD0] dark:border-[#263B32]" />
                  <div
                    className="absolute inset-2 rounded-full border border-[#1D6B68]/25 dark:border-[#5EB0AD]/30 bg-gradient-to-br from-[#1D6B68]/10 via-[#19543E]/10 to-transparent dark:from-[#5EB0AD]/15 dark:via-[#6DB894]/12 transition-opacity duration-300 will-change-transform"
                    style={{
                      transform: `scale(${orbScale * 1.05})`,
                      opacity: breathRunning ? 0.9 : 0.5,
                    }}
                  />
                  <div
                    className="absolute inset-8 rounded-full border border-[#19543E]/40 dark:border-[#6DB894]/45 bg-gradient-to-tr from-[#19543E]/16 to-[#1D6B68]/14 dark:from-[#6DB894]/20 dark:to-[#5EB0AD]/16 will-change-transform"
                    style={{
                      transform: `scale(${orbScale})`,
                    }}
                  />

                  <div className="relative z-10 flex flex-col items-center text-center px-4">
                    <span className="font-mono text-3xl sm:text-4xl font-medium tabular-nums text-[#122019] dark:text-[#ECF2EC]">
                      {phaseSecondsLeft}
                    </span>
                    <span className="mt-1.5 text-sm font-medium text-[#19543E] dark:text-[#6DB894]">
                      {phaseLabel}
                    </span>
                    <span className="mt-1 font-mono text-xs tabular-nums text-[#46594E] dark:text-[#94AA9D]">
                      {copy.cyclesLabel} {cycleCount} / {selectedPattern.recommendedCycles}
                    </span>
                  </div>
                </div>

                <p className="mb-6 max-w-md text-center text-sm text-[#46594E] dark:text-[#94AA9D]">
                  {resolveField(
                    selectedPattern.description,
                    language,
                    customPack?.patterns?.[selectedPattern.id]?.description
                  )}
                </p>

                <div className="flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={handleToggleBreath}
                    className="flex min-h-[44px] items-center gap-2 rounded-xl bg-[#19543E] dark:bg-[#6DB894] px-6 py-2.5 text-sm font-medium text-white dark:text-[#0B1310] hover:bg-[#134030] dark:hover:bg-[#80C7A5] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {breathRunning ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                    <span>
                      {breathRunning
                        ? copy.pause
                        : breathElapsedSeconds > 0
                          ? copy.resume
                          : copy.startBreath}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={handleResetBreath}
                    className="flex min-h-[44px] items-center gap-2 rounded-xl border border-[#CFDAD0] dark:border-[#263B32] px-4 py-2.5 text-sm font-medium text-[#122019] dark:text-[#ECF2EC] hover:bg-[#E4ECE3] dark:hover:bg-[#1B2A23] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <RotateCcw className="h-4 w-4" />
                    <span>{copy.reset}</span>
                  </button>

                  {breathElapsedSeconds >= 10 && (
                    <button
                      type="button"
                      onClick={handleFinishBreath}
                      className="flex min-h-[44px] items-center gap-2 rounded-xl border border-[#19543E]/35 dark:border-[#6DB894]/40 bg-[#19543E]/10 dark:bg-[#6DB894]/15 px-4 py-2.5 text-sm font-medium text-[#19543E] dark:text-[#6DB894] hover:bg-[#19543E]/18 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Check className="h-4 w-4" />
                      <span>{copy.completeAndSave}</span>
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="my-6 flex flex-col items-center">
                <div className="flex flex-wrap items-center justify-center gap-2">
                  {TIMER_PRESETS.map((mins) => (
                    <button
                      key={mins}
                      type="button"
                      onClick={() => handleSelectTimerMinutes(mins)}
                      className={`min-h-[40px] rounded-lg border px-3.5 py-1.5 font-mono text-xs font-medium tabular-nums transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        timerMinutes === mins
                          ? 'border-[#19543E] dark:border-[#6DB894] bg-[#19543E] dark:bg-[#6DB894] text-white dark:text-[#0B1310]'
                          : 'border-[#CFDAD0] dark:border-[#263B32] text-[#46594E] dark:text-[#94AA9D] hover:text-[#122019] dark:hover:text-[#ECF2EC]'
                      }`}
                    >
                      {mins} {copy.minutesUnit}
                    </button>
                  ))}
                </div>

                <div className="relative my-8 flex h-56 w-56 items-center justify-center sm:h-64 sm:w-64">
                  <svg className="h-full w-full -rotate-90" viewBox="0 0 200 200" aria-hidden="true">
                    <circle
                      cx="100"
                      cy="100"
                      r="88"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="3"
                      className="text-[#DDE6DC] dark:text-[#22342C]"
                    />
                    <circle
                      cx="100"
                      cy="100"
                      r="88"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="4"
                      strokeLinecap="round"
                      strokeDasharray={2 * Math.PI * 88}
                      strokeDashoffset={2 * Math.PI * 88 * (1 - timerProgress)}
                      className="text-[#1D6B68] dark:text-[#5EB0AD] transition-[stroke-dashoffset] duration-300"
                    />
                  </svg>

                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="font-mono text-4xl sm:text-5xl font-medium tabular-nums text-[#122019] dark:text-[#ECF2EC]">
                      {formattedTimer}
                    </span>
                    <span className="mt-2 text-xs text-[#46594E] dark:text-[#94AA9D]">
                      {intervalBellEvery5 ? copy.intervalEvery5 : copy.intervalNone}
                    </span>
                  </div>
                </div>

                <div className="mb-6 flex items-center gap-2">
                  <span className="text-xs text-[#46594E] dark:text-[#94AA9D]">
                    {copy.intervalBellLabel}:
                  </span>
                  <button
                    type="button"
                    onClick={() => setIntervalBellEvery5((prev) => !prev)}
                    className="rounded-lg border border-[#CFDAD0] dark:border-[#263B32] px-3 py-1.5 text-xs font-medium text-[#122019] dark:text-[#ECF2EC] hover:bg-[#E4ECE3] dark:hover:bg-[#1B2A23] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {intervalBellEvery5 ? copy.intervalEvery5 : copy.intervalNone}
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={handleToggleTimer}
                    className="flex min-h-[44px] items-center gap-2 rounded-xl bg-[#19543E] dark:bg-[#6DB894] px-6 py-2.5 text-sm font-medium text-white dark:text-[#0B1310] hover:bg-[#134030] dark:hover:bg-[#80C7A5] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {timerRunning ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                    <span>
                      {timerRunning
                        ? copy.pause
                        : timerSecondsLeft < timerMinutes * 60
                          ? copy.resume
                          : copy.startTimer}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={handleResetTimer}
                    className="flex min-h-[44px] items-center gap-2 rounded-xl border border-[#CFDAD0] dark:border-[#263B32] px-4 py-2.5 text-sm font-medium text-[#122019] dark:text-[#ECF2EC] hover:bg-[#E4ECE3] dark:hover:bg-[#1B2A23] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <RotateCcw className="h-4 w-4" />
                    <span>{copy.reset}</span>
                  </button>

                  {timerSecondsLeft < timerMinutes * 60 && (
                    <button
                      type="button"
                      onClick={handleFinishTimerEarly}
                      className="flex min-h-[44px] items-center gap-2 rounded-xl border border-[#19543E]/35 dark:border-[#6DB894]/40 bg-[#19543E]/10 dark:bg-[#6DB894]/15 px-4 py-2.5 text-sm font-medium text-[#19543E] dark:text-[#6DB894] hover:bg-[#19543E]/18 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Check className="h-4 w-4" />
                      <span>{copy.completeAndSave}</span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
