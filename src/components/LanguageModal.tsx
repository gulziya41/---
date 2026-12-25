import React, { useState } from 'react';
import { Check, Globe, Loader2, Trash2, X } from 'lucide-react';
import { buildTranslatableSourcePack, UI_COPY } from '../data/meditationData';
import { CustomLanguagePack, Language } from '../types/meditation';
import { getCopy } from '../utils/i18n';

interface LanguageModalProps {
  isOpen: boolean;
  language: Language;
  customPacks: CustomLanguagePack[];
  onClose: () => void;
  onSelectLanguage: (lang: Language) => void;
  onSaveCustomPack: (pack: CustomLanguagePack) => void;
  onDeleteCustomPack: (id: string) => void;
}

const SUGGESTED_LANGUAGES = [
  'Қазақша',
  'Oʻzbekcha',
  'Türkçe',
  'Deutsch',
  'Français',
  'Español',
  '日本語',
  '한국어',
  'العربية',
];

export const LanguageModal: React.FC<LanguageModalProps> = ({
  isOpen,
  language,
  customPacks,
  onClose,
  onSelectLanguage,
  onSaveCustomPack,
  onDeleteCustomPack,
}) => {
  const copy = getCopy(language, customPacks);
  const [mode, setMode] = useState<'auto' | 'manual'>('auto');
  const [targetName, setTargetName] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Manual editor fields initialized from current active language copy
  const [manualLangName, setManualLangName] = useState('');
  const [manualShortCode, setManualShortCode] = useState('');
  const [manualHeroTitle, setManualHeroTitle] = useState(copy.heroTitle);
  const [manualHeroSubtitle, setManualHeroSubtitle] = useState(copy.heroSubtitle);
  const [manualInhale, setManualInhale] = useState(copy.phaseInhale);
  const [manualHold, setManualHold] = useState(copy.phaseHold);
  const [manualExhale, setManualExhale] = useState(copy.phaseExhale);
  const [manualStartBtn, setManualStartBtn] = useState(copy.startBreath);

  if (!isOpen) return null;

  const handleAutoTranslate = async (langQuery?: string) => {
    const langToUse = (langQuery ?? targetName).trim();
    if (langToUse.length < 2) {
      setErrorMsg('Тилдин аталышын жазыңыз (мисалы: Türkçe)');
      return;
    }

    setErrorMsg(null);
    setLoading(true);
    try {
      const sourcePack = buildTranslatableSourcePack();
      const res = await fetch('/api/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetLanguage: langToUse,
          sourcePack,
        }),
      });
      const data = (await res.json()) as {
        translated?: CustomLanguagePack;
        error?: string;
      };

      if (!res.ok || !data.translated || !data.translated.ui) {
        setErrorMsg(data.error || 'Которуу учурунда ката кетти');
        return;
      }

      const id = `custom-${Date.now()}`;
      const pack: CustomLanguagePack = {
        ...sourcePack,
        ...data.translated,
        id,
        languageName: langToUse,
        shortCode: (data.translated.shortCode || langToUse.slice(0, 2)).toUpperCase().slice(0, 4),
        ui: {
          ...UI_COPY.en,
          ...data.translated.ui,
        },
      };

      onSaveCustomPack(pack);
      onSelectLanguage(id);
      setTargetName('');
      onClose();
    } catch {
      setErrorMsg('Серверге туташууда ката кетти');
    } finally {
      setLoading(false);
    }
  };

  const handleManualSave = (e: React.FormEvent) => {
    e.preventDefault();
    const label = manualLangName.trim();
    if (label.length < 2) {
      setErrorMsg('Тилдин аталышын жазыңыз');
      return;
    }

    const base = buildTranslatableSourcePack();
    const id = `custom-${Date.now()}`;
    const pack: CustomLanguagePack = {
      ...base,
      id,
      languageName: label,
      shortCode: (manualShortCode.trim() || label.slice(0, 2)).toUpperCase().slice(0, 4),
      ui: {
        ...copy,
        heroTitle: manualHeroTitle.trim() || copy.heroTitle,
        heroSubtitle: manualHeroSubtitle.trim() || copy.heroSubtitle,
        phaseInhale: manualInhale.trim() || copy.phaseInhale,
        phaseHold: manualHold.trim() || copy.phaseHold,
        phaseExhale: manualExhale.trim() || copy.phaseExhale,
        startBreath: manualStartBtn.trim() || copy.startBreath,
      },
    };

    onSaveCustomPack(pack);
    onSelectLanguage(id);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="lang-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4"
    >
      <div className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-[#CFDAD0] dark:border-[#22342C] bg-[#F1F5F0] dark:bg-[#0E1814] p-6 sm:p-8 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Globe className="h-5 w-5 text-[#19543E] dark:text-[#6DB894]" />
            <h2
              id="lang-modal-title"
              className="font-editorial text-2xl font-medium text-[#122019] dark:text-[#ECF2EC]"
            >
              {copy.translateButtonLabel}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={copy.close}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#CFDAD0] dark:border-[#22342C] bg-[#FAFBF9] dark:bg-[#121D19] text-[#46594E] dark:text-[#94AA9D] hover:text-[#122019] dark:hover:text-[#ECF2EC] transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Saved Custom Languages */}
        {customPacks.length > 0 && (
          <div className="mt-5 rounded-2xl border border-[#CFDAD0] dark:border-[#22342C] bg-[#FAFBF9] dark:bg-[#121D19] p-4">
            <div className="text-xs font-medium text-[#46594E] dark:text-[#94AA9D]">
              Кошулган тилдер / Saved languages
            </div>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {customPacks.map((pack) => {
                const active = language === pack.id;
                return (
                  <div
                    key={pack.id}
                    className={`flex items-center gap-1 rounded-lg border pl-2.5 pr-1 py-1 text-xs font-medium ${
                      active
                        ? 'border-[#19543E] dark:border-[#6DB894] bg-[#19543E]/10 dark:bg-[#6DB894]/15 text-[#19543E] dark:text-[#6DB894]'
                        : 'border-[#CFDAD0] dark:border-[#22342C] text-[#122019] dark:text-[#ECF2EC]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onSelectLanguage(pack.id);
                        onClose();
                      }}
                      className="flex items-center gap-1.5 cursor-pointer"
                    >
                      {active && <Check className="h-3 w-3" />}
                      <span>{pack.languageName}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteCustomPack(pack.id)}
                      aria-label={`Delete ${pack.languageName}`}
                      className="ml-1 rounded p-1 text-[#46594E] hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Mode Switch */}
        <div className="mt-5 grid grid-cols-2 gap-1 rounded-xl bg-[#E4ECE3] dark:bg-[#121D19] p-1 border border-[#CFDAD0] dark:border-[#22342C]">
          <button
            type="button"
            onClick={() => {
              setMode('auto');
              setErrorMsg(null);
            }}
            className={`min-h-[38px] rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              mode === 'auto'
                ? 'bg-[#FAFBF9] dark:bg-[#1E2E27] text-[#122019] dark:text-[#ECF2EC] shadow-xs'
                : 'text-[#46594E] dark:text-[#94AA9D]'
            }`}
          >
            Автоматтык котормо
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('manual');
              setErrorMsg(null);
            }}
            className={`min-h-[38px] rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              mode === 'manual'
                ? 'bg-[#FAFBF9] dark:bg-[#1E2E27] text-[#122019] dark:text-[#ECF2EC] shadow-xs'
                : 'text-[#46594E] dark:text-[#94AA9D]'
            }`}
          >
            Кол менен түзөтүү
          </button>
        </div>

        {mode === 'auto' ? (
          <div className="mt-5 space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#46594E] dark:text-[#94AA9D]">
                Кайсы тилге которгуңуз келет? / Target language
              </label>
              <div className="mt-1.5 flex gap-2">
                <input
                  type="text"
                  value={targetName}
                  onChange={(e) => setTargetName(e.target.value)}
                  placeholder="Мисалы: Қазақша, Türkçe, Deutsch, 日本語..."
                  className="flex-1 rounded-xl border border-[#CFDAD0] dark:border-[#22342C] bg-[#FAFBF9] dark:bg-[#121D19] px-4 py-2.5 text-sm text-[#122019] dark:text-[#ECF2EC]"
                />
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => void handleAutoTranslate()}
                  className="flex min-h-[44px] items-center gap-2 rounded-xl bg-[#19543E] dark:bg-[#6DB894] px-5 py-2.5 text-sm font-medium text-white dark:text-[#0B1310] hover:bg-[#134030] dark:hover:bg-[#80C7A5] transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
                >
                  {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>Которуу</span>
                </button>
              </div>
            </div>

            <div>
              <div className="text-xs text-[#46594E] dark:text-[#94AA9D]">
                Тез тандоо / Quick pick:
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                {SUGGESTED_LANGUAGES.map((langName) => (
                  <button
                    key={langName}
                    type="button"
                    disabled={loading}
                    onClick={() => {
                      setTargetName(langName);
                      void handleAutoTranslate(langName);
                    }}
                    className="rounded-lg border border-[#CFDAD0] dark:border-[#22342C] bg-[#FAFBF9] dark:bg-[#121D19] px-3 py-1.5 text-xs font-medium text-[#122019] dark:text-[#ECF2EC] hover:border-[#19543E] dark:hover:border-[#6DB894] transition-colors cursor-pointer disabled:opacity-60"
                  >
                    {langName}
                  </button>
                ))}
              </div>
            </div>

            {errorMsg && (
              <div className="rounded-xl border border-red-300 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 px-3.5 py-2.5 text-xs text-red-700 dark:text-red-300">
                {errorMsg}
              </div>
            )}
          </div>
        ) : (
          <form onSubmit={handleManualSave} className="mt-5 space-y-3.5">
            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-2">
                <label className="block text-xs font-medium text-[#46594E] dark:text-[#94AA9D]">
                  Тилдин аталышы
                </label>
                <input
                  type="text"
                  required
                  value={manualLangName}
                  onChange={(e) => setManualLangName(e.target.value)}
                  placeholder="Мисалы: Менин тилим"
                  className="mt-1 w-full rounded-xl border border-[#CFDAD0] dark:border-[#22342C] bg-[#FAFBF9] dark:bg-[#121D19] px-3.5 py-2 text-sm text-[#122019] dark:text-[#ECF2EC]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#46594E] dark:text-[#94AA9D]">
                  Код
                </label>
                <input
                  type="text"
                  maxLength={4}
                  value={manualShortCode}
                  onChange={(e) => setManualShortCode(e.target.value)}
                  placeholder="MY"
                  className="mt-1 w-full rounded-xl border border-[#CFDAD0] dark:border-[#22342C] bg-[#FAFBF9] dark:bg-[#121D19] px-3.5 py-2 text-sm uppercase text-[#122019] dark:text-[#ECF2EC]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#46594E] dark:text-[#94AA9D]">
                Башкы аталыш
              </label>
              <input
                type="text"
                value={manualHeroTitle}
                onChange={(e) => setManualHeroTitle(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#CFDAD0] dark:border-[#22342C] bg-[#FAFBF9] dark:bg-[#121D19] px-3.5 py-2 text-sm text-[#122019] dark:text-[#ECF2EC]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#46594E] dark:text-[#94AA9D]">
                Кыскача сүрөттөмө
              </label>
              <input
                type="text"
                value={manualHeroSubtitle}
                onChange={(e) => setManualHeroSubtitle(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#CFDAD0] dark:border-[#22342C] bg-[#FAFBF9] dark:bg-[#121D19] px-3.5 py-2 text-sm text-[#122019] dark:text-[#ECF2EC]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#46594E] dark:text-[#94AA9D]">
                  Дем алуу
                </label>
                <input
                  type="text"
                  value={manualInhale}
                  onChange={(e) => setManualInhale(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#CFDAD0] dark:border-[#22342C] bg-[#FAFBF9] dark:bg-[#121D19] px-3.5 py-2 text-sm text-[#122019] dark:text-[#ECF2EC]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#46594E] dark:text-[#94AA9D]">
                  Кармоо
                </label>
                <input
                  type="text"
                  value={manualHold}
                  onChange={(e) => setManualHold(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#CFDAD0] dark:border-[#22342C] bg-[#FAFBF9] dark:bg-[#121D19] px-3.5 py-2 text-sm text-[#122019] dark:text-[#ECF2EC]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#46594E] dark:text-[#94AA9D]">
                  Дем чыгаруу
                </label>
                <input
                  type="text"
                  value={manualExhale}
                  onChange={(e) => setManualExhale(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#CFDAD0] dark:border-[#22342C] bg-[#FAFBF9] dark:bg-[#121D19] px-3.5 py-2 text-sm text-[#122019] dark:text-[#ECF2EC]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#46594E] dark:text-[#94AA9D]">
                  Баштоо баскычы
                </label>
                <input
                  type="text"
                  value={manualStartBtn}
                  onChange={(e) => setManualStartBtn(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#CFDAD0] dark:border-[#22342C] bg-[#FAFBF9] dark:bg-[#121D19] px-3.5 py-2 text-sm text-[#122019] dark:text-[#ECF2EC]"
                />
              </div>
            </div>

            {errorMsg && (
              <div className="rounded-xl border border-red-300 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 px-3.5 py-2.5 text-xs text-red-700 dark:text-red-300">
                {errorMsg}
              </div>
            )}

            <button
              type="submit"
              className="min-h-[44px] w-full rounded-xl bg-[#19543E] dark:bg-[#6DB894] px-5 py-2.5 text-sm font-medium text-white dark:text-[#0B1310] hover:bg-[#134030] dark:hover:bg-[#80C7A5] transition-colors cursor-pointer"
            >
              Сактоо жана колдонуу
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
