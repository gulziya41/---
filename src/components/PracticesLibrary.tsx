import React, { useMemo, useState } from 'react';
import { Play } from 'lucide-react';
import { GUIDED_PRACTICES } from '../data/meditationData';
import {
  CustomLanguagePack,
  GuidedPractice,
  Language,
  PracticeCategory,
} from '../types/meditation';
import { getCopy, getCustomPack, resolveField } from '../utils/i18n';

interface PracticesLibraryProps {
  language: Language;
  customPacks: CustomLanguagePack[];
  onSelectPractice: (practice: GuidedPractice) => void;
}

const CATEGORIES: PracticeCategory[] = ['all', 'breath', 'calm', 'sleep', 'focus'];

export const PracticesLibrary: React.FC<PracticesLibraryProps> = ({
  language,
  customPacks,
  onSelectPractice,
}) => {
  const copy = getCopy(language, customPacks);
  const customPack = getCustomPack(language, customPacks);
  const [activeCategory, setActiveCategory] = useState<PracticeCategory>('all');
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const filteredPractices = useMemo(() => {
    if (activeCategory === 'all') return GUIDED_PRACTICES;
    return GUIDED_PRACTICES.filter((p) => p.category === activeCategory);
  }, [activeCategory]);

  return (
    <section
      id="practices"
      className="border-t border-[#CFDAD0] dark:border-[#22342C] bg-[#F1F5F0] dark:bg-[#0B1310]"
    >
      <div className="mx-auto max-w-6xl px-6 py-16">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <h2 className="font-editorial text-3xl sm:text-4xl font-medium text-[#122019] dark:text-[#ECF2EC]">
              {copy.practicesTitle}
            </h2>
            <p className="mt-2 max-w-xl text-sm sm:text-base text-[#46594E] dark:text-[#94AA9D]">
              {copy.practicesLead}
            </p>
          </div>

          <div
            role="group"
            aria-label="Practice categories"
            className="flex flex-wrap items-center gap-1 rounded-xl bg-[#E4ECE3] dark:bg-[#121D19] p-1 border border-[#CFDAD0] dark:border-[#22342C]"
          >
            {CATEGORIES.map((cat) => {
              const active = activeCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat)}
                  className={`min-h-[38px] rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#FAFBF9] dark:bg-[#1E2E27] text-[#122019] dark:text-[#ECF2EC] shadow-xs'
                      : 'text-[#46594E] dark:text-[#94AA9D] hover:text-[#122019] dark:hover:text-[#ECF2EC]'
                  }`}
                >
                  {copy.categories[cat]}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredPractices.map((practice) => {
            const hasImage = Boolean(practice.imageUrl) && !failedImages[practice.id];
            const pTitle = resolveField(
              practice.title,
              language,
              customPack?.practices?.[practice.id]?.title
            );
            const pDesc = resolveField(
              practice.description,
              language,
              customPack?.practices?.[practice.id]?.description
            );

            return (
              <article
                key={practice.id}
                className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-[#CFDAD0] dark:border-[#22342C] bg-[#FAFBF9] dark:bg-[#121D19] transition-colors hover:border-[#19543E]/55 dark:hover:border-[#6DB894]/55"
              >
                <div>
                  {hasImage ? (
                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#E4ECE3] dark:bg-[#172520]">
                      <img
                        src={practice.imageUrl}
                        alt={pTitle}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setFailedImages((prev) => ({ ...prev, [practice.id]: true }))
                        }
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                      />
                    </div>
                  ) : (
                    <div className="relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden bg-gradient-to-br from-[#E4ECE3] to-[#D6E2D8] dark:from-[#172520] dark:to-[#0E1814] border-b border-[#CFDAD0] dark:border-[#22342C]">
                      <svg
                        viewBox="0 0 180 120"
                        className="h-28 w-40 text-[#19543E]/35 dark:text-[#6DB894]/40"
                        fill="none"
                        aria-hidden="true"
                      >
                        <circle cx="90" cy="60" r="44" stroke="currentColor" strokeWidth="1" />
                        <circle cx="90" cy="60" r="30" stroke="currentColor" strokeWidth="1" />
                        <circle cx="90" cy="60" r="16" stroke="currentColor" strokeWidth="1.2" />
                      </svg>
                      <span className="absolute bottom-3 left-5 font-mono text-xs tabular-nums text-[#46594E] dark:text-[#94AA9D]">
                        {practice.indexLabel}
                      </span>
                    </div>
                  )}

                  <div className="p-6">
                    <div className="flex items-center gap-2 text-xs text-[#46594E] dark:text-[#94AA9D]">
                      <span className="font-mono tabular-nums">{practice.indexLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {practice.durationMinutes} {copy.minutesUnit}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{copy.categories[practice.category]}</span>
                    </div>

                    <h3 className="mt-2.5 font-editorial text-xl font-medium leading-snug text-[#122019] dark:text-[#ECF2EC]">
                      {pTitle}
                    </h3>

                    <p className="mt-2 text-sm leading-relaxed text-[#46594E] dark:text-[#94AA9D]">
                      {pDesc}
                    </p>
                  </div>
                </div>

                <div className="border-t border-[#CFDAD0]/70 dark:border-[#22342C] px-6 py-4">
                  <button
                    type="button"
                    onClick={() => onSelectPractice(practice)}
                    className="flex min-h-[40px] w-full items-center justify-center gap-2 rounded-xl bg-[#E4ECE3] dark:bg-[#1A2822] px-4 py-2 text-xs font-semibold text-[#122019] dark:text-[#ECF2EC] hover:bg-[#19543E] hover:text-white dark:hover:bg-[#6DB894] dark:hover:text-[#0B1310] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Play className="h-3.5 w-3.5" />
                    <span>{copy.beginPractice}</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
};
