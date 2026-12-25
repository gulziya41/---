export type BuiltInLanguage = 'ky' | 'ru' | 'en' | 'zh';
export type Language = BuiltInLanguage | string;

export type BreathingPhaseType = 'inhale' | 'hold' | 'exhale' | 'rest';

export interface BreathingPattern {
  id: string;
  name: Record<BuiltInLanguage, string>;
  subtitle: Record<BuiltInLanguage, string>;
  description: Record<BuiltInLanguage, string>;
  inhale: number;
  hold: number;
  exhale: number;
  rest: number;
  recommendedCycles: number;
}

export type PracticeCategory = 'all' | 'breath' | 'calm' | 'sleep' | 'focus';

export interface PracticeStep {
  atPercent: number;
  cue: Record<BuiltInLanguage, string>;
}

export interface GuidedPractice {
  id: string;
  indexLabel: string;
  category: Exclude<PracticeCategory, 'all'>;
  durationMinutes: number;
  title: Record<BuiltInLanguage, string>;
  subtitle: Record<BuiltInLanguage, string>;
  description: Record<BuiltInLanguage, string>;
  imageUrl?: string;
  recommendedSoundPreset: Record<SoundLayerId, number>;
  steps: PracticeStep[];
}

export type SoundLayerId = 'rain' | 'stream' | 'wind' | 'drone' | 'hearth';

export interface SoundLayerInfo {
  id: SoundLayerId;
  name: Record<BuiltInLanguage, string>;
  detail: Record<BuiltInLanguage, string>;
}

export type MoodId = 'serene' | 'grounded' | 'tired' | 'anxious' | 'grateful';

export interface SessionRecord {
  id: string;
  dateIso: string;
  durationMinutes: number;
  practiceTitle: string;
  mood: MoodId;
  note: string;
}

export type PlanTier = 'free' | 'monthly' | 'annual';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  plan: PlanTier;
  planUpdatedAt: string | null;
  createdAt: string;
}

export interface AudioTrack {
  id: string;
  indexLabel: string;
  title: Record<BuiltInLanguage, string>;
  narratorOrStyle: Record<BuiltInLanguage, string>;
  category: Record<BuiltInLanguage, string>;
  durationSeconds: number;
  isPremium: boolean;
  coverImage?: string;
  baseFreq: number;
  harmonicRatios: number[];
  ambientBed: 'stream' | 'rain' | 'wind' | 'hearth';
  cues: { atSecond: number; text: Record<BuiltInLanguage, string> }[];
}

export interface DailyTaskItem {
  id: 'task-breath' | 'task-audio' | 'task-nature' | 'task-journal';
  title: Record<BuiltInLanguage, string>;
  subtitle: Record<BuiltInLanguage, string>;
  durationLabel: Record<BuiltInLanguage, string>;
  targetSection: 'studio' | 'audio' | 'sounds' | 'journal';
}

