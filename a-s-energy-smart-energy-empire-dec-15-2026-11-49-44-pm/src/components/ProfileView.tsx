import { useEffect, useState } from 'react';
import {
  Building2,
  ChevronRight,
  Eye,
  EyeOff,
  Gift,
  Hammer,
  HardHat,
  Info,
  LogOut,
  Pencil,
  Smartphone,
  Wallet,
  X,
} from 'lucide-react';
import type { UserAccount } from '../types.ts';

interface ProfileViewProps {
  user: UserAccount;
  onOpenLedger: () => void;
  onOpenPayoutAccount: () => void;
  onOpenEditProfile: () => void;
  onOpenAssets: () => void;
  onOpenWheel: () => void;
  onOpenGiftCode: () => void;
  onSignOut: () => Promise<void>;
}

export function ProfileView({
  user,
  onOpenLedger,
  onOpenPayoutAccount,
  onOpenEditProfile,
  onOpenAssets,
  onOpenWheel,
  onOpenGiftCode,
  onSignOut,
}: ProfileViewProps) {
  const [masked, setMasked] = useState(false);
  const [infoSheet, setInfoSheet] = useState<'download' | 'about' | null>(null);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    if (!infoSheet) {
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setInfoSheet(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [infoSheet]);

  const formattedMobile = masked
    ? `+63 ${user.mobile.slice(0, 3)}••••${user.mobile.slice(-3)}`
    : `+63 ${user.mobile}`;

  const payoutSuffix = user.payoutAccountNumber.slice(-4);

  const handleSignOutClick = async () => {
    setSigningOut(true);
    try {
      await onSignOut();
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Left Column: Contractor Digital Pass + Balance */}
      <div className="lg:col-span-5 space-y-4">
        <section className="rounded-3xl bg-[#0b111b] bg-blueprint-grid text-white p-5 sm:p-6 border border-white/10 shadow-xl shadow-black/15 relative overflow-hidden">
          <div
            className="absolute -right-12 -top-12 w-48 h-48 rounded-full border border-[#d97706]/25 pointer-events-none"
            aria-hidden="true"
          />
          <div
            className="absolute -right-4 -top-4 w-32 h-32 rounded-full border border-white/10 pointer-events-none"
            aria-hidden="true"
          />

          <div className="relative z-10 flex items-center justify-between">
            <h1 className="font-display text-2xl font-extrabold tracking-tight">Contractor</h1>
            <button
              type="button"
              onClick={() => setMasked((v) => !v)}
              aria-label={masked ? 'Show sensitive details' : 'Mask sensitive details'}
              className="w-11 h-11 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 flex items-center justify-center text-white/80 cursor-pointer"
            >
              {masked ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>

          <div className="w-8 h-0.5 bg-[#d97706] rounded-full mt-2" aria-hidden="true" />

          <div className="relative z-10 mt-6 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-14 h-14 rounded-2xl bg-white/[0.07] border border-white/15 flex items-center justify-center font-display text-xl font-extrabold text-[#f59e0b] shrink-0">
                {user.badgeNumber}
              </div>
              <div className="min-w-0">
                <p className="font-display text-lg font-bold truncate">{user.displayName}</p>
                <p className="font-mono-num text-xs text-white/65 mt-0.5 tabular-nums">
                  {formattedMobile}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onOpenEditProfile}
                aria-label="Edit contractor profile"
                className="w-11 h-11 rounded-full bg-white/[0.06] hover:bg-white/[0.14] border border-white/10 flex items-center justify-center text-white/80 cursor-pointer"
              >
                <Pencil className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onOpenPayoutAccount}
                aria-label="Configure payout account"
                className="w-11 h-11 rounded-full bg-white/[0.06] hover:bg-white/[0.14] border border-white/10 flex items-center justify-center text-white/80 cursor-pointer"
              >
                <Wallet className="w-4 h-4" />
              </button>
            </div>
          </div>

          <p className="relative z-10 mt-5 font-mono-num text-xs text-white/65">
            <span className="text-emerald-300 font-semibold">Verified Contractor</span>
            <span aria-hidden="true"> · </span>
            <span>Since {user.sinceYear}</span>
          </p>

          <div className="relative z-10 mt-5 pt-4 border-t border-white/10 flex items-end justify-between gap-3">
            <svg width="110" height="22" viewBox="0 0 110 22" className="opacity-80" aria-hidden="true">
              {[2, 6, 9, 14, 18, 21, 27, 30, 35, 39, 44, 47, 52, 56, 61, 65, 70, 74, 79, 84, 88, 93, 98, 103].map(
                (x, i) => (
                  <rect
                    key={x}
                    x={x}
                    y="0"
                    width={i % 3 === 0 ? 2.5 : 1.3}
                    height="22"
                    fill="#ffffff"
                  />
                )
              )}
            </svg>
            <span className="font-mono-num text-[11px] text-white/55">
              DM Consunji, Inc. · Manila
            </span>
          </div>
        </section>

        <button
          type="button"
          onClick={onOpenLedger}
          className="w-full rounded-2xl bg-white border border-black/[0.07] hover:border-black/20 px-5 min-h-[56px] py-4 flex items-center justify-between text-left transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3">
            <Wallet className="w-4 h-4 text-black/60" />
            <span className="text-sm font-medium text-[#0b111b]">Available Balance</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-mono-num text-base font-bold text-[#0b111b] tabular-nums">
              {masked ? '₱••••' : `₱${user.availableBalance.toLocaleString()}`}
            </span>
            <ChevronRight className="w-4 h-4 text-black/35" />
          </div>
        </button>
      </div>

      {/* Right Column */}
      <div className="lg:col-span-7 space-y-5">
        <div>
          <p className="text-xs font-semibold text-black/55 px-1 mb-2">Settlement</p>
          <div className="rounded-2xl bg-white border border-black/[0.07] overflow-hidden">
            <button
              type="button"
              onClick={onOpenPayoutAccount}
              className="w-full px-5 min-h-[56px] py-4 flex items-center justify-between gap-3 hover:bg-black/[0.02] transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <Building2 className="w-4 h-4 text-black/55" />
                <span className="text-sm font-medium text-[#0b111b]">Payout Account</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-mono-num text-xs text-black/55">
                  {user.payoutChannel} ··{payoutSuffix}
                </span>
                <ChevronRight className="w-4 h-4 text-black/35" />
              </div>
            </button>
          </div>
        </div>

        <div>
          <p className="text-xs font-semibold text-black/55 px-1 mb-2">Site Operations</p>
          <div className="rounded-2xl bg-white border border-black/[0.07] overflow-hidden divide-y divide-black/[0.06]">
            <button
              type="button"
              onClick={onOpenAssets}
              className="w-full px-5 min-h-[56px] py-4 flex items-center justify-between gap-3 hover:bg-black/[0.02] transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <Hammer className="w-4 h-4 text-black/55" />
                <span className="text-sm font-medium text-[#0b111b]">My Machinery</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-mono-num text-xs text-black/55 tabular-nums">
                  {user.activeUnits.length} active
                </span>
                <ChevronRight className="w-4 h-4 text-black/35" />
              </div>
            </button>

            <button
              type="button"
              onClick={onOpenWheel}
              className="w-full px-5 min-h-[56px] py-4 flex items-center justify-between gap-3 hover:bg-black/[0.02] transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <HardHat className="w-4 h-4 text-black/55" />
                <span className="text-sm font-medium text-[#0b111b]">Works Peso Vault</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-mono-num text-xs text-[#b45309] font-semibold tabular-nums">
                  {user.spinsRemaining} {user.spinsRemaining === 1 ? 'spin' : 'spins'}
                </span>
                <ChevronRight className="w-4 h-4 text-black/35" />
              </div>
            </button>

            <button
              type="button"
              onClick={onOpenGiftCode}
              className="w-full px-5 min-h-[56px] py-4 flex items-center justify-between gap-3 hover:bg-black/[0.02] transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <Gift className="w-4 h-4 text-black/55" />
                <span className="text-sm font-medium text-[#0b111b]">Voucher Code</span>
              </div>
              <ChevronRight className="w-4 h-4 text-black/35" />
            </button>
          </div>
        </div>

        <div>
          <p className="text-xs font-semibold text-black/55 px-1 mb-2">More</p>
          <div className="rounded-2xl bg-white border border-black/[0.07] overflow-hidden divide-y divide-black/[0.06]">
            <button
              type="button"
              onClick={() => setInfoSheet('download')}
              className="w-full px-5 min-h-[56px] py-4 flex items-center justify-between gap-3 hover:bg-black/[0.02] transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <Smartphone className="w-4 h-4 text-black/55" />
                <span className="text-sm font-medium text-[#0b111b]">Install Site Console</span>
              </div>
              <ChevronRight className="w-4 h-4 text-black/35" />
            </button>

            <button
              type="button"
              onClick={() => setInfoSheet('about')}
              className="w-full px-5 min-h-[56px] py-4 flex items-center justify-between gap-3 hover:bg-black/[0.02] transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <Info className="w-4 h-4 text-black/55" />
                <span className="text-sm font-medium text-[#0b111b]">About DM Consunji, Inc.</span>
              </div>
              <ChevronRight className="w-4 h-4 text-black/35" />
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={handleSignOutClick}
          disabled={signingOut}
          className="w-full h-12 rounded-2xl border border-[#b45309]/35 bg-white hover:bg-[#d97706]/10 text-[#b45309] font-display font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>{signingOut ? 'Signing Out...' : 'Sign Out'}</span>
        </button>

        <div className="text-center pt-1 pb-2 space-y-1 font-mono-num text-xs text-black/45">
          <p>DM Consunji, Inc. · Heavy Civil &amp; Fleet Leasing</p>
          <p>GMT+8 · Manila</p>
        </div>
      </div>

      {infoSheet && (
        <div
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setInfoSheet(null);
            }
          }}
        >
          <div className="w-full max-w-sm rounded-3xl bg-white p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold">
                {infoSheet === 'download'
                  ? 'Install DM Consunji, Inc. Console'
                  : 'About DM Consunji, Inc.'}
              </h3>
              <button
                type="button"
                onClick={() => setInfoSheet(null)}
                aria-label="Close"
                className="w-11 h-11 rounded-full hover:bg-black/5 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-black/70 leading-relaxed">
              {infoSheet === 'download'
                ? 'Add DM Consunji, Inc. to your mobile home screen directly from your browser menu ("Add to Home Screen") for instant site settlement tracking.'
                : 'DM Consunji, Inc. (Manila Works Division) manages hydraulic excavators, articulated quarry haulers, structural tower cranes, and tunnel boring assemblies with 24-hour engineering telemetry.'}
            </p>
            <button
              type="button"
              onClick={() => setInfoSheet(null)}
              className="w-full h-11 rounded-xl bg-[#0b111b] text-white text-xs font-semibold cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
