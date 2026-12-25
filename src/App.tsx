import { useCallback, useEffect, useRef, useState } from 'react';
import { Header } from './components/Header';
import { BreathingStudio } from './components/BreathingStudio';
import { AudioPlayerSection } from './components/AudioPlayerSection';
import { DailyTasksSection } from './components/DailyTasksSection';
import { SoundscapeMixer } from './components/SoundscapeMixer';
import { PracticesLibrary } from './components/PracticesLibrary';
import { PremiumSection } from './components/PremiumSection';
import { ActivePracticeModal } from './components/ActivePracticeModal';
import { AuthModal } from './components/AuthModal';
import { LanguageModal } from './components/LanguageModal';
import { JournalSection } from './components/JournalSection';
import { InstallApp, installLabel, isInstalledApp, shouldOfferInstall } from './components/InstallApp';
import { DailyCheckInSection } from './components/DailyCheckInSection';
import { GratitudeSection } from './components/GratitudeSection';
import { GoodNewsSection } from './components/GoodNewsSection';
import { WeatherSection } from './components/WeatherSection';
import { WeatherTicker } from './components/WeatherTicker';
import { ItelgiAvatar } from './components/ItelgiAvatar';
import { AUDIO_TRACKS, DAILY_TASKS } from './data/meditationData';
import {
  AudioTrack,
  CustomLanguagePack,
  DailyCheckInRecord,
  DailyGratitudeRecord,
  DailyTaskItem,
  GratitudePeriod,
  GuidedPractice,
  Language,
  PlanTier,
  SessionRecord,
  SoundLayerId,
  UserProfile,
} from './types/meditation';
import { soundEngine } from './audio/soundEngine';
import { getCopy, isBuiltInLanguage } from './utils/i18n';
import { useCountryWeather } from './utils/weather';

const STORAGE_ENTRIES_KEY = 'dem_meditation_entries_v1';
const STORAGE_TASKS_KEY = 'dem_meditation_tasks_v1';
const STORAGE_CHECKINS_KEY = 'dem_daily_checkins_v1';
const STORAGE_GRATITUDE_KEY = 'dem_daily_gratitude_v1';
const STORAGE_LANG_KEY = 'dem_meditation_lang_v1';
const STORAGE_CUSTOM_LANGS_KEY = 'dem_meditation_custom_langs_v1';
const STORAGE_THEME_KEY = 'dem_meditation_theme_v1';

function todayIsoKey(): string {
  return new Date().toISOString().slice(0, 10);
}

// Guest data: kept in this browser only, never mixed with an account's data
function readStoredList<T>(key: string): T[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(key) ?? '[]') as unknown;
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