export interface UICopyShape {
  brand: string;
  nav: { studio: string; audio: string; tasks: string; premium: string; journal: string };
  headerCtaGuest: string;
  heroKicker: string;
  heroTitle: string;
  heroSubtitle: string;
  themeLight: string;
  themeDark: string;
  modeBreath: string;
  modeTimer: string;
  phaseInhale: string;
  phaseHold: string;
  phaseExhale: string;
  phaseRest: string;
  startBreath: string;
  pause: string;
  resume: string;
  reset: string;
  completeAndSave: string;
  cyclesLabel: string;
  minutesUnit: string;
  chimeToggle: string;
  intervalBellLabel: string;
  intervalNone: string;
  intervalEvery5: string;
  startTimer: string;
  testBowl: string;
  audioTitle: string;
  audioLead: string;
  nowPlaying: string;
  trackListTitle: string;
  premiumLocked: string;
  unlockWithPremium: string;
  loopLabel: string;
  volumeLabel: string;
  tasksTitle: string;
  tasksLead: string;
  tasksDoneCount: string;
  tasksAllDoneBanner: string;
  goToSection: string;
  practicesTitle: string;
  practicesLead: string;
  categories: Record<'all' | 'breath' | 'calm' | 'sleep' | 'focus', string>;
  beginPractice: string;
  soundsTitle: string;
  soundsLead: string;
  presetsLabel: string;
  muteAll: string;
  unmuteAll: string;
  premiumTitle: string;
  premiumLead: string;
  billingMonthly: string;
  billingAnnual: string;
  billingSaveTag: string;
  freePlanName: string;
  freePlanPrice: string;
  freePlanDesc: string;
  freeFeatures: string[];
  currentPlanBadge: string;
  proPlanName: string;
  proPlanMonthlyPrice: string;
  proPlanAnnualPrice: string;
  proPlanPeriodMonth: string;
  proPlanPeriodYear: string;
  proPlanDesc: string;
  proFeatures: string[];
  upgradeCta: string;
  proActiveLabel: string;
  switchFreeCta: string;
  journalTitle: string;
  journalLead: string;
  statMinutes: string;
  statSessions: string;
  statStreak: string;
  daysUnit: string;
  weeklyRhythm: string;
  weekdays: string[];
  checkInTitle: string;
  moodLabel: string;
  notePlaceholder: string;
  saveEntry: string;
  savedHistory: string;
  emptyHistory: string;
  deleteEntry: string;
  sessionCompleteTitle: string;
  close: string;
  activeStep: string;
  authRegisterTab: string;
  authLoginTab: string;
  authNameLabel: string;
  authEmailLabel: string;
  authPasswordLabel: string;
  authSubmitRegister: string;
  authSubmitLogin: string;
  authProfileTitle: string;
  authCurrentPlan: string;
  authLogout: string;
  authSuccessBanner: string;
  translateButtonLabel: string;
  checkInSectionTitle: string;
  checkInSectionLead: string;
  checkInQSleep: string;
  checkInQBodyHeaviness: string;
  checkInQResentment: string;
  checkInQAnger: string;
  checkInQFear: string;
  checkInQFinancialWorry: string;
  checkInQInnerPeace: string;
  checkInQBreathing: string;
  checkInHoursUnit: string;
  checkInOptNone: string;
  checkInOptMild: string;
  checkInOptYes: string;
  checkInPeaceLow: string;
  checkInPeaceHigh: string;
  checkInBreathTight: string;
  checkInBreathSteady: string;
  checkInBreathDeep: string;
  checkInSubmit: string;
  checkInUpdate: string;
  checkInSavedBanner: string;
  checkInRecentTitle: string;
  checkInEmptyHistory: string;
  checkInRecCalm: string;
  checkInRecSleep: string;
  checkInRecSteady: string;
  checkInAdviceTitle: string;
  checkInAdviceFinance: string;
  checkInAdviceResentment: string;
  checkInAdviceFear: string;
  checkInAdviceCharity: string;
  checkInGoStudio: string;
  gratitudeSectionTitle: string;
  gratitudeSectionLead: string;
  gratitudeMorningTitle: string;
  gratitudeMorningTimeLabel: string;
  gratitudeMorningPrompt: string;
  gratitudeMorningPlaceholder: string;
  gratitudeMorningChips: string[];
  gratitudeMorningSubmit: string;
  gratitudeMorningUpdate: string;
  gratitudeEveningTitle: string;
  gratitudeEveningTimeLabel: string;
  gratitudeEveningPrompt: string;
  gratitudeEveningPlaceholder: string;
  gratitudeEveningChips: string[];
  gratitudeEveningSubmit: string;
  gratitudeEveningUpdate: string;
  gratitudeSavedBanner: string;
  gratitudeRecentTitle: string;
  gratitudeEmptyHistory: string;
  gratitudeDeleteLabel: string;
  companionName: string;
  companionRole: string;
  companionMorning: string;
  companionDay: string;
  companionEvening: string;
  companionNight: string;
  companionNextMorningGratitude: string;
  companionNextCheckIn: string;
  companionNextTasks: string;
  companionNextEveningGratitude: string;
  companionAllDone: string;
  companionGoAction: string;
  companionAdviceLabel: string;
  companionDoneLabel: string;
  companionPendingLabel: string;
  goodNewsTitle: string;
  goodNewsLead: string;
  goodNewsScheduleLabel: string;
  goodNewsNextLabel: string;
  goodNewsTodayAt8: string;
  goodNewsTomorrowAt8: string;
  goodNewsRefresh: string;
  goodNewsLoading: string;
  goodNewsError: string;
  goodNewsEmpty: string;
  goodNewsSourcesTitle: string;
  goodNewsEditionLabel: string;
  goodNewsFooterLink: string;
  weatherTitle: string;
  weatherLead: string;
  weatherFeelsLike: string;
  weatherHumidity: string;
  weatherWind: string;
  weatherPrecipitation: string;
  weatherForecastTitle: string;
  weatherUseLocation: string;
  weatherLocating: string;
  weatherLocationDenied: string;
  weatherRefresh: string;
  weatherLoading: string;
  weatherError: string;
  weatherMapTitle: string;
  weatherMapRoadmap: string;
  weatherMapSatellite: string;
  weatherMapMissingKey: string;
  weatherFooterLink: string;
  footerNote: string;
}

