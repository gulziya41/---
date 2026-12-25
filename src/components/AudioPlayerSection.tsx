import React, { useMemo } from 'react';
import {
  Lock,
  Pause,
  Play,
  Repeat,
  SkipBack,
  SkipForward,
  Volume2,
} from 'lucide-react';
import { AUDIO_TRACKS } from '../data/meditationData';
import { AudioTrack, CustomLanguagePack, Language } from '../types/meditation';
import { getCopy, getCustomPack, resolveField } from '../utils/i18n';

interface AudioPlayerSectionProps {
  language: Language;
  customPacks: CustomLanguagePack[];
  isPremiumUser: boolean;
  activeTrack: AudioTrack;
  isPlaying: boolean;
  elapsedSeconds: number;
  volume: number;
  isLooping: boolean;
  onSelectTrack: (track: AudioTrack) => void;
  onTogglePlay: () => void;
  onSeek: (seconds: number) => void;
  onNext: () => void;
  onPrev: () => void;
  onVolumeChange: (val: number) => void;
  onToggleLoop: () => void;
  onRequestPremium: () => void;
}

function formatTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

export const AudioPlayerSection: React.FC<AudioPlayerSectionProps> = ({
  language,
  customPacks,
  isPremiumUser,
  activeTrack,
  isPlaying,
  elapsedSeconds,
  volume,
  isLooping,
  onSelectTrack,
  onTogglePlay,
  onSeek,
  onNext,
  onPrev,
  onVolumeChange,
  onToggleLoop,
  onRequestPremium,
}) => {
  const copy = getCopy(language, customPacks);
  const customPack = getCustomPack(language, customPacks);

  const activeCueIndex = useMemo(() => {
    const sorted = [...activeTrack.cues].sort((a, b) => a.atSecond - b.atSecond);
    let idx = 0;
    sorted.forEach((c, i) => {
      if (elapsedSeconds >= c.atSecond) idx = i;
    });
    return idx;
  }, [activeTrack, elapsedSeconds]);

  const activeCueObj = activeTrack.cues[activeCueIndex] ?? activeTrack.cues[0];
  const activeCueText = activeCueObj
    ? resolveField(
        activeCueObj.text,
        language,
        customPack?.tracks?.[activeTrack.id]?.cues?.[activeCueIndex]
      )
    : '';

  const activeTitle = resolveField(
    activeTrack.title,
    language,
    customPack?.tracks?.[activeTrack.id]?.title
  );
  const activeStyle = resolveField(
    activeTrack.narratorOrStyle,
    language,
    customPack?.tracks?.[activeTrack.id]?.narratorOrStyle
  );
  const activeCategory = resolveField(
    activeTrack.category,
    language,
    customPack?.tracks?.[activeTrack.id]?.category
  );

  const progressPct = Math.min(
    100,
    Math.max(0, (elapsedSeconds / activeTrack.durationSeconds) * 100)
  );
  const lockedCurrent = activeTrack.isPremium && !isPremiumUser;

  return (
    <section
      id="audio"
      className="border-t border-[#CFDAD0] dark:border-[#22342C] bg-[#E6EEE5]/55 dark:bg-[#0B1310]"
    >
      <div className="mx-auto max-w-6xl px-6 py-16">
        <div className="max-w-2xl">
          <h2 className="font-editorial text-3xl sm:text-4xl font-medium text-[#122019] dark:text-[#ECF2EC]">
            {copy.audioTitle}
          </h2>
          <p className="mt-2 text-sm sm:text-base text-[#46594E] dark:text-[#94AA9D]">
            {copy.audioLead}
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-stretch">
          <div className="flex flex-col justify-between rounded-2xl border border-[#CFDAD0] dark:border-[#22342C] bg-[#FAFBF9] dark:bg-[#121D19] p-6 sm:p-8 lg:col-span-6">
            <div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-xs font-medium text-[#1D6B68] dark:text-[#5EB0AD]">
                  {copy.nowPlaying}
                </span>
                <span className="font-mono text-xs tabular-nums text-[#46594E] dark:text-[#94AA9D]">
                  {activeTrack.indexLabel} · {activeCategory}
                </span>
              </div>

              <div className="mt-5 flex items-center gap-5">
                <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-2xl border border-[#CFDAD0] dark:border-[#22342C] bg-[#E4ECE3] dark:bg-[#172520]">
                  {activeTrack.coverImage ? (
                    <img
                      src={activeTrack.coverImage}
                      alt={activeTitle}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center font-editorial text-lg text-[#46594E]">
                      {activeTrack.indexLabel}
                    </div>
                  )}
                </div>

                <div className="min-w-0">
                  <h3 className="font-editorial text-2xl font-medium leading-snug text-[#122019] dark:text-[#ECF2EC]">
                    {activeTitle}
                  </h3>
                  <p className="mt-1 text-xs sm:text-sm text-[#46594E] dark:text-[#94AA9D]">
                    {activeStyle}
                  </p>
                </div>
              </div>

              {activeCueText && (
                <div className="mt-6 rounded-xl border border-[#CFDAD0]/80 dark:border-[#22342C] bg-[#F1F5F0] dark:bg-[#0D1613] px-4 py-3.5">
                  <p className="font-editorial text-base italic leading-relaxed text-[#122019] dark:text-[#ECF2EC]">
                    “{activeCueText}”
                  </p>
                </div>
              )}
            </div>

            <div className="mt-8">
              <div className="flex items-center justify-between font-mono text-xs tabular-nums text-[#46594E] dark:text-[#94AA9D]">
                <span>{formatTime(elapsedSeconds)}</span>
                <span>{formatTime(activeTrack.durationSeconds)}</span>
              </div>

              <input
                type="range"
                min={0}
                max={activeTrack.durationSeconds}
                step={1}
                value={elapsedSeconds}
                aria-label="Track progress"
                onChange={(e) => onSeek(Number(e.target.value))}
                className="calm-slider mt-2 w-full"
                style={{
                  background: `linear-gradient(to right, currentColor ${progressPct}%, transparent ${progressPct}%)`,
                }}
              />

              <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onPrev}
                    aria-label="Previous track"
                    className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#CFDAD0] dark:border-[#22342C] text-[#122019] dark:text-[#ECF2EC] hover:bg-[#E4ECE3] dark:hover:bg-[#1B2A23] transition-colors cursor-pointer"
                  >
                    <SkipBack className="h-4 w-4" />
                  </button>

                  {lockedCurrent ? (
                    <button
                      type="button"
                      onClick={onRequestPremium}
                      className="flex min-h-[44px] items-center gap-2 rounded-xl bg-[#19543E] dark:bg-[#6DB894] px-5 py-2.5 text-sm font-medium text-white dark:text-[#0B1310] hover:bg-[#134030] dark:hover:bg-[#80C7A5] transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Lock className="h-4 w-4" />
                      <span>{copy.unlockWithPremium}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={onTogglePlay}
                      aria-label={isPlaying ? copy.pause : copy.startBreath}
                      className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#19543E] dark:bg-[#6DB894] text-white dark:text-[#0B1310] hover:bg-[#134030] dark:hover:bg-[#80C7A5] transition-colors cursor-pointer"
                    >
                      {isPlaying ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5 ml-0.5" />}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={onNext}
                    aria-label="Next track"
                    className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#CFDAD0] dark:border-[#22342C] text-[#122019] dark:text-[#ECF2EC] hover:bg-[#E4ECE3] dark:hover:bg-[#1B2A23] transition-colors cursor-pointer"
                  >
                    <SkipForward className="h-4 w-4" />
                  </button>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={onToggleLoop}
                    aria-label={copy.loopLabel}
                    aria-pressed={isLooping}
                    className={`flex h-10 w-10 items-center justify-center rounded-xl border transition-colors cursor-pointer ${
                      isLooping
                        ? 'border-[#1D6B68] dark:border-[#5EB0AD] bg-[#1D6B68]/10 dark:bg-[#5EB0AD]/15 text-[#1D6B68] dark:text-[#5EB0AD]'
                        : 'border-[#CFDAD0] dark:border-[#22342C] text-[#46594E] dark:text-[#94AA9D]'
                    }`}
                  >
                    <Repeat className="h-4 w-4" />
                  </button>

                  <div className="flex items-center gap-2">
                    <Volume2 className="h-4 w-4 text-[#46594E] dark:text-[#94AA9D]" />
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.02}
                      value={volume}
                      aria-label={copy.volumeLabel}
                      onChange={(e) => onVolumeChange(Number(e.target.value))}
                      className="calm-slider w-20 sm:w-24"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-col rounded-2xl border border-[#CFDAD0] dark:border-[#22342C] bg-[#FAFBF9] dark:bg-[#121D19] p-6 lg:col-span-6">
            <div className="flex items-center justify-between border-b border-[#CFDAD0] dark:border-[#22342C] pb-3.5">
              <h3 className="font-editorial text-xl font-medium text-[#122019] dark:text-[#ECF2EC]">
                {copy.trackListTitle}
              </h3>
              <span className="font-mono text-xs tabular-nums text-[#46594E] dark:text-[#94AA9D]">
                {AUDIO_TRACKS.length}
              </span>
            </div>

            <ul className="divide-y divide-[#CFDAD0]/75 dark:divide-[#22342C]">
              {AUDIO_TRACKS.map((track) => {
                const isSelected = track.id === activeTrack.id;
                const isLocked = track.isPremium && !isPremiumUser;
                const tTitle = resolveField(
                  track.title,
                  language,
                  customPack?.tracks?.[track.id]?.title
                );
                const tCat = resolveField(
                  track.category,
                  language,
                  customPack?.tracks?.[track.id]?.category
                );
                const tStyle = resolveField(
                  track.narratorOrStyle,
                  language,
                  customPack?.tracks?.[track.id]?.narratorOrStyle
                );

                return (
                  <li key={track.id}>
                    <button
                      type="button"
                      onClick={() => {
                        if (isLocked) {
                          onRequestPremium();
                        } else {
                          onSelectTrack(track);
                        }
                      }}
                      className={`flex w-full items-center justify-between gap-4 py-3.5 px-2 text-left transition-colors rounded-lg cursor-pointer ${
                        isSelected
                          ? 'bg-[#19543E]/8 dark:bg-[#6DB894]/12'
                          : 'hover:bg-[#F1F5F0] dark:hover:bg-[#172520]'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-3.5">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#CFDAD0] dark:border-[#22342C] bg-[#F1F5F0] dark:bg-[#0D1613] text-[#122019] dark:text-[#ECF2EC]">
                          {isLocked ? (
                            <Lock className="h-3.5 w-3.5 text-[#46594E] dark:text-[#94AA9D]" />
                          ) : isSelected && isPlaying ? (
                            <Pause className="h-3.5 w-3.5 text-[#19543E] dark:text-[#6DB894]" />
                          ) : (
                            <Play className="h-3.5 w-3.5 ml-0.5" />
                          )}
                        </span>

                        <div className="min-w-0">
                          <div className="truncate text-sm font-medium text-[#122019] dark:text-[#ECF2EC]">
                            {tTitle}
                          </div>
                          <div className="mt-0.5 flex items-center gap-2 text-xs text-[#46594E] dark:text-[#94AA9D]">
                            <span>{tCat}</span>
                            <span aria-hidden="true">·</span>
                            <span className="truncate">{tStyle}</span>
                          </div>
                        </div>
                      </div>

                      <span className="shrink-0 font-mono text-xs tabular-nums text-[#46594E] dark:text-[#94AA9D]">
                        {formatTime(track.durationSeconds)}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
};
