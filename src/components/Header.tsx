import React, { useState } from 'react';
import { GENERATED_IMAGES } from '../data/meditationData';
import { CustomLanguagePack, Language, UserProfile } from '../types/meditation';
import { getCopy } from '../utils/i18n';

interface HeaderProps {
  language: Language;
  customPacks: CustomLanguagePack[];
  user: UserProfile | null;
  onOpenAuth: () => void;
  children?: React.ReactNode;
}

export const Header: React.FC<HeaderProps> = ({
  language,
  customPacks,
  user,
  onOpenAuth,
  children,
}) => {
  const copy = getCopy(language, customPacks);
  const ctaLabel = user ? user.name.split(' ')[0] : copy.headerCtaGuest;
  const [avatarFailed, setAvatarFailed] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-[#CFDAD0] dark:border-[#22342C] bg-[#F1F5F0]/90 dark:bg-[#0B1310]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-6 py-3.5">
        <a
          href="#studio"
          className="flex items-center gap-2.5 font-editorial text-2xl font-semibold tracking-tight text-[#122019] dark:text-[#ECF2EC] whitespace-nowrap shrink-0"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#19543E]/25 dark:border-[#6DB894]/35 bg-[#19543E] shadow-xs">
            {!avatarFailed ? (
              <img
                src={GENERATED_IMAGES.appAvatar}
                alt={copy.brand}
                referrerPolicy="no-referrer"
                onError={() => setAvatarFailed(true)}
                className="h-full w-full scale-125 object-cover"
              />
            ) : (
              <span className="font-editorial text-sm font-semibold text-white">Д</span>
            )}
          </span>
          <span>{copy.brand}</span>
        </a>

        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-[#46594E] dark:text-[#94AA9D]"
        >
          <a
            href="#studio"
            className="hover:text-[#122019] dark:hover:text-[#ECF2EC] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            {copy.nav.studio}
          </a>
          <a
            href="#audio"
            className="hover:text-[#122019] dark:hover:text-[#ECF2EC] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            {copy.nav.audio}
          </a>
          <a
            href="#tasks"
            className="hover:text-[#122019] dark:hover:text-[#ECF2EC] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            {copy.nav.tasks}
          </a>
          <a
            href="#premium"
            className="hover:text-[#122019] dark:hover:text-[#ECF2EC] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            {copy.nav.premium}
          </a>
          <a
            href="#journal"
            className="hover:text-[#122019] dark:hover:text-[#ECF2EC] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            {copy.nav.journal}
          </a>
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onOpenAuth}
            className="max-w-[140px] truncate rounded-lg bg-[#19543E] dark:bg-[#6DB894] px-4 py-2 text-sm font-medium text-white dark:text-[#0B1310] hover:bg-[#134030] dark:hover:bg-[#80C7A5] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {ctaLabel}
          </button>
        </div>
      </div>
      {children}
    </header>
  );
};
