import React, { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import { AuthRoute } from '../../types/dashboard';

interface AuthViewProps {
  mode: AuthRoute;
  prefilledInviteCode: string;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onSwitchMode: (mode: AuthRoute) => void;
  onOpenOwnerPortal: () => void;
  onLogin: (phone: string, password: string) => { ok: boolean; message: string };
  onRegister: (
    phone: string,
    password: string,
    confirmPassword: string,
    inviteCode?: string
  ) => { ok: boolean; message: string };
  onNotify: (msg: string, isError?: boolean) => void;
}

export const AuthView: React.FC<AuthViewProps> = ({
  mode,
  prefilledInviteCode,
  theme,
  onToggleTheme,
  onSwitchMode,
  onOpenOwnerPortal,
  onLogin,
  onRegister,
  onNotify,
}) => {
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [inviteCode, setInviteCode] = useState(prefilledInviteCode);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (prefilledInviteCode) {
      setInviteCode(prefilledInviteCode);
    }
  }, [prefilledInviteCode]);

  useEffect(() => {
    setErrorMsg('');
  }, [mode]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (mode === 'login') {
      const res = onLogin(phone, password);
      if (!res.ok) {
        setErrorMsg(res.message);
        return;
      }
      onNotify(res.message);
      return;
    }

    const res = onRegister(phone, password, confirmPassword, inviteCode);
    if (!res.ok) {
      setErrorMsg(res.message);
      return;
    }
    onNotify(res.message);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F7F6] text-[#0F1E1B] dark:bg-[#091210] dark:text-[#F2F7F5]">
      <header className="border-b border-emerald-950/10 bg-white/95 backdrop-blur-md dark:border-emerald-900/40 dark:bg-[#0E1A17]/95">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <svg width="26" height="26" viewBox="0 0 26 26" fill="none" aria-hidden="true">
              <rect width="26" height="26" rx="8" fill="#0B6B5C" />
              <path
                d="M7.5 18.5V7.5L14.5 15.5V7.5"
                stroke="#FFFFFF"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx="18.5" cy="17.5" r="2.2" fill="#F59E0B" />
            </svg>
            <span className="font-display text-base font-bold tracking-tight text-[#0F1E1B] dark:text-white">
              Narra
            </span>
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-emerald-950/15 bg-white text-slate-600 hover:bg-emerald-50/50 transition-colors dark:border-emerald-900/60 dark:bg-[#13221E] dark:text-emerald-200"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-8">
        <div className="w-full max-w-md space-y-5">
          <section className="overflow-hidden rounded-2xl bg-gradient-to-br from-[#0B6B5C] via-[#095347] to-[#063A32] p-6 text-white shadow-sm">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-200/95">
              Narra Peso Platform
            </p>
            <h1 className="mt-1 font-display text-2xl font-bold">
              {mode === 'login' ? 'Sign in to your account' : 'Create your Narra account'}
            </h1>
            {mode === 'register' && (
              <p className="mt-1 text-xs text-emerald-100/90">
                New accounts receive an instant ₱20 welcome bonus and a unique referral code.
              </p>
            )}
          </section>

          <section className="rounded-2xl border border-emerald-950/10 bg-white p-6 shadow-2xs dark:border-emerald-900/40 dark:bg-[#0E1A17]">
            <form onSubmit={handleSubmit} className="space-y-4">
              {errorMsg && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
                >
                  {errorMsg}
                </div>
              )}

              <div>
                <label
                  htmlFor="auth-phone"
                  className="block text-xs font-medium text-slate-600 mb-1.5 dark:text-slate-400"
                >
                  Mobile Number
                </label>
                <input
                  id="auth-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="09171234567"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 font-mono text-sm text-[#0F1E1B] focus:border-[#0B6B5C] focus:outline-none dark:border-emerald-900/60 dark:bg-[#091210] dark:text-white"
                  required
                />
              </div>

              <div>
                <label
                  htmlFor="auth-pass"
                  className="block text-xs font-medium text-slate-600 mb-1.5 dark:text-slate-400"
                >
                  Password
                </label>
                <input
                  id="auth-pass"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === 'register' ? 'At least 6 characters' : 'Enter password'}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#0F1E1B] focus:border-[#0B6B5C] focus:outline-none dark:border-emerald-900/60 dark:bg-[#091210] dark:text-white"
                  required
                />
              </div>

              {mode === 'register' && (
                <>
                  <div>
                    <label
                      htmlFor="auth-confirm-pass"
                      className="block text-xs font-medium text-slate-600 mb-1.5 dark:text-slate-400"
                    >
                      Confirm Password
                    </label>
                    <input
                      id="auth-confirm-pass"
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter password"
                      className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#0F1E1B] focus:border-[#0B6B5C] focus:outline-none dark:border-emerald-900/60 dark:bg-[#091210] dark:text-white"
                      required
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="auth-invite"
                      className="block text-xs font-medium text-slate-600 mb-1.5 dark:text-slate-400"
                    >
                      Invite Code {prefilledInviteCode ? '(Auto-filled from invite link)' : '(Required)'}
                    </label>
                    <input
                      id="auth-invite"
                      type="text"
                      value={inviteCode}
                      onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                      placeholder="Enter invite code"
                      className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 font-mono text-sm font-semibold uppercase text-[#0F1E1B] focus:border-[#0B6B5C] focus:outline-none dark:border-emerald-900/60 dark:bg-[#091210] dark:text-white"
                      required
                    />
                  </div>
                </>
              )}

              <button
                type="submit"
                className="w-full rounded-xl bg-[#0B6B5C] py-3 text-sm font-semibold text-white hover:bg-[#084D42] transition-colors min-h-[44px]"
              >
                {mode === 'login' ? 'Log In' : 'Register (+₱20 Bonus)'}
              </button>
            </form>

            <div className="mt-5 border-t border-slate-100 pt-4 text-center text-xs text-slate-600 dark:border-emerald-900/40 dark:text-slate-400">
              {mode === 'login' ? (
                <span>
                  New to Narra?{' '}
                  <button
                    type="button"
                    onClick={() => onSwitchMode('register')}
                    className="font-semibold text-[#0B6B5C] hover:underline dark:text-emerald-400"
                  >
                    Create an account
                  </button>
                </span>
              ) : (
                <span>
                  Already have an account?{' '}
                  <button
                    type="button"
                    onClick={() => onSwitchMode('login')}
                    className="font-semibold text-[#0B6B5C] hover:underline dark:text-emerald-400"
                  >
                    Log In
                  </button>
                </span>
              )}
            </div>
          </section>

          {mode === 'login' && (
            <div className="text-center">
              <button
                type="button"
                onClick={onOpenOwnerPortal}
                className="text-xs font-medium text-slate-500 hover:text-[#0B6B5C] transition-colors dark:text-slate-400 dark:hover:text-emerald-400"
              >
                Owner Site →
              </button>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};
