import React, { useState } from 'react';
import { Check } from 'lucide-react';
import { CustomLanguagePack, Language, PlanTier } from '../types/meditation';
import { getCopy } from '../utils/i18n';

interface PremiumSectionProps {
  language: Language;
  customPacks: CustomLanguagePack[];
  currentPlan: PlanTier;
  isUpgrading: boolean;
  onSelectPlan: (plan: PlanTier) => void;
}

export const PremiumSection: React.FC<PremiumSectionProps> = ({
  language,
  customPacks,
  currentPlan,
  isUpgrading,
  onSelectPlan,
}) => {
  const copy = getCopy(language, customPacks);
  const [billing, setBilling] = useState<'monthly' | 'annual'>('annual');

  const isPro = currentPlan === 'monthly' || currentPlan === 'annual';

  return (
    <section
      id="premium"
      className="border-t border-[#CFDAD0] dark:border-[#22342C] bg-[#FAFBF9] dark:bg-[#0E1814]"
    >
      <div className="mx-auto max-w-6xl px-6 py-16">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-2xl">
            <h2 className="font-editorial text-3xl sm:text-4xl font-medium text-[#122019] dark:text-[#ECF2EC]">
              {copy.premiumTitle}
            </h2>
            <p className="mt-2 text-sm sm:text-base text-[#46594E] dark:text-[#94AA9D]">
              {copy.premiumLead}
            </p>
          </div>

          <div
            role="group"
            aria-label="Billing interval"
            className="flex items-center gap-1 rounded-xl bg-[#E4ECE3] dark:bg-[#121D19] p-1 border border-[#CFDAD0] dark:border-[#22342C]"
          >
            <button
              type="button"
              onClick={() => setBilling('monthly')}
              className={`min-h-[38px] rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                billing === 'monthly'
                  ? 'bg-[#FAFBF9] dark:bg-[#1E2E27] text-[#122019] dark:text-[#ECF2EC] shadow-xs'
                  : 'text-[#46594E] dark:text-[#94AA9D]'
              }`}
            >
              {copy.billingMonthly}
            </button>
            <button
              type="button"
              onClick={() => setBilling('annual')}
              className={`min-h-[38px] rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                billing === 'annual'
                  ? 'bg-[#FAFBF9] dark:bg-[#1E2E27] text-[#122019] dark:text-[#ECF2EC] shadow-xs'
                  : 'text-[#46594E] dark:text-[#94AA9D]'
              }`}
            >
              {copy.billingAnnual} · {copy.billingSaveTag}
            </button>
          </div>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="flex flex-col justify-between rounded-2xl border border-[#CFDAD0] dark:border-[#22342C] bg-[#F1F5F0] dark:bg-[#121D19] p-7">
            <div>
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-editorial text-2xl font-medium text-[#122019] dark:text-[#ECF2EC]">
                  {copy.freePlanName}
                </h3>
                {!isPro && (
                  <span className="text-xs font-medium text-[#46594E] dark:text-[#94AA9D]">
                    {copy.currentPlanBadge}
                  </span>
                )}
              </div>

              <div className="mt-3 font-mono text-3xl font-medium tabular-nums text-[#122019] dark:text-[#ECF2EC]">
                {copy.freePlanPrice}
              </div>
              <p className="mt-2 text-sm text-[#46594E] dark:text-[#94AA9D]">
                {copy.freePlanDesc}
              </p>

              <ul className="mt-6 space-y-3 border-t border-[#CFDAD0] dark:border-[#22342C] pt-6">
                {copy.freeFeatures.map((feat) => (
                  <li key={feat} className="flex items-start gap-2.5 text-sm text-[#122019] dark:text-[#ECF2EC]">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#46594E] dark:text-[#94AA9D]" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-8">
              <button
                type="button"
                disabled={!isPro || isUpgrading}
                onClick={() => onSelectPlan('free')}
                className={`min-h-[44px] w-full rounded-xl border px-5 py-2.5 text-sm font-medium transition-colors ${
                  !isPro
                    ? 'border-[#CFDAD0] dark:border-[#22342C] text-[#46594E] dark:text-[#94AA9D] cursor-default'
                    : 'border-[#CFDAD0] dark:border-[#22342C] bg-[#FAFBF9] dark:bg-[#172520] text-[#122019] dark:text-[#ECF2EC] hover:bg-[#E4ECE3] cursor-pointer'
                }`}
              >
                {!isPro ? copy.currentPlanBadge : copy.switchFreeCta}
              </button>
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-2xl border border-[#19543E] dark:border-[#6DB894] bg-[#FAFBF9] dark:bg-[#121D19] p-7">
            <div>
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-editorial text-2xl font-medium text-[#122019] dark:text-[#ECF2EC]">
                  {copy.proPlanName}
                </h3>
                {isPro && (
                  <span className="text-xs font-semibold text-[#19543E] dark:text-[#6DB894]">
                    {copy.proActiveLabel}
                  </span>
                )}
              </div>

              <div className="mt-3 flex items-baseline gap-1.5">
                <span className="font-mono text-3xl font-medium tabular-nums text-[#122019] dark:text-[#ECF2EC]">
                  {billing === 'monthly' ? copy.proPlanMonthlyPrice : copy.proPlanAnnualPrice}
                </span>
                <span className="text-sm text-[#46594E] dark:text-[#94AA9D]">
                  {billing === 'monthly' ? copy.proPlanPeriodMonth : copy.proPlanPeriodYear}
                </span>
              </div>
              <p className="mt-2 text-sm text-[#46594E] dark:text-[#94AA9D]">
                {copy.proPlanDesc}
              </p>

              <ul className="mt-6 space-y-3 border-t border-[#CFDAD0] dark:border-[#22342C] pt-6">
                {copy.proFeatures.map((feat) => (
                  <li key={feat} className="flex items-start gap-2.5 text-sm text-[#122019] dark:text-[#ECF2EC]">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#19543E] dark:text-[#6DB894]" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-8">
              <button
                type="button"
                disabled={(isPro && currentPlan === billing) || isUpgrading}
                onClick={() => onSelectPlan(billing)}
                className={`min-h-[44px] w-full rounded-xl px-5 py-2.5 text-sm font-medium transition-colors ${
                  isPro && currentPlan === billing
                    ? 'bg-[#19543E]/15 dark:bg-[#6DB894]/20 text-[#19543E] dark:text-[#6DB894] cursor-default'
                    : 'bg-[#19543E] dark:bg-[#6DB894] text-white dark:text-[#0B1310] hover:bg-[#134030] dark:hover:bg-[#80C7A5] cursor-pointer'
                }`}
              >
                {isPro && currentPlan === billing ? copy.proActiveLabel : copy.upgradeCta}
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
