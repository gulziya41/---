import React, { useState } from 'react';
import { LogOut, User as UserIcon, X } from 'lucide-react';
import { GENERATED_IMAGES } from '../data/meditationData';
import { CustomLanguagePack, Language, PlanTier, UserProfile } from '../types/meditation';
import { getCopy } from '../utils/i18n';

interface AuthModalProps {
  isOpen: boolean;
  language: Language;
  customPacks: CustomLanguagePack[];
  user: UserProfile | null;
  pendingPlanAfterAuth: PlanTier | null;
  onClose: () => void;
  onAuthSuccess: (token: string, user: UserProfile) => void;
  onLogout: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  language,
  customPacks,
  user,
  pendingPlanAfterAuth,
  onClose,
  onAuthSuccess,
  onLogout,
}) => {
  const copy = getCopy(language, customPacks);
  const [tab, setTab] = useState<'register' | 'login'>('register');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);

    try {
      const endpoint = tab === 'register' ? '/api/auth/register' : '/api/auth/login';
      const body =
        tab === 'register'
          ? { name: name.trim(), email: email.trim(), password }
          : { email: email.trim(), password };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = (await res.json()) as {
        token?: string;
        user?: UserProfile;
        error?: string;
      };

      if (!res.ok || !data.token || !data.user) {
        setErrorMsg(data.error || 'Ката кетти');
        return;
      }

      setPassword('');
      onAuthSuccess(data.token, data.user);
    } catch {
      setErrorMsg('Серверге туташууда ката кетти');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4"
    >
      <div className="relative w-full max-w-md rounded-3xl border border-[#CFDAD0] dark:border-[#22342C] bg-[#F1F5F0] dark:bg-[#0E1814] p-6 sm:p-8 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <h2
            id="auth-modal-title"
            className="font-editorial text-2xl font-medium text-[#122019] dark:text-[#ECF2EC]"
          >
            {user
              ? copy.authProfileTitle
              : tab === 'register'
                ? copy.authRegisterTab
                : copy.authLoginTab}
          </h2>

          <button
            type="button"
            onClick={onClose}
            aria-label={copy.close}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#CFDAD0] dark:border-[#22342C] bg-[#FAFBF9] dark:bg-[#121D19] text-[#46594E] dark:text-[#94AA9D] hover:text-[#122019] dark:hover:text-[#ECF2EC] transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {user ? (
          <div className="mt-6 space-y-5">
            <div className="flex items-center gap-4 rounded-2xl border border-[#CFDAD0] dark:border-[#22342C] bg-[#FAFBF9] dark:bg-[#121D19] p-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#19543E]/25 dark:border-[#6DB894]/35 bg-[#19543E]/10 dark:bg-[#6DB894]/15 text-[#19543E] dark:text-[#6DB894]">
                {!avatarFailed ? (
                  <img
                    src={GENERATED_IMAGES.appAvatar}
                    alt={user.name}
                    referrerPolicy="no-referrer"
                    onError={() => setAvatarFailed(true)}
                    className="h-full w-full scale-125 object-cover"
                  />
                ) : (
                  <UserIcon className="h-5 w-5" />
                )}
              </div>
              <div className="min-w-0">
                <div className="truncate text-base font-semibold text-[#122019] dark:text-[#ECF2EC]">
                  {user.name}
                </div>
                <div className="truncate text-xs text-[#46594E] dark:text-[#94AA9D]">
                  {user.email}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between rounded-2xl border border-[#CFDAD0] dark:border-[#22342C] bg-[#FAFBF9] dark:bg-[#121D19] px-4 py-3.5 text-sm">
              <span className="text-[#46594E] dark:text-[#94AA9D]">{copy.authCurrentPlan}</span>
              <span className="font-semibold text-[#19543E] dark:text-[#6DB894]">
                {user.plan === 'free' ? copy.freePlanName : copy.proPlanName}
              </span>
            </div>

            <button
              type="button"
              onClick={onLogout}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[#CFDAD0] dark:border-[#22342C] bg-[#FAFBF9] dark:bg-[#121D19] px-4 py-2.5 text-sm font-medium text-[#122019] dark:text-[#ECF2EC] hover:bg-[#E4ECE3] dark:hover:bg-[#1A2822] transition-colors cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              <span>{copy.authLogout}</span>
            </button>
          </div>
        ) : (
          <div className="mt-5">
            {pendingPlanAfterAuth && pendingPlanAfterAuth !== 'free' && (
              <div className="mb-4 rounded-xl border border-[#19543E]/30 dark:border-[#6DB894]/40 bg-[#19543E]/8 dark:bg-[#6DB894]/12 px-4 py-2.5 text-xs text-[#19543E] dark:text-[#6DB894]">
                {copy.upgradeCta} · {copy.proPlanName}
              </div>
            )}

            <div className="grid grid-cols-2 gap-1 rounded-xl bg-[#E4ECE3] dark:bg-[#121D19] p-1 border border-[#CFDAD0] dark:border-[#22342C]">
              <button
                type="button"
                onClick={() => {
                  setTab('register');
                  setErrorMsg(null);
                }}
                className={`min-h-[38px] rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  tab === 'register'
                    ? 'bg-[#FAFBF9] dark:bg-[#1E2E27] text-[#122019] dark:text-[#ECF2EC] shadow-xs'
                    : 'text-[#46594E] dark:text-[#94AA9D]'
                }`}
              >
                {copy.authRegisterTab}
              </button>
              <button
                type="button"
                onClick={() => {
                  setTab('login');
                  setErrorMsg(null);
                }}
                className={`min-h-[38px] rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  tab === 'login'
                    ? 'bg-[#FAFBF9] dark:bg-[#1E2E27] text-[#122019] dark:text-[#ECF2EC] shadow-xs'
                    : 'text-[#46594E] dark:text-[#94AA9D]'
                }`}
              >
                {copy.authLoginTab}
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              {tab === 'register' && (
                <div>
                  <label className="block text-xs font-medium text-[#46594E] dark:text-[#94AA9D]">
                    {copy.authNameLabel}
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={60}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Айпери"
                    className="mt-1.5 w-full rounded-xl border border-[#CFDAD0] dark:border-[#22342C] bg-[#FAFBF9] dark:bg-[#121D19] px-4 py-2.5 text-sm text-[#122019] dark:text-[#ECF2EC]"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-[#46594E] dark:text-[#94AA9D]">
                  {copy.authEmailLabel}
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="mt-1.5 w-full rounded-xl border border-[#CFDAD0] dark:border-[#22342C] bg-[#FAFBF9] dark:bg-[#121D19] px-4 py-2.5 text-sm text-[#122019] dark:text-[#ECF2EC]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#46594E] dark:text-[#94AA9D]">
                  {copy.authPasswordLabel}
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  maxLength={128}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[#CFDAD0] dark:border-[#22342C] bg-[#FAFBF9] dark:bg-[#121D19] px-4 py-2.5 text-sm text-[#122019] dark:text-[#ECF2EC]"
                />
              </div>

              {errorMsg && (
                <div className="rounded-xl border border-red-300 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 px-3.5 py-2.5 text-xs text-red-700 dark:text-red-300">
                  {errorMsg}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="min-h-[44px] w-full rounded-xl bg-[#19543E] dark:bg-[#6DB894] px-5 py-2.5 text-sm font-medium text-white dark:text-[#0B1310] hover:bg-[#134030] dark:hover:bg-[#80C7A5] transition-colors cursor-pointer disabled:opacity-60"
              >
                {tab === 'register' ? copy.authSubmitRegister : copy.authSubmitLogin}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};