function readStoredTasks(): string[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_TASKS_KEY) ?? '{}') as {
      dateKey?: string;
      completedIds?: string[];
    };
    return parsed.dateKey === todayIsoKey() && Array.isArray(parsed.completedIds) ? parsed.completedIds : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [customPacks, setCustomPacks] = useState<CustomLanguagePack[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_CUSTOM_LANGS_KEY);
      return raw ? (JSON.parse(raw) as CustomLanguagePack[]) : [];
    } catch {
      return [];
    }
  });

  const [language, setLanguage] = useState<Language>(() => {
    const saved = localStorage.getItem(STORAGE_LANG_KEY);
    return saved || 'ky';
  });

  const [languageModalOpen, setLanguageModalOpen] = useState(false);

  const [isDark, setIsDark] = useState<boolean>(() => {
    return localStorage.getItem(STORAGE_THEME_KEY) === 'dark';
  });

  // Auth token held strictly in React memory; an HttpOnly cookie restores it after a reload
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [pendingPlanAfterAuth, setPendingPlanAfterAuth] = useState<PlanTier | null>(null);
  const [isUpgradingPlan, setIsUpgradingPlan] = useState(false);

  // Soundscape Mixer state
  const [soundLevels, setSoundLevels] = useState<Record<SoundLayerId, number>>({
    rain: 0,
    stream: 0,
    wind: 0,
    drone: 0,
    hearth: 0,
  });
  const [isMuted, setIsMuted] = useState<boolean>(false);

  // Audio Player state
  const [activeTrack, setActiveTrack] = useState<AudioTrack>(AUDIO_TRACKS[0]);
  const [trackPlaying, setTrackPlaying] = useState<boolean>(false);
  const [trackElapsed, setTrackElapsed] = useState<number>(0);
  const [trackVolume, setTrackVolume] = useState<number>(0.72);
  const [trackLoop, setTrackLoop] = useState<boolean>(false);

  // Daily Tasks state
  const [completedTaskIds, setCompletedTaskIds] = useState<string[]>(readStoredTasks);

  // Journal Entries state
  const [entries, setEntries] = useState<SessionRecord[]>(() => readStoredList(STORAGE_ENTRIES_KEY));

  // Daily 8-Question Check-In state
  const [checkIns, setCheckIns] = useState<DailyCheckInRecord[]>(() => readStoredList(STORAGE_CHECKINS_KEY));

  // Daily Morning & Bedtime Gratitude state
  const [gratitudeEntries, setGratitudeEntries] = useState<DailyGratitudeRecord[]>(() =>
    readStoredList(STORAGE_GRATITUDE_KEY)
  );

  const [activePractice, setActivePractice] = useState<GuidedPractice | null>(null);
  const [pendingSession, setPendingSession] = useState<{
    durationMinutes: number;
    practiceTitle: string;
  } | null>(null);
  const [quickStartSignal] = useState(0);
  const countryWeather = useCountryWeather(language);
  const [installOpen, setInstallOpen] = useState(shouldOfferInstall);

  // Sync dark class
  useEffect(() => {
    const root = document.documentElement;
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', isDark ? '#0B1310' : '#F1F5F0');
    if (isDark) {
      root.classList.add('dark');
      localStorage.setItem(STORAGE_THEME_KEY, 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem(STORAGE_THEME_KEY, 'light');
    }
  }, [isDark]);

  // Persist language & custom packs
  useEffect(() => {
    document.documentElement.lang = isBuiltInLanguage(language) ? language : 'en';
    localStorage.setItem(STORAGE_LANG_KEY, language);
  }, [language]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_CUSTOM_LANGS_KEY, JSON.stringify(customPacks));
    } catch {
      // ignore storage errors
    }
  }, [customPacks]);

  useEffect(() => {
    if (authToken) return;
    try {
      localStorage.setItem(STORAGE_ENTRIES_KEY, JSON.stringify(entries));
    } catch {
      // ignore
    }
  }, [entries, authToken]);

  useEffect(() => {
    if (authToken) return;
    try {
      localStorage.setItem(
        STORAGE_TASKS_KEY,
        JSON.stringify({ dateKey: todayIsoKey(), completedIds: completedTaskIds })
      );
    } catch {
      // ignore
    }
  }, [completedTaskIds, authToken]);

  useEffect(() => {
    if (authToken) return;
    try {
      localStorage.setItem(STORAGE_CHECKINS_KEY, JSON.stringify(checkIns));
    } catch {
      // ignore
    }
  }, [checkIns, authToken]);

  useEffect(() => {
    if (authToken) return;
    try {
      localStorage.setItem(STORAGE_GRATITUDE_KEY, JSON.stringify(gratitudeEntries));
    } catch {
      // ignore
    }
  }, [gratitudeEntries, authToken]);

  const markTaskComplete = useCallback(
    async (taskId: DailyTaskItem['id']) => {
      setCompletedTaskIds((prev) => (prev.includes(taskId) ? prev : [...prev, taskId]));
      if (authToken) {
        try {
          await fetch('/api/tasks/toggle', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${authToken}`,
            },
            body: JSON.stringify({ taskId, forceComplete: true }),
          });
        } catch {
          // ignore
        }
      }
    },
    [authToken]
  );

  useEffect(() => {
    if (!trackPlaying) return;

    const id = window.setInterval(() => {
      setTrackElapsed((prev) => {
        if (prev + 1 >= activeTrack.durationSeconds) {
          if (trackLoop) return 0;
          setTrackPlaying(false);
          soundEngine.stopTrack();
          soundEngine.playSingingBowl(0.25);
          void markTaskComplete('task-audio');
          return 0;
        }
        return prev + 1;
      });
    }, 1000);

    return () => clearInterval(id);
  }, [trackPlaying, activeTrack, trackLoop, markTaskComplete]);

  const isPremiumUser = user?.plan === 'monthly' || user?.plan === 'annual';

  const handleSelectTrack = useCallback(
    (track: AudioTrack) => {
      if (track.isPremium && !isPremiumUser) {
        document.getElementById('premium')?.scrollIntoView({ behavior: 'smooth' });
        return;
      }
      setActiveTrack(track);
      setTrackElapsed(0);
      setTrackPlaying(true);
      soundEngine.setTrackVolume(trackVolume);
      soundEngine.startTrack(track);
      void markTaskComplete('task-audio');
    },
    [isPremiumUser, trackVolume, markTaskComplete]
  );

  const handleToggleTrackPlay = useCallback(() => {
    if (activeTrack.isPremium && !isPremiumUser) {
      document.getElementById('premium')?.scrollIntoView({ behavior: 'smooth' });
      return;
    }
    if (trackPlaying) {
      setTrackPlaying(false);
      soundEngine.stopTrack();
    } else {
      setTrackPlaying(true);
      soundEngine.setTrackVolume(trackVolume);
      soundEngine.startTrack(activeTrack);
      void markTaskComplete('task-audio');
    }
  }, [activeTrack, isPremiumUser, trackPlaying, trackVolume, markTaskComplete]);

  const handleNextTrack = useCallback(() => {
    const unlocked = AUDIO_TRACKS.filter((t) => !t.isPremium || isPremiumUser);
    const idx = unlocked.findIndex((t) => t.id === activeTrack.id);
    const next = unlocked[(idx + 1) % unlocked.length];
    if (next) handleSelectTrack(next);
  }, [activeTrack.id, isPremiumUser, handleSelectTrack]);

  const handlePrevTrack = useCallback(() => {
    const unlocked = AUDIO_TRACKS.filter((t) => !t.isPremium || isPremiumUser);
    const idx = unlocked.findIndex((t) => t.id === activeTrack.id);
    const prev = unlocked[(idx - 1 + unlocked.length) % unlocked.length];
    if (prev) handleSelectTrack(prev);
  }, [activeTrack.id, isPremiumUser, handleSelectTrack]);

  const handleTrackVolumeChange = useCallback((val: number) => {
    setTrackVolume(val);
    soundEngine.setTrackVolume(val);
  }, []);

  const handleChangeSoundLevel = useCallback(
    (layer: SoundLayerId, value: number) => {
      setSoundLevels((prev) => ({ ...prev, [layer]: value }));
      soundEngine.setLayerLevel(layer, value);
      if (value > 0 && soundEngine.getMuted()) {
        soundEngine.setMuted(false);
        setIsMuted(false);
      }
      if (value > 0.05) {
        void markTaskComplete('task-nature');
      }
    },
    [markTaskComplete]
  );

  const handleApplySoundPreset = useCallback(
    (presetLevels: Record<SoundLayerId, number>) => {
      setSoundLevels(presetLevels);
      (Object.keys(presetLevels) as SoundLayerId[]).forEach((layer) => {
        soundEngine.setLayerLevel(layer, presetLevels[layer]);
      });
      soundEngine.setMuted(false);
      setIsMuted(false);
      void markTaskComplete('task-nature');
    },
    [markTaskComplete]
  );

  const handleToggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      soundEngine.setMuted(next);
      return next;
    });
  }, []);

  const handleToggleTask = useCallback(
    async (taskId: DailyTaskItem['id']) => {
      setCompletedTaskIds((prev) =>
        prev.includes(taskId) ? prev.filter((id) => id !== taskId) : [...prev, taskId]
      );
      if (authToken) {
        try {
          const res = await fetch('/api/tasks/toggle', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${authToken}`,
            },
            body: JSON.stringify({ taskId }),
          });
          if (res.ok) {
            const data = (await res.json()) as { completedIds?: string[] };
            if (Array.isArray(data.completedIds)) {
              setCompletedTaskIds(data.completedIds);
            }
          }
        } catch {
          // ignore
        }
      }
    },
    [authToken]
  );

  const handleUpgradePlan = useCallback(
    async (plan: PlanTier, overrideToken?: string) => {
      const tokenToUse = overrideToken ?? authToken;
      if (!tokenToUse) {
        setPendingPlanAfterAuth(plan);
        setAuthModalOpen(true);
        return;
      }

      setIsUpgradingPlan(true);
      try {
        const res = await fetch('/api/subscription/upgrade', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${tokenToUse}`,
          },
          body: JSON.stringify({ plan }),
        });
        if (res.ok) {
          const data = (await res.json()) as { user?: UserProfile };
          if (data.user) {
            setUser(data.user);
            soundEngine.playSingingBowl(0.24);
          }
        }
      } finally {
        setIsUpgradingPlan(false);
      }
    },
    [authToken]
  );

  // Set once the visitor signs in by hand, so a slow restore cannot replace that login
  const signedInHere = useRef(false);

  const handleAuthSuccess = useCallback(
    async (token: string, authedUser: UserProfile) => {
      signedInHere.current = true;
      setAuthToken(token);
      setUser(authedUser);
      setAuthModalOpen(false);

      try {
        const [tasksRes, journalRes, checkInRes, gratitudeRes] = await Promise.all([
          fetch('/api/tasks', { headers: { Authorization: `Bearer ${token}` } }),
          fetch('/api/journal', { headers: { Authorization: `Bearer ${token}` } }),
          fetch('/api/checkin', { headers: { Authorization: `Bearer ${token}` } }),
          fetch('/api/gratitude', { headers: { Authorization: `Bearer ${token}` } }),
        ]);

        if (tasksRes.ok) {
          const tData = (await tasksRes.json()) as { completedIds?: string[] };
          if (Array.isArray(tData.completedIds)) {
            setCompletedTaskIds(tData.completedIds);
          }
        }
        if (journalRes.ok) {
          const jData = (await journalRes.json()) as { entries?: SessionRecord[] };
          if (Array.isArray(jData.entries)) {
            setEntries(jData.entries);
          }
        }
        if (checkInRes.ok) {
          const cData = (await checkInRes.json()) as { checkIns?: DailyCheckInRecord[] };
          if (Array.isArray(cData.checkIns)) {
            setCheckIns(cData.checkIns);
          }
        }
        if (gratitudeRes.ok) {
          const gData = (await gratitudeRes.json()) as { gratitude?: DailyGratitudeRecord[] };
          if (Array.isArray(gData.gratitude)) {
            setGratitudeEntries(gData.gratitude);
          }
        }
      } catch {
        // ignore
      }

      if (pendingPlanAfterAuth) {
        const plan = pendingPlanAfterAuth;
        setPendingPlanAfterAuth(null);
        await handleUpgradePlan(plan, token);
      }
    },
    [pendingPlanAfterAuth, handleUpgradePlan]
  );

  useEffect(() => {
    const restoreSession = async () => {
      try {
        const res = await fetch('/api/auth/session');
        const data = (await res.json()) as { token?: string; user?: UserProfile | null };
        if (res.ok && data.token && data.user && !signedInHere.current) {
          await handleAuthSuccess(data.token, data.user);
        }
      } catch {
        // Offline: stay signed out
      }
    };
    void restoreSession();
    // Only once, when the page opens
  }, []);

  const handleLogout = useCallback(() => {
    void fetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
    setAuthToken(null);
    setUser(null);
    // Back to this browser's guest data; the account's private entries must not stay behind
    setCompletedTaskIds(readStoredTasks());
    setEntries(readStoredList(STORAGE_ENTRIES_KEY));
    setCheckIns(readStoredList(STORAGE_CHECKINS_KEY));
    setGratitudeEntries(readStoredList(STORAGE_GRATITUDE_KEY));
    setAuthModalOpen(false);
    setPendingPlanAfterAuth(null);
    if (activeTrack.isPremium && trackPlaying) {
      setTrackPlaying(false);
      soundEngine.stopTrack();
      setActiveTrack(AUDIO_TRACKS[0]);
    }
  }, [activeTrack.isPremium, trackPlaying]);

  const handleCompleteSession = useCallback(
    (durationMinutes: number, practiceTitle: string) => {
      setActivePractice(null);
      setPendingSession({ durationMinutes, practiceTitle });
      void markTaskComplete('task-breath');
      document.getElementById('journal')?.scrollIntoView({ behavior: 'smooth' });
    },
    [markTaskComplete]
  );

  const handleAddEntry = useCallback(
    async (entry: Omit<SessionRecord, 'id' | 'dateIso'>) => {
      void markTaskComplete('task-journal');

      if (authToken) {
        try {
          const res = await fetch('/api/journal', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${authToken}`,
            },
            body: JSON.stringify(entry),
          });
          if (res.ok) {
            const data = (await res.json()) as { entry?: SessionRecord };
            if (data.entry) {
              setEntries((prev) => [data.entry!, ...prev]);
              return;
            }
          }
        } catch {
          // fallback
        }
      }

      const nextEntry: SessionRecord = {
        ...entry,
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        dateIso: new Date().toISOString(),
      };
      setEntries((prev) => [nextEntry, ...prev]);
    },
    [authToken, markTaskComplete]
  );

  const handleDeleteEntry = useCallback(
    async (id: string) => {
      setEntries((prev) => prev.filter((item) => item.id !== id));
      if (authToken) {
        try {
          await fetch(`/api/journal/${encodeURIComponent(id)}`, {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${authToken}` },
          });
        } catch {
          // ignore
        }
      }
    },
    [authToken]
  );

  const handleSaveCheckIn = useCallback(
    async (payload: Omit<DailyCheckInRecord, 'id' | 'dateKey' | 'updatedAt'>) => {
      const dateKey = todayIsoKey();
      if (authToken) {
        try {
          const res = await fetch('/api/checkin', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${authToken}`,
            },
            body: JSON.stringify(payload),
          });
          if (res.ok) {
            const data = (await res.json()) as { checkIn?: DailyCheckInRecord };
            if (data.checkIn) {
              setCheckIns((prev) => [
                data.checkIn!,
                ...prev.filter((item) => item.dateKey !== data.checkIn!.dateKey),
              ]);
              return;
            }
          }
        } catch {
          // fallback to local update
        }
      }

      setCheckIns((prev) => {
        const existing = prev.find((item) => item.dateKey === dateKey);
        const nextRecord: DailyCheckInRecord = {
          ...payload,
          id: existing?.id ?? `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          dateKey,
          updatedAt: new Date().toISOString(),
        };
        return [nextRecord, ...prev.filter((item) => item.dateKey !== dateKey)];
      });
    },
    [authToken]
  );

  const handleSaveGratitude = useCallback(
    async (period: GratitudePeriod, text: string) => {
      const dateKey = todayIsoKey();
      if (authToken) {
        try {
          const res = await fetch('/api/gratitude', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${authToken}`,
            },
            body: JSON.stringify({ period, text }),
          });
          if (res.ok) {
            const data = (await res.json()) as { entry?: DailyGratitudeRecord };
            if (data.entry) {
              setGratitudeEntries((prev) => [
                data.entry!,
                ...prev.filter(
                  (item) => !(item.dateKey === data.entry!.dateKey && item.period === data.entry!.period)
                ),
              ]);
              return;
            }
          }
        } catch {
          // fallback to local update
        }
      }

      setGratitudeEntries((prev) => {
        const existing = prev.find((item) => item.dateKey === dateKey && item.period === period);
        const nextRecord: DailyGratitudeRecord = {
          id: existing?.id ?? `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          dateKey,
          period,
          text,
          updatedAt: new Date().toISOString(),
        };
        return [
          nextRecord,
          ...prev.filter((item) => !(item.dateKey === dateKey && item.period === period)),
        ];
      });
    },
    [authToken]
  );

  const handleDeleteGratitude = useCallback(
    async (id: string) => {
      setGratitudeEntries((prev) => prev.filter((item) => item.id !== id));
      if (authToken) {
        try {
          await fetch(`/api/gratitude/${encodeURIComponent(id)}`, {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${authToken}` },
          });
        } catch {
          // ignore
        }
      }
    },
    [authToken]
  );

  const handleNavigateSection = useCallback((section: DailyTaskItem['targetSection']) => {
    document.getElementById(section)?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  const copy = getCopy(language, customPacks);
  const currentDayKey = todayIsoKey();
  const morningGratitudeDone = gratitudeEntries.some(
    (g) => g.dateKey === currentDayKey && g.period === 'morning'
  );
  const eveningGratitudeDone = gratitudeEntries.some(
    (g) => g.dateKey === currentDayKey && g.period === 'evening'
  );
  const checkInDone = checkIns.some((c) => c.dateKey === currentDayKey);
  const tasksDoneCount = DAILY_TASKS.filter((t) => completedTaskIds.includes(t.id)).length;

  return (
    <div className="min-h-screen bg-[#F1F5F0] text-[#122019] dark:bg-[#0B1310] dark:text-[#ECF2EC] transition-colors">
      <Header
        language={language}
        customPacks={customPacks}
        user={user}
        onOpenAuth={() => {
          setPendingPlanAfterAuth(null);
          setAuthModalOpen(true);
        }}
      >
        <WeatherTicker language={language} data={countryWeather} />
      </Header>

      <main>
        <BreathingStudio
          language={language}
          customPacks={customPacks}
          onLanguageChange={setLanguage}
          onOpenLanguageModal={() => setLanguageModalOpen(true)}
          isDark={isDark}
          onToggleTheme={() => setIsDark((d) => !d)}
          onCompleteSession={handleCompleteSession}
          triggerQuickStartSignal={quickStartSignal}
          morningGratitudeDone={morningGratitudeDone}
          eveningGratitudeDone={eveningGratitudeDone}
          checkInDone={checkInDone}
          tasksDoneCount={tasksDoneCount}
          totalTasksCount={DAILY_TASKS.length}
          onNavigateSection={(sectionId) =>
            document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' })
          }
        />

        <DailyCheckInSection
          language={language}
          customPacks={customPacks}
          checkIns={checkIns}
          onSaveCheckIn={handleSaveCheckIn}
          onGoStudio={() => document.getElementById('studio')?.scrollIntoView({ behavior: 'smooth' })}
        />

        <GratitudeSection
          language={language}
          customPacks={customPacks}
          entries={gratitudeEntries}
          onSaveGratitude={handleSaveGratitude}
          onDeleteGratitude={handleDeleteGratitude}
        />

        <GoodNewsSection
          language={language}
          customPacks={customPacks}
        />

        <WeatherSection
          language={language}
          customPacks={customPacks}
          countryWeather={countryWeather}
        />

        <AudioPlayerSection
          language={language}
          customPacks={customPacks}
          isPremiumUser={isPremiumUser}
          activeTrack={activeTrack}
          isPlaying={trackPlaying}
          elapsedSeconds={trackElapsed}
          volume={trackVolume}
          isLooping={trackLoop}
          onSelectTrack={handleSelectTrack}
          onTogglePlay={handleToggleTrackPlay}
          onSeek={(sec) => setTrackElapsed(sec)}
          onNext={handleNextTrack}
          onPrev={handlePrevTrack}
          onVolumeChange={handleTrackVolumeChange}
          onToggleLoop={() => setTrackLoop((l) => !l)}
          onRequestPremium={() =>
            document.getElementById('premium')?.scrollIntoView({ behavior: 'smooth' })
          }
        />

        <DailyTasksSection
          language={language}
          customPacks={customPacks}
          completedIds={completedTaskIds}
          onToggleTask={handleToggleTask}
          onNavigateSection={handleNavigateSection}
        />

        <SoundscapeMixer
          language={language}
          customPacks={customPacks}
          levels={soundLevels}
          isMuted={isMuted}
          onChangeLevel={handleChangeSoundLevel}
          onApplyPreset={handleApplySoundPreset}
          onToggleMute={handleToggleMute}
        />

        <PracticesLibrary
          language={language}
          customPacks={customPacks}
          onSelectPractice={(practice) => setActivePractice(practice)}
        />

        <PremiumSection
          language={language}
          customPacks={customPacks}
          currentPlan={user?.plan ?? 'free'}
          isUpgrading={isUpgradingPlan}
          onSelectPlan={(plan) => void handleUpgradePlan(plan)}
        />

        <JournalSection
          language={language}
          customPacks={customPacks}
          entries={entries}
          pendingSession={pendingSession}
          onClearPendingSession={() => setPendingSession(null)}
          onAddEntry={(e) => void handleAddEntry(e)}
          onDeleteEntry={(id) => void handleDeleteEntry(id)}
        />
      </main>

      <footer className="border-t border-[#CFDAD0] dark:border-[#22342C] bg-[#F1F5F0] dark:bg-[#0B1310] py-8">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 text-xs text-[#46594E] dark:text-[#94AA9D]">
          <div className="flex items-center gap-2.5">
            <ItelgiAvatar size="xs" alt={copy.companionName} />
            <span>{copy.footerNote}</span>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <a href="#studio" className="hover:text-[#122019] dark:hover:text-[#ECF2EC] transition-colors">
              {copy.nav.studio}
            </a>
            <a href="#audio" className="hover:text-[#122019] dark:hover:text-[#ECF2EC] transition-colors">
              {copy.nav.audio}
            </a>
            <a href="#tasks" className="hover:text-[#122019] dark:hover:text-[#ECF2EC] transition-colors">
              {copy.nav.tasks}
            </a>
            <a href="#premium" className="hover:text-[#122019] dark:hover:text-[#ECF2EC] transition-colors">
              {copy.nav.premium}
            </a>
            <a href="#good-news" className="hover:text-[#122019] dark:hover:text-[#ECF2EC] transition-colors">
              {copy.goodNewsFooterLink}
            </a>
            <a href="#weather" className="hover:text-[#122019] dark:hover:text-[#ECF2EC] transition-colors">
              {copy.weatherFooterLink}
            </a>
            <a href="#journal" className="hover:text-[#122019] dark:hover:text-[#ECF2EC] transition-colors">
              {copy.nav.journal}
            </a>
            {!isInstalledApp() && (
              <button
                type="button"
                onClick={() => setInstallOpen(true)}
                className="font-medium text-[#19543E] dark:text-[#6DB894] hover:underline underline-offset-4 cursor-pointer"
              >
                {installLabel(language)}
              </button>
            )}
          </div>
        </div>
      </footer>

      {installOpen && <InstallApp language={language} onClose={() => setInstallOpen(false)} />}

      <ActivePracticeModal
        practice={activePractice}
        language={language}
        customPacks={customPacks}
        onClose={() => setActivePractice(null)}
        onApplySoundPreset={handleApplySoundPreset}
        onComplete={handleCompleteSession}
      />

      <AuthModal
        isOpen={authModalOpen}
        language={language}
        customPacks={customPacks}
        user={user}
        pendingPlanAfterAuth={pendingPlanAfterAuth}
        onClose={() => {
          setAuthModalOpen(false);
          setPendingPlanAfterAuth(null);
        }}
        onAuthSuccess={(t, u) => void handleAuthSuccess(t, u)}
        onLogout={handleLogout}
      />

      <LanguageModal
        isOpen={languageModalOpen}
        language={language}
        customPacks={customPacks}
        onClose={() => setLanguageModalOpen(false)}
        onSelectLanguage={(lang) => setLanguage(lang)}
        onSaveCustomPack={(pack) => setCustomPacks((prev) => [...prev, pack])}
        onDeleteCustomPack={(id) => {
          setCustomPacks((prev) => prev.filter((p) => p.id !== id));
          if (language === id) setLanguage('ky');
        }}
      />
    </div>
  );
}
