import React from 'react';
import { CloudRain, Flame, Radio, Volume2, VolumeX, Waves, Wind } from 'lucide-react';
import { SOUND_LAYERS, SOUND_PRESETS } from '../data/meditationData';
import { CustomLanguagePack, Language, SoundLayerId } from '../types/meditation';
import { getCopy, getCustomPack, resolveField } from '../utils/i18n';

interface SoundscapeMixerProps {
  language: Language;
  customPacks: CustomLanguagePack[];
  levels: Record<SoundLayerId, number>;
  isMuted: boolean;
  onChangeLevel: (layer: SoundLayerId, value: number) => void;
  onApplyPreset: (levels: Record<SoundLayerId, number>) => void;
  onToggleMute: () => void;
}

const LAYER_ICONS: Record<SoundLayerId, React.ReactNode> = {
  rain: <CloudRain className="h-4 w-4" />,
  stream: <Waves className="h-4 w-4" />,
  wind: <Wind className="h-4 w-4" />,
  drone: <Radio className="h-4 w-4" />,
  hearth: <Flame className="h-4 w-4" />,
};

export const SoundscapeMixer: React.FC<SoundscapeMixerProps> = ({
  language,
  customPacks,
  levels,
  isMuted,
  onChangeLevel,
  onApplyPreset,
  onToggleMute,
}) => {
  const copy = getCopy(language, customPacks);
  const customPack = getCustomPack(language, customPacks);

  return (
    <section
      id="sounds"
      className="border-t border-[#CFDAD0] dark:border-[#22342C] bg-[#E6EEE5]/65 dark:bg-[#0C1511]"
    >
      <div className="mx-auto max-w-6xl px-6 py-16">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <h2 className="font-editorial text-3xl sm:text-4xl font-medium text-[#122019] dark:text-[#ECF2EC]">
              {copy.soundsTitle}
            </h2>
            <p className="mt-2 max-w-xl text-sm sm:text-base text-[#46594E] dark:text-[#94AA9D]">
              {copy.soundsLead}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 text-xs text-[#46594E] dark:text-[#94AA9D]">
              {copy.presetsLabel}:
            </span>
            {SOUND_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => onApplyPreset(preset.levels)}
                className="min-h-[40px] rounded-lg border border-[#CFDAD0] dark:border-[#22342C] bg-[#FAFBF9] dark:bg-[#121D19] px-3 py-1.5 text-xs font-medium text-[#122019] dark:text-[#ECF2EC] hover:border-[#19543E] dark:hover:border-[#6DB894] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                {resolveField(preset.label, language, customPack?.presets?.[preset.id])}
              </button>
            ))}

            <button
              type="button"
              onClick={onToggleMute}
              className={`flex min-h-[40px] items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                isMuted
                  ? 'border border-[#CFDAD0] dark:border-[#22342C] bg-[#FAFBF9] dark:bg-[#121D19] text-[#46594E] dark:text-[#94AA9D]'
                  : 'bg-[#19543E] dark:bg-[#6DB894] text-white dark:text-[#0B1310]'
              }`}
            >
              {isMuted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
              <span>{isMuted ? copy.unmuteAll : copy.muteAll}</span>
            </button>
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {SOUND_LAYERS.map((layer) => {
            const val = levels[layer.id];
            const pct = Math.round(val * 100);
            const active = val > 0.01 && !isMuted;
            const isWaterLayer = layer.id === 'stream' || layer.id === 'rain';
            const sName = resolveField(layer.name, language, customPack?.sounds?.[layer.id]?.name);
            const sDetail = resolveField(
              layer.detail,
              language,
              customPack?.sounds?.[layer.id]?.detail
            );

            return (
              <div
                key={layer.id}
                className={`flex flex-col justify-between rounded-2xl border p-5 transition-colors ${
                  active
                    ? isWaterLayer
                      ? 'border-[#1D6B68]/50 dark:border-[#5EB0AD]/50 bg-[#FAFBF9] dark:bg-[#121D19]'
                      : 'border-[#19543E]/50 dark:border-[#6DB894]/50 bg-[#FAFBF9] dark:bg-[#121D19]'
                    : 'border-[#CFDAD0] dark:border-[#22342C] bg-[#FAFBF9]/85 dark:bg-[#121D19]/75'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onChangeLevel(layer.id, val > 0.01 ? 0 : 0.45)}
                      aria-label={sName}
                      className={`flex h-9 w-9 items-center justify-center rounded-xl transition-colors cursor-pointer ${
                        active
                          ? isWaterLayer
                            ? 'bg-[#1D6B68] dark:bg-[#5EB0AD] text-white dark:text-[#0B1310]'
                            : 'bg-[#19543E] dark:bg-[#6DB894] text-white dark:text-[#0B1310]'
                          : 'bg-[#E4ECE3] dark:bg-[#1A2822] text-[#46594E] dark:text-[#94AA9D]'
                      }`}
                    >
                      {LAYER_ICONS[layer.id]}
                    </button>
                    <span className="font-mono text-xs tabular-nums text-[#46594E] dark:text-[#94AA9D]">
                      {pct}%
                    </span>
                  </div>

                  <h3 className="mt-4 text-sm font-semibold text-[#122019] dark:text-[#ECF2EC]">
                    {sName}
                  </h3>
                  <p className="mt-0.5 text-xs text-[#46594E] dark:text-[#94AA9D]">{sDetail}</p>
                </div>

                <div className="mt-5">
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.01}
                    value={val}
                    aria-label={`${sName} volume`}
                    onChange={(e) => onChangeLevel(layer.id, parseFloat(e.target.value))}
                    className="calm-slider w-full"
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
