import { useEffect, useState } from 'react';
import { ArrowLeft, Check, Eye, EyeOff, Gift, ShieldCheck, X } from 'lucide-react';
import { ASSET_PATHS } from '../lib/assets.ts';
import { loginAccount, loginDemoPartner, registerAccount } from '../lib/api.ts';
import type { UserAccount } from '../types.ts';
import { BrandMark, ResilientImage } from './BrandMark.tsx';

interface AuthViewsProps {
  mode: 'login' | 'register';
  initialInviteCode?: string;
  onSwitchMode: (mode: 'login' | 'register') => void;
  onAuthenticated: (user: UserAccount) => void;
}

export function AuthViews({
  mode,
  initialInviteCode = '',
  onSwitchMode,
  onAuthenticated,
}: AuthViewsProps) {
  const [mobile, setMobile] = useState(() => {
    try {
      return localStorage.getItem('dmc_remembered_mobile') || '';
    } catch {
      return '';
    }
  });
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [inviteCode, setInviteCode] = useState(initialInviteCode);
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotMobile, setForgotMobile] = useState('');
  const [forgotSent, setForgotSent] = useState(false);

  useEffect(() => {
    if (!forgotOpen) {
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setForgotOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [forgotOpen]);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await loginAccount({ mobile, password, rememberMe });
      try {
        if (rememberMe) {
          localStorage.setItem('dmc_remembered_mobile', mobile);
        } else {
          localStorage.removeItem('dmc_remembered_mobile');
        }
      } catch {
        // ignore storage errors
      }
      onAuthenticated(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    const cleanedInvite = inviteCode.trim().toUpperCase();
    if (!cleanedInvite) {
      setError('Invite code is required to create an account.');
      return;
    }
    setLoading(true);
    try {
      const res = await registerAccount({ mobile, password, inviteCode: cleanedInvite });
      onAuthenticated(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create account.');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoAccess = async () => {
    setError(null);
    setLoading(true);
    try {
      const res = await loginDemoPartner();
      onAuthenticated(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to open demo preview.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0e131b] text-white flex flex-col lg:grid lg:grid-cols-12 relative overflow-hidden">
      {/* Desktop Left Engineering Showcase */}
      <div className="hidden lg:flex lg:col-span-7 relative flex-col justify-between p-12 xl:p-16 overflow-hidden border-r border-white/10">
        <ResilientImage
          src={ASSET_PATHS.authBackdrop}
          alt="DM Consunji, Inc. structural steel civil infrastructure"
          className="absolute inset-0 w-full h-full object-cover opacity-80"
          fallbackLabel="DM Consunji, Inc."
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#0e131b] via-[#0e131b]/60 to-[#0e131b]/75"
          aria-hidden="true"
        />

        <div className="relative z-10 flex items-center gap-3">
          <BrandMark />
          <div>
            <p className="font-display text-lg font-extrabold tracking-tight leading-none">
              DM Consunji, Inc.
            </p>
            <p className="text-xs text-white/65 mt-1">
              Heavy Civil &amp; Fleet Leasing
            </p>
          </div>
        </div>

        <div className="relative z-10 max-w-xl my-auto">
          <p className="text-xs font-mono-num tracking-wide text-[#f59e0b] mb-3">
            DM Consunji, Inc. · Manila Works
          </p>
          <h1 className="font-display text-5xl xl:text-6xl font-extrabold tracking-tight leading-[1.06] text-balance">
            Build Heavy. Earn Daily.
          </h1>
          <p className="mt-5 text-base text-white/75 leading-relaxed max-w-lg">
            Co-lease excavators, cranes, and haulers with 24-hour Peso payouts.
          </p>

          <div className="mt-10 grid grid-cols-3 gap-6 pt-8 border-t border-white/12">
            <div>
              <p className="text-xs text-white/55">Site Settlement</p>
              <p className="font-mono-num text-xl font-bold mt-1 text-white tabular-nums">24 Hours</p>
            </div>
            <div>
              <p className="text-xs text-white/55">Machinery Fleet</p>
              <p className="font-mono-num text-xl font-bold mt-1 text-white tabular-nums">M1 — M8</p>
            </div>
            <div>
              <p className="text-xs text-white/55">Payout Channels</p>
              <p className="font-mono-num text-xl font-bold mt-1 text-emerald-400">GCash · Maya</p>
            </div>
          </div>
        </div>

        <div className="relative z-10 flex items-center gap-3 text-xs text-white/55">
          <ShieldCheck className="w-4 h-4 text-[#f59e0b] shrink-0" />
          <span>Encrypted contractor sessions · GMT+8 Manila site clock</span>
        </div>
      </div>

      {/* Right / Mobile Auth Panel */}
      <div className="lg:col-span-5 relative flex flex-col justify-between min-h-screen bg-[#111822]">
        <div className="lg:hidden absolute inset-0 pointer-events-none">
          <ResilientImage
            src={ASSET_PATHS.authBackdrop}
            alt="DM Consunji, Inc. engineering backdrop"
            className={`w-full object-cover ${
              mode === 'login' ? 'h-[58vh] opacity-85' : 'h-full opacity-50'
            }`}
          />
          <div
            className="absolute inset-0 bg-gradient-to-b from-[#111822]/40 via-[#111822]/75 to-[#111822]"
            aria-hidden="true"
          />
        </div>

        <div className="relative z-10 w-full max-w-md mx-auto flex-1 flex flex-col justify-between px-6 py-8 sm:px-8">
          {mode === 'login' ? (
            <>
              <div className="pt-4 lg:pt-8">
                <div className="lg:hidden flex items-center gap-3 mb-8">
                  <BrandMark />
                  <div>
                    <p className="font-display text-base font-extrabold tracking-tight leading-none">
                      DM Consunji, Inc.
                    </p>
                    <p className="text-xs text-white/65 mt-1">
                      Heavy Civil &amp; Fleet Leasing
                    </p>
                  </div>
                </div>

                <div className="lg:hidden mb-8">
                  <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight leading-[1.08] text-balance">
                    Build Heavy. Earn Daily.
                  </h1>
                  <p className="mt-2.5 text-xs text-white/75">
                    Co-lease excavators, cranes, and haulers with 24-hour Peso payouts.
                  </p>
                </div>

                <div className="hidden lg:block mb-8">
                  <p className="text-xs font-mono-num text-white/55">Contractor Access</p>
                  <h2 className="font-display text-2xl font-bold tracking-tight mt-1">
                    Sign in to DM Consunji, Inc.
                  </h2>
                </div>
              </div>

              <form onSubmit={handleLoginSubmit} className="space-y-5 mt-auto lg:my-auto pb-4">
                {error && (
                  <div
                    role="alert"
                    className="rounded-xl bg-red-500/15 border border-red-400/40 px-4 py-3 text-sm text-red-200"
                  >
                    {error}
                  </div>
                )}

                <div>
                  <label htmlFor="login-mobile" className="block text-xs font-semibold text-white/90 mb-2">
                    Mobile Number
                  </label>
                  <div className="flex items-center gap-2.5">
                    <span className="h-12 px-4 rounded-xl bg-white/[0.06] border border-white/12 flex items-center justify-center font-mono-num text-sm font-semibold text-white shrink-0">
                      +63
                    </span>
                    <input
                      id="login-mobile"
                      type="tel"
                      inputMode="numeric"
                      autoComplete="tel"
                      placeholder="9175083321"
                      value={mobile}
                      onChange={(e) => setMobile(e.target.value)}
                      required
                      className="h-12 w-full rounded-xl bg-white/[0.06] border border-white/12 px-4 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-[#d97706] transition-colors font-mono-num"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="login-password" className="block text-xs font-semibold text-white/90 mb-2">
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      placeholder="Enter password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      className="h-12 w-full rounded-xl bg-white/[0.06] border border-white/12 pl-4 pr-12 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-[#d97706] transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-1 top-1/2 -translate-y-1/2 w-11 h-11 flex items-center justify-center text-white/55 hover:text-white transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#d97706] rounded-lg"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <button
                    type="button"
                    onClick={() => setRememberMe((v) => !v)}
                    className="inline-flex items-center gap-2.5 min-h-[44px] text-xs text-white/85 hover:text-white transition-colors cursor-pointer"
                  >
                    <span
                      className={`w-5 h-5 rounded-md flex items-center justify-center border transition-colors ${
                        rememberMe
                          ? 'bg-[#d97706] border-[#d97706] text-[#0e131b]'
                          : 'bg-white/5 border-white/25 text-transparent'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                    </span>
                    <span>Remember me</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setForgotSent(false);
                      setForgotMobile(mobile);
                      setForgotOpen(true);
                    }}
                    className="text-xs font-semibold text-white/75 hover:text-white min-h-[44px] px-2 transition-colors cursor-pointer"
                  >
                    Forgot password?
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-12 rounded-xl bg-[#d97706] hover:bg-[#f59e0b] active:scale-[0.99] disabled:opacity-60 text-[#0e131b] font-display font-bold text-sm transition-all shadow-lg shadow-[#d97706]/25 cursor-pointer"
                >
                  {loading ? 'Signing in...' : 'Sign In'}
                </button>

                <button
                  type="button"
                  disabled={loading}
                  onClick={handleDemoAccess}
                  className="w-full h-11 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] border border-white/12 text-white/90 text-xs font-semibold transition-colors cursor-pointer"
                >
                  Preview Site Console (+63 9175083321)
                </button>

                <p className="text-center text-xs text-white/65 pt-2">
                  Don&apos;t have an account?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setError(null);
                      onSwitchMode('register');
                    }}
                    className="text-[#f59e0b] hover:text-[#fbbf24] font-semibold cursor-pointer min-h-[44px] px-1"
                  >
                    Create Account
                  </button>
                </p>
              </form>
            </>
          ) : (
            <>
              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    onSwitchMode('login');
                  }}
                  aria-label="Back to Sign In"
                  className="w-11 h-11 rounded-xl bg-white/[0.07] hover:bg-white/[0.12] border border-white/12 flex items-center justify-center text-white transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <span className="text-xs font-mono-num text-white/60">New Contractor</span>
              </div>

              <div className="mt-6 mb-5">
                <div className="flex items-center gap-3">
                  <BrandMark />
                  <div>
                    <p className="font-display text-base font-extrabold tracking-tight leading-none">
                      DM Consunji, Inc.
                    </p>
                    <p className="text-xs text-white/65 mt-1">
                      Heavy Civil &amp; Fleet Leasing
                    </p>
                  </div>
                </div>
                <p className="mt-3 font-mono-num text-xs text-white/55">Philippines (+63)</p>
              </div>

              <form onSubmit={handleRegisterSubmit} className="space-y-4 my-auto pb-4">
                {error && (
                  <div
                    role="alert"
                    className="rounded-xl bg-red-500/15 border border-red-400/40 px-4 py-3 text-sm text-red-200"
                  >
                    {error}
                  </div>
                )}

                <div>
                  <label htmlFor="reg-mobile" className="block text-xs font-semibold text-white/90 mb-1.5">
                    Mobile Number
                  </label>
                  <div className="flex items-center gap-2.5">
                    <span className="h-12 px-4 rounded-xl bg-white/[0.06] border border-white/12 flex items-center justify-center font-mono-num text-sm font-semibold text-white shrink-0">
                      +63
                    </span>
                    <input
                      id="reg-mobile"
                      type="tel"
                      inputMode="numeric"
                      placeholder="9175083321"
                      value={mobile}
                      onChange={(e) => setMobile(e.target.value)}
                      required
                      className="h-12 w-full rounded-xl bg-white/[0.06] border border-white/12 px-4 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-[#d97706] transition-colors font-mono-num"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="reg-password" className="block text-xs font-semibold text-white/90 mb-1.5">
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="reg-password"
                      type={showPassword ? 'text' : 'password'}
                      placeholder="Create password (min. 6 characters)"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      minLength={6}
                      className="h-12 w-full rounded-xl bg-white/[0.06] border border-white/12 pl-4 pr-12 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-[#d97706] transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-1 top-1/2 -translate-y-1/2 w-11 h-11 flex items-center justify-center text-white/55 hover:text-white cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label htmlFor="reg-confirm" className="block text-xs font-semibold text-white/90 mb-1.5">
                    Confirm Password
                  </label>
                  <div className="relative">
                    <input
                      id="reg-confirm"
                      type={showConfirm ? 'text' : 'password'}
                      placeholder="Repeat password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      required
                      minLength={6}
                      className="h-12 w-full rounded-xl bg-white/[0.06] border border-white/12 pl-4 pr-12 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-[#d97706] transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirm((v) => !v)}
                      aria-label={showConfirm ? 'Hide password' : 'Show password'}
                      className="absolute right-1 top-1/2 -translate-y-1/2 w-11 h-11 flex items-center justify-center text-white/55 hover:text-white cursor-pointer"
                    >
                      {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label htmlFor="reg-invite" className="block text-xs font-semibold text-white/90 mb-1.5">
                    Invite Code
                  </label>
                  <input
                    id="reg-invite"
                    type="text"
                    placeholder="Enter invite code"
                    value={inviteCode}
                    onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                    required
                    className="h-12 w-full rounded-xl bg-white/[0.05] border border-white/15 px-4 text-sm text-white placeholder:text-white/40 tracking-[0.1em] font-mono-num focus:outline-none focus:border-[#d97706]"
                  />
                </div>

                <div className="rounded-xl bg-white/[0.05] border border-white/10 px-4 py-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <Gift className="w-4 h-4 text-[#f59e0b] shrink-0" />
                    <div>
                      <p className="text-xs font-semibold text-white">Welcome bonus ₱100</p>
                      <p className="text-[11px] text-white/55 mt-0.5">
                        Buy machinery or invite friends who buy machinery to unlock Peso spins
                      </p>
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-12 rounded-xl bg-[#d97706] hover:bg-[#f59e0b] active:scale-[0.99] disabled:opacity-60 text-[#0e131b] font-display font-bold text-sm transition-all shadow-lg shadow-[#d97706]/25 cursor-pointer"
                >
                  {loading ? 'Creating Account...' : 'Create Account'}
                </button>

                <p className="text-center text-xs text-white/65 pt-1">
                  Already have an account?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setError(null);
                      onSwitchMode('login');
                    }}
                    className="text-[#f59e0b] hover:text-[#fbbf24] font-semibold cursor-pointer min-h-[44px] px-1"
                  >
                    Sign In
                  </button>
                </p>
              </form>
            </>
          )}
        </div>
      </div>

      {forgotOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="forgot-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setForgotOpen(false);
            }
          }}
        >
          <div className="w-full max-w-sm rounded-2xl bg-[#151c27] border border-white/12 p-6 text-white shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 id="forgot-title" className="font-display text-lg font-bold">
                Reset Password
              </h3>
              <button
                type="button"
                onClick={() => setForgotOpen(false)}
                aria-label="Close"
                className="w-11 h-11 rounded-xl hover:bg-white/10 flex items-center justify-center text-white/75 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {forgotSent ? (
              <div className="space-y-4">
                <p className="text-sm text-white/75 leading-relaxed">
                  Verification instructions have been queued for{' '}
                  <span className="font-mono-num text-white font-semibold">+63 {forgotMobile}</span>.
                  For immediate access, you can also enter the Site Console Preview from the sign-in screen.
                </p>
                <button
                  type="button"
                  onClick={() => setForgotOpen(false)}
                  className="w-full h-11 rounded-xl bg-[#d97706] text-[#0e131b] font-bold text-sm cursor-pointer"
                >
                  Back to Sign In
                </button>
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setForgotSent(true);
                }}
                className="space-y-4"
              >
                <p className="text-xs text-white/65 leading-relaxed">
                  Enter your registered Philippine mobile number to request a password reset code.
                </p>
                <div className="flex items-center gap-2">
                  <span className="h-11 px-3 rounded-xl bg-white/[0.06] border border-white/12 flex items-center font-mono-num text-xs">
                    +63
                  </span>
                  <input
                    type="tel"
                    required
                    placeholder="9175083321"
                    value={forgotMobile}
                    onChange={(e) => setForgotMobile(e.target.value)}
                    className="h-11 w-full rounded-xl bg-white/[0.06] border border-white/12 px-3 text-sm text-white font-mono-num focus:outline-none focus:border-[#d97706]"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full h-11 rounded-xl bg-[#d97706] hover:bg-[#f59e0b] text-[#0e131b] font-bold text-sm cursor-pointer"
                >
                  Send Reset Request
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