export type CheckInThreeLevel = 'none' | 'mild' | 'yes';
export type CheckInBreathingState = 'tight' | 'steady' | 'deep';

export interface DailyCheckInRecord {
  id: string;
  dateKey: string;
  updatedAt: string;
  sleepHours: number;
  bodyHeaviness: CheckInThreeLevel;
  resentment: CheckInThreeLevel;
  anger: CheckInThreeLevel;
  fear: CheckInThreeLevel;
  financialWorry?: CheckInThreeLevel;
  innerPeace: number;
  breathingState: CheckInBreathingState;
}

export type GratitudePeriod = 'morning' | 'evening';

export interface DailyGratitudeRecord {
  id: string;
  dateKey: string;
  period: GratitudePeriod;
  text: string;
  updatedAt: string;
}

export interface GoodNewsItem {
  title: string;
  summary: string;
  category: string;
}

export interface GoodNewsSource {
  url: string;
  title?: string;
}

export interface GoodNewsDigest {
  dateKey: string;
  lang: string;
  fetchedAt: string;
  items: GoodNewsItem[];
  sources: GoodNewsSource[];
}

export interface WeatherForecastDay {
  displayDate?: { year?: number; month?: number; day?: number };
  daytimeForecast?: {
    weatherCondition?: {
      iconBaseUri?: string;
      description?: { text?: string };
      type?: string;
    };
    precipitation?: {
      probability?: { percent?: number };
    };
  };
  maxTemperature?: { degrees?: number };
  minTemperature?: { degrees?: number };
}

export interface WeatherApiResponse {
  lat: number;
  lng: number;
  fetchedAt: string;
  quotaExceeded?: boolean;
  current?: {
    isDaytime?: boolean;
    weatherCondition?: {
      iconBaseUri?: string;
      description?: { text?: string };
      type?: string;
    };
    temperature?: { degrees?: number };
    feelsLikeTemperature?: { degrees?: number };
    relativeHumidity?: number;
    precipitation?: { probability?: { percent?: number } };
    wind?: { speed?: { value?: number } };
    currentConditionsHistory?: {
      maxTemperature?: { degrees?: number };
      minTemperature?: { degrees?: number };
    };
  };
  forecastDays?: WeatherForecastDay[];
}

export interface CustomLanguagePack {
  id: string;
  languageName: string;
  shortCode: string;
  ui: UICopyShape;
  patterns: Record<string, { name: string; subtitle: string; description: string }>;
  tracks: Record<string, { title: string; narratorOrStyle: string; category: string; cues: string[] }>;
  tasks: Record<string, { title: string; subtitle: string; durationLabel: string }>;
  sounds: Record<string, { name: string; detail: string }>;
  presets: Record<string, string>;
  practices: Record<string, { title: string; subtitle: string; description: string; cues: string[] }>;
  moods: Record<string, string>;
}
