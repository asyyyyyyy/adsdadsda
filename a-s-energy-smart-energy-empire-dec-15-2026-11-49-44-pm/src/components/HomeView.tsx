import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  Bell,
  Check,
  ChevronRight,
  Gauge,
  Hammer,
  HardHat,
  Headphones,
  Wallet,
  Wrench,
} from 'lucide-react';
import type { UserAccount } from '../types.ts';
import { WHEEL_PRIZES } from '../types.ts';
import { BrandMark } from './BrandMark.tsx';

function AnimatedNumber({
  value,
  prefix = '',
  suffix = '',
  durationMs = 720,
}: {
  value: number;
  prefix?: string;
  suffix?: string;
  durationMs?: number;
}) {
  const prefersReducedMotion = useReducedMotion();
  const [displayValue, setDisplayValue] = useState(prefersReducedMotion ? value : 0);
  const currentRef = useRef(prefersReducedMotion ? value : 0);

  useEffect(() => {
    if (prefersReducedMotion) {
      currentRef.current = value;
      setDisplayValue(value);
      return;
    }

    const startValue = currentRef.current;
    const delta = value - startValue;
    if (delta === 0) {
      return;
    }

    const startTime = performance.now();
    let rafId = 0;

    const step = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      const next = Math.round(startValue + delta * eased);
      currentRef.current = next;
      setDisplayValue(next);
      if (progress < 1) {
        rafId = requestAnimationFrame(step);
      } else {
        currentRef.current = value;
        setDisplayValue(value);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [value, durationMs, prefersReducedMotion]);

  return (
    <>
      {prefix}
      {displayValue.toLocaleString()}
      {suffix}
    </>
  );
}

interface HomeViewProps {
  user: UserAccount;
  onOpenDeposit: () => void;
  onOpenWithdraw: () => void;
  onOpenLedger: () => void;
  onOpenWheel: () => void;
  onOpenSupport: () => void;
  onOpenNotifications: () => void;
  onCheckIn: () => Promise<void>;
  onClaimYield: () => Promise<void>;
  onNavigateTab: (tab: 'home' | 'products' | 'team' | 'profile') => void;
}

function getManilaClockData() {
  const now = new Date();
  const dateLabel = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Manila',
    weekday: 'short',
    day: '2-digit',
    month: 'short',
  })
    .format(now)
    .replace(',', ' ·');

  const manilaParts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Manila',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  })
    .formatToParts(now)
    .reduce<Record<string, number>>((acc, part) => {
      if (part.type === 'hour' || part.type === 'minute' || part.type === 'second') {
        acc[part.type] = Number(part.value);
      }
      return acc;
    }, {});

  const elapsedSeconds =
    (manilaParts.hour ?? 0) * 3600 + (manilaParts.minute ?? 0) * 60 + (manilaParts.second ?? 0);
  const remaining = Math.max(0, 86400 - elapsedSeconds);
  const hh = String(Math.floor(remaining / 3600)).padStart(2, '0');
  const mm = String(Math.floor((remaining % 3600) / 60)).padStart(2, '0');
  const ss = String(remaining % 60).padStart(2, '0');
  const progress = elapsedSeconds / 86400;

  return {
    dateLabel,
    countdown: `${hh}:${mm}:${ss}`,
    progress,
    todayKey: new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Manila',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(now),
  };
}

export function HomeView({
  user,
  onOpenDeposit,
  onOpenWithdraw,
  onOpenLedger,
  onOpenWheel,
  onOpenSupport,
  onOpenNotifications,
  onCheckIn,
  onClaimYield,
  onNavigateTab,
}: HomeViewProps) {
  const prefersReducedMotion = useReducedMotion();
  const [clock, setClock] = useState(() => getManilaClockData());
  const [checkingIn, setCheckingIn] = useState(false);
  const [claimingYield, setClaimingYield] = useState(false);
  const [horizon, setHorizon] = useState<'24h' | '7d' | '30d'>('24h');

  useEffect(() => {
    const id = setInterval(() => {
      setClock(getManilaClockData());
    }, 1000);
    return () => clearInterval(id);
  }, []);

  const estDaily = user.activeUnits.reduce((sum, u) => sum + u.dailyYield, 0);
  const totalCapital = user.activeUnits.reduce((sum, u) => sum + u.price, 0);
  const checkedInToday = user.lastCheckInDate === clock.todayKey;
  const unreadCount = user.notifications.filter((n) => !n.read).length;

  const hasBoughtMachinery = user.activeUnits.length > 0;
  const hasFriendBoughtMachinery = user.teamMembers.some(
    (m) => m.activeUnits > 0 || m.invested > 0
  );
  const isWheelUnlocked =
    user.spinsRemaining > 0 && (hasBoughtMachinery || hasFriendBoughtMachinery);

  const projectedAmount =
    horizon === '24h' ? user.todayYield : horizon === '7d' ? estDaily * 7 : estDaily * 30;
  const horizonLabel =
    horizon === '24h'
      ? "Today's Lease Yield"
      : horizon === '7d'
      ? '7-Day Projected Output'
      : '30-Day Contract Output';

  const curvePath =
    horizon === '24h'
      ? 'M0 44 C 55 39, 98 20, 160 17 C 225 14, 270 25, 340 21'
      : horizon === '7d'
      ? 'M0 46 C 75 40, 130 30, 195 22 C 255 15, 295 12, 340 8'
      : 'M0 48 C 80 44, 150 34, 215 24 C 270 15, 305 9, 340 4';

  const curveFillPath = `${curvePath} L 340 56 L 0 56 Z`;

  const ringRadius = 30;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringDashOffset = ringCircumference * (1 - clock.progress);

  const recentLedger = user.ledger.slice(0, 3);

  const handleCheckInClick = async () => {
    if (checkedInToday || checkingIn) {
      return;
    }
    setCheckingIn(true);
    try {
      await onCheckIn();
    } finally {
      setCheckingIn(false);
    }
  };

  const handleClaimYieldClick = async () => {
    if (user.todayYield <= 0 || claimingYield) {
      return;
    }
    setClaimingYield(true);
    try {
      await onClaimYield();
    } finally {
      setClaimingYield(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Left Primary Column: Architectural Telemetry Console + Active Machinery + Recent Ledger */}
      <div className="lg:col-span-7 space-y-5">
        <section
          aria-label="Site equipment lease telemetry"
          className="rounded-3xl bg-[#0b111b] bg-blueprint-grid text-white p-5 sm:p-7 shadow-xl shadow-black/15 border border-white/[0.09] relative overflow-hidden"
        >
          <motion.div
            className="absolute -top-28 -right-20 w-72 h-72 rounded-full bg-[#d97706]/16 blur-3xl pointer-events-none"
            aria-hidden="true"
            animate={
              prefersReducedMotion
                ? undefined
                : { opacity: [0.55, 0.95, 0.55], scale: [1, 1.08, 1] }
            }
            transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
          />

          {/* Console Header Bar */}
          <div className="relative z-10 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <BrandMark size="sm" />
              <div className="min-w-0">
                <p className="font-display font-extrabold text-sm tracking-tight truncate">
                  DM Consunji, Inc.
                </p>
                <p className="font-mono-num text-[11px] text-white/60 truncate">
                  {clock.dateLabel} · Manila Works
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onOpenSupport}
                aria-label="Open engineering desk"
                className="min-h-[44px] min-w-[44px] px-3 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 inline-flex items-center justify-center gap-1.5 text-xs font-medium text-white/90 transition-colors cursor-pointer"
              >
                <Headphones className="w-4 h-4 text-[#f59e0b]" />
                <span className="hidden sm:inline whitespace-nowrap">Desk</span>
              </button>
              <button
                type="button"
                onClick={onOpenNotifications}
                aria-label="Open notifications"
                className="min-h-[44px] min-w-[44px] px-3 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 inline-flex items-center justify-center gap-1.5 text-white/90 transition-colors cursor-pointer"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="font-mono-num text-xs font-bold text-[#f59e0b] tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* Interactive Projection Horizon Switcher + Yield Display */}
          <div className="relative z-10 mt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div className="space-y-3">
              <div
                className="inline-flex items-center gap-1 p-1 rounded-xl bg-white/[0.06] border border-white/10"
                role="group"
                aria-label="Select yield timeframe"
              >
                {(
                  [
                    { id: '24h', label: 'Today' },
                    { id: '7d', label: '7D Est.' },
                    { id: '30d', label: '30D Est.' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setHorizon(item.id)}
                    className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      horizon === item.id
                        ? 'bg-[#d97706] text-[#0b111b]'
                        : 'text-white/70 hover:text-white'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <div>
                <p className="text-xs font-medium text-[#f59e0b]">{horizonLabel}</p>
                <div className="flex flex-wrap items-baseline gap-3 mt-1">
                  <motion.p
                    key={horizon}
                    initial={prefersReducedMotion ? false : { opacity: 0.65, y: 3 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                    className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight tabular-nums"
                  >
                    <AnimatedNumber value={projectedAmount} prefix="₱" durationMs={760} />
                  </motion.p>
                  {horizon === '24h' && user.todayYield > 0 && (
                    <button
                      type="button"
                      onClick={handleClaimYieldClick}
                      disabled={claimingYield}
                      className="min-h-[40px] px-4 py-2 rounded-xl bg-[#d97706] hover:bg-[#f59e0b] text-[#0b111b] text-xs font-bold transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0"
                    >
                      {claimingYield ? 'Settling...' : 'Settle to Wallet'}
                    </button>
                  )}
                </div>
                <p className="mt-1.5 font-mono-num text-xs text-white/55 tabular-nums">
                  Next site settlement · {clock.countdown}
                </p>
              </div>
            </div>

            {/* 24H SVG Countdown Ring with Telemetry Pulse Halo */}
            <div className="relative w-22 h-22 shrink-0 flex items-center justify-center self-start sm:self-center">
              {!prefersReducedMotion && (
                <motion.span
                  aria-hidden="true"
                  className="absolute inset-1 rounded-full border border-[#d97706]/40 pointer-events-none"
                  animate={{ scale: [0.92, 1.16], opacity: [0.65, 0] }}
                  transition={{ duration: 2.2, repeat: Infinity, ease: 'easeOut' }}
                />
              )}
              <svg className="w-22 h-22 -rotate-90" viewBox="0 0 76 76" aria-hidden="true">
                <circle
                  cx="38"
                  cy="38"
                  r={ringRadius}
                  fill="none"
                  stroke="rgba(255,255,255,0.09)"
                  strokeWidth="4"
                />
                <circle
                  cx="38"
                  cy="38"
                  r={ringRadius}
                  fill="none"
                  stroke="#d97706"
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringDashOffset}
                  className="transition-[stroke-dashoffset] duration-700 ease-out"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="font-mono-num text-[9px] text-white/55">24H</span>
                <span className="font-mono-num text-[11px] font-semibold text-white tabular-nums mt-0.5">
                  {clock.countdown}
                </span>
              </div>
            </div>
          </div>

          {/* Pipeline + Interactive Yield Telemetry Curve */}
          <div className="relative z-10 mt-6 pt-5 border-t border-white/10">
            <div className="flex items-center justify-between gap-2 text-xs font-mono-num text-white/80">
              <div className="flex items-center gap-2">
                <Wrench className="w-3.5 h-3.5 text-[#f59e0b]" />
                <span>Mobilize</span>
              </div>
              <span className="flex-1 h-px bg-white/12 mx-1" aria-hidden="true" />
              <div className="flex items-center gap-2">
                <Hammer className="w-3.5 h-3.5 text-[#f59e0b]" />
                <span>Excavate</span>
              </div>
              <span className="flex-1 h-px bg-white/12 mx-1" aria-hidden="true" />
              <div className="flex items-center gap-2">
                <Gauge className="w-3.5 h-3.5 text-emerald-400" />
                <span>Settle</span>
              </div>
            </div>

            <div className="mt-3">
              <svg viewBox="0 0 340 56" className="w-full h-14 overflow-visible" aria-hidden="true">
                <defs>
                  <linearGradient id="machineryCurveFill" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#d97706" stopOpacity="0.28" />
                    <stop offset="60%" stopColor="#f59e0b" stopOpacity="0.22" />
                    <stop offset="100%" stopColor="#10b981" stopOpacity="0.3" />
                  </linearGradient>
                  <linearGradient id="machineryStroke" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#f59e0b" />
                    <stop offset="100%" stopColor="#34d399" />
                  </linearGradient>
                </defs>
                <motion.path
                  d={curveFillPath}
                  fill="url(#machineryCurveFill)"
                  initial={prefersReducedMotion ? false : { opacity: 0.4 }}
                  animate={{ d: curveFillPath, opacity: 1 }}
                  transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                />
                <motion.path
                  d={curvePath}
                  fill="none"
                  stroke="url(#machineryStroke)"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  initial={prefersReducedMotion ? false : { pathLength: 0.15 }}
                  animate={{ d: curvePath, pathLength: 1 }}
                  transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
                />
                {!prefersReducedMotion && (
                  <motion.circle
                    cx="170"
                    cy={horizon === '24h' ? 17 : horizon === '7d' ? 24 : 26}
                    r="8"
                    fill="none"
                    stroke="#fbbf24"
                    strokeWidth="1.5"
                    animate={{ scale: [0.6, 1.9], opacity: [0.8, 0] }}
                    transition={{ duration: 1.9, repeat: Infinity, ease: 'easeOut' }}
                    style={{ transformOrigin: `170px ${horizon === '24h' ? 17 : horizon === '7d' ? 24 : 26}px` }}
                  />
                )}
                <circle cx="170" cy={horizon === '24h' ? 17 : horizon === '7d' ? 24 : 26} r="3.5" fill="#fbbf24" />
              </svg>
              <div className="flex items-center justify-between text-[11px] font-mono-num text-white/50 mt-1">
                <span>{horizon === '24h' ? '00H' : horizon === '7d' ? 'Day 1' : 'Day 1'}</span>
                <span>{horizon === '24h' ? '06H' : horizon === '7d' ? 'Day 2' : 'Day 8'}</span>
                <span className="text-white/80">
                  {horizon === '24h' ? '12H Peak' : horizon === '7d' ? 'Day 4' : 'Day 15'}
                </span>
                <span>{horizon === '24h' ? '18H' : horizon === '7d' ? 'Day 6' : 'Day 22'}</span>
                <span>{horizon === '24h' ? '24H' : horizon === '7d' ? 'Day 7' : 'Day 30'}</span>
              </div>
            </div>
          </div>

          {/* 4-Column Structural KPI Strip with Smooth Counting & Telemetry Pulse */}
          <div className="relative z-10 mt-5 pt-4 border-t border-white/10 grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="relative rounded-xl bg-white/[0.02] px-2.5 py-2 -mx-2.5 -my-2">
              <p className="text-xs text-white/55">Deployed Fleet</p>
              <p className="font-mono-num text-lg font-bold mt-1 tabular-nums">
                <AnimatedNumber
                  value={user.activeUnits.length}
                  suffix={user.activeUnits.length === 1 ? ' unit' : ' units'}
                  durationMs={620}
                />
              </p>
            </div>
            <div className="relative rounded-xl bg-white/[0.02] px-2.5 py-2 -mx-2.5 -my-2">
              <p className="text-xs text-white/55">Fleet Capital</p>
              <p className="font-mono-num text-lg font-bold mt-1 tabular-nums">
                <AnimatedNumber value={totalCapital} prefix="₱" durationMs={760} />
              </p>
            </div>
            <div className="relative rounded-xl bg-white/[0.02] px-2.5 py-2 -mx-2.5 -my-2">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs text-white/55">Est. / Day</p>
                {!prefersReducedMotion && estDaily > 0 && (
                  <motion.span
                    aria-hidden="true"
                    className="h-1 w-4 rounded-full bg-[#f59e0b]"
                    animate={{ opacity: [0.35, 1, 0.35] }}
                    transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
                  />
                )}
              </div>
              <p className="font-mono-num text-lg font-bold mt-1 text-[#fbbf24] tabular-nums">
                <AnimatedNumber value={estDaily} prefix="₱" durationMs={780} />
              </p>
            </div>
            <div className="relative rounded-xl bg-white/[0.02] px-2.5 py-2 -mx-2.5 -my-2">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs text-white/55">Total Earned</p>
                {!prefersReducedMotion && (
                  <motion.span
                    aria-hidden="true"
                    className="h-1 w-4 rounded-full bg-emerald-400"
                    animate={{ opacity: [0.35, 1, 0.35] }}
                    transition={{ duration: 2.1, repeat: Infinity, ease: 'easeInOut', delay: 0.4 }}
                  />
                )}
              </div>
              <p className="font-mono-num text-lg font-bold mt-1 text-emerald-400 tabular-nums">
                <AnimatedNumber value={user.totalEarned} prefix="₱" durationMs={860} />
              </p>
            </div>
          </div>

          {/* Wallet Strip */}
          <div className="relative z-10 mt-4 pt-4 border-t border-white/10 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Wallet className="w-4 h-4 text-[#f59e0b] shrink-0" />
              <span className="text-xs text-white/70">Available Balance</span>
              <motion.span
                key={user.availableBalance}
                initial={prefersReducedMotion ? false : { scale: 1.06, color: '#fbbf24' }}
                animate={{ scale: 1, color: '#ffffff' }}
                transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                className="font-mono-num text-base font-bold text-white tabular-nums inline-block"
              >
                <AnimatedNumber value={user.availableBalance} prefix="₱" durationMs={700} />
              </motion.span>
            </div>
            <button
              type="button"
              onClick={onOpenLedger}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/[0.08] hover:bg-white/[0.15] text-xs font-semibold text-white transition-colors cursor-pointer min-h-[44px] whitespace-nowrap shrink-0"
            >
              <span>Full Ledger</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </section>

        {/* Active Machinery Fleet */}
        <section aria-label="Active Machinery Fleet">
          <div className="flex items-center justify-between mb-2.5 px-1">
            <div className="flex items-baseline gap-2">
              <h2 className="font-display text-base font-bold text-[#0b111b]">Active Machinery</h2>
              <span className="font-mono-num text-xs text-black/50 tabular-nums">
                · {user.activeUnits.length} active
              </span>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('products')}
              className="text-xs font-semibold text-[#b45309] hover:text-[#92400e] inline-flex items-center gap-1 min-h-[44px] px-2 cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>Browse Fleet</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {user.activeUnits.length === 0 ? (
            <div className="rounded-2xl bg-white border border-black/[0.07] p-6 text-center">
              <p className="text-sm font-semibold text-[#0b111b]">No machinery units deployed</p>
              <p className="text-xs text-black/60 mt-1">
                Buy an M1 Crawler Excavator starting at ₱350 to earn daily payouts and unlock Peso spins.
              </p>
              <button
                type="button"
                onClick={() => onNavigateTab('products')}
                className="mt-4 px-5 min-h-[44px] rounded-xl bg-[#0b111b] text-white text-xs font-semibold hover:bg-[#172133] transition-colors cursor-pointer whitespace-nowrap"
              >
                Explore Heavy Machinery
              </button>
            </div>
          ) : (
            <div className="rounded-2xl bg-white border border-black/[0.07] divide-y divide-black/[0.06] overflow-hidden">
              {user.activeUnits.map((unit) => (
                <button
                  key={unit.id}
                  type="button"
                  onClick={() => onNavigateTab('products')}
                  className="w-full hover:bg-black/[0.02] px-4 py-3.5 min-h-[64px] flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-10 h-10 rounded-xl bg-[#0b111b] text-[#f59e0b] font-display font-bold text-sm flex items-center justify-center shrink-0">
                      {unit.code}
                    </span>
                    <div className="min-w-0">
                      <p className="font-display font-bold text-sm text-[#0b111b] truncate">
                        {unit.category}
                      </p>
                      <p className="font-mono-num text-xs text-black/55 mt-0.5 tabular-nums">
                        Day {unit.daysElapsed}/{unit.durationDays} · ₱{unit.price.toLocaleString()}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-mono-num text-sm font-bold text-[#0f766e] tabular-nums">
                      +₱{unit.dailyYield.toLocaleString()}/day
                    </p>
                    <p className="font-mono-num text-xs text-black/50 mt-0.5 tabular-nums">
                      Earned ₱{unit.totalEarned.toLocaleString()}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Right Action & Activity Column */}
      <div className="lg:col-span-5 space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onOpenDeposit}
            className="rounded-2xl bg-white border border-black/[0.07] hover:border-[#d97706]/60 p-4 text-left transition-all hover:-translate-y-0.5 cursor-pointer group"
          >
            <div className="flex items-start justify-between">
              <span className="w-10 h-10 rounded-xl bg-[#d97706] text-[#0b111b] flex items-center justify-center">
                <ArrowDownLeft className="w-5 h-5" />
              </span>
              <ArrowUpRight className="w-4 h-4 text-black/40 group-hover:text-[#b45309] transition-colors" />
            </div>
            <p className="font-display font-bold text-base text-[#0b111b] mt-4">Deposit</p>
            <p className="text-xs text-black/55 mt-0.5">Min ₱350 · GCash/Maya</p>
          </button>

          <button
            type="button"
            onClick={onOpenWithdraw}
            className="rounded-2xl bg-white border border-black/[0.07] hover:border-black/25 p-4 text-left transition-all hover:-translate-y-0.5 cursor-pointer group"
          >
            <div className="flex items-start justify-between">
              <span className="w-10 h-10 rounded-xl bg-[#0b111b] text-white flex items-center justify-center">
                <ArrowUpRight className="w-5 h-5" />
              </span>
              <ArrowUpRight className="w-4 h-4 text-black/40 group-hover:text-[#0b111b] transition-colors" />
            </div>
            <p className="font-display font-bold text-base text-[#0b111b] mt-4">Withdraw</p>
            <p className="text-xs text-black/55 mt-0.5">Min ₱150 · 1+ Plan</p>
          </button>
        </div>

        {/* Daily Site Shift Check-in */}
        <div className="rounded-2xl bg-white border border-black/[0.07] p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            <span className="w-10 h-10 rounded-xl bg-[#d97706]/12 text-[#b45309] flex items-center justify-center shrink-0">
              <HardHat className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <p className="font-display font-bold text-sm text-[#0b111b]">Site Shift Check-in</p>
              <p className="font-mono-num text-xs text-black/55 mt-0.5 truncate">
                {checkedInToday && user.lastCheckInAmount
                  ? `Claimed +₱${user.lastCheckInAmount} today`
                  : '₱2–₱12 daily attendance'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleCheckInClick}
            disabled={checkedInToday || checkingIn}
            className={`min-h-[44px] px-4 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors shrink-0 whitespace-nowrap ${
              checkedInToday
                ? 'bg-emerald-600/10 text-[#0f766e] border border-emerald-600/20 cursor-default'
                : 'bg-[#0b111b] hover:bg-[#172133] text-white cursor-pointer'
            }`}
          >
            {checkedInToday ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>Done</span>
              </>
            ) : checkingIn ? (
              <span>Claiming...</span>
            ) : (
              <span>Check In</span>
            )}
          </button>
        </div>

        {/* Works Vault Peso Spin Banner */}
        <button
          type="button"
          onClick={onOpenWheel}
          className="w-full rounded-3xl bg-[#0b111b] bg-blueprint-grid text-white p-5 border border-white/10 shadow-xl shadow-black/15 flex items-center justify-between gap-4 text-left group cursor-pointer overflow-hidden relative transition-transform hover:-translate-y-0.5"
        >
          <div className="relative z-10 max-w-[58%]">
            <p className="font-mono-num text-xs text-[#f59e0b] tabular-nums">
              Peso Vault · {user.spinsRemaining} {user.spinsRemaining === 1 ? 'spin' : 'spins'}
            </p>
            <h3 className="font-display text-xl sm:text-2xl font-extrabold tracking-tight leading-tight mt-1.5 text-balance">
              Spin &amp; Win <span className="text-[#f59e0b]">₱40 – ₱5,000</span>
            </h3>
            <p className="text-xs text-white/65 mt-1.5 leading-relaxed">
              Pesos only · Buy machinery or invite a friend who buys machinery to trigger a spin
            </p>
            <span className="mt-4 min-h-[40px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#d97706] text-[#0b111b] font-display font-bold text-xs group-hover:bg-[#f59e0b] transition-colors whitespace-nowrap">
              <span>{isWheelUnlocked ? 'Spin Peso Wheel' : 'View Unlock Rules'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </div>

          <div className="relative z-10 w-32 h-32 sm:w-36 sm:h-36 shrink-0">
            <svg viewBox="0 0 160 160" className="w-full h-full drop-shadow-lg" aria-hidden="true">
              <circle cx="80" cy="80" r="76" fill="#121a28" stroke="#313f57" strokeWidth="3" />
              {WHEEL_PRIZES.map((prize, idx) => {
                const count = WHEEL_PRIZES.length;
                const anglePer = (2 * Math.PI) / count;
                const start = idx * anglePer - Math.PI / 2 - anglePer / 2;
                const end = start + anglePer;
                const x1 = 80 + 70 * Math.cos(start);
                const y1 = 80 + 70 * Math.sin(start);
                const x2 = 80 + 70 * Math.cos(end);
                const y2 = 80 + 70 * Math.sin(end);
                const isTop = idx === 0;
                const fill = isTop ? '#d97706' : idx % 2 === 0 ? '#1d2636' : '#131923';
                const mid = (start + end) / 2;
                const tx = 80 + 50 * Math.cos(mid);
                const ty = 80 + 50 * Math.sin(mid);
                return (
                  <g key={prize}>
                    <path
                      d={`M80,80 L${x1},${y1} A70,70 0 0,1 ${x2},${y2} Z`}
                      fill={fill}
                      stroke="#0b111b"
                      strokeWidth="1.5"
                    />
                    <text
                      x={tx}
                      y={ty}
                      fill={isTop ? '#0b111b' : '#ffffff'}
                      fontSize="7"
                      fontWeight="700"
                      textAnchor="middle"
                      dominantBaseline="middle"
                      transform={`rotate(${(mid * 180) / Math.PI + 90}, ${tx}, ${ty})`}
                    >
                      ₱{prize.toLocaleString()}
                    </text>
                  </g>
                );
              })}
              <circle cx="80" cy="80" r="20" fill="#d97706" stroke="#ffffff" strokeWidth="2.5" />
              <text
                x="80"
                y="81"
                fill="#0b111b"
                fontSize="11"
                fontWeight="800"
                textAnchor="middle"
                dominantBaseline="middle"
              >
                ₱
              </text>
            </svg>
          </div>
        </button>

        {/* Recent Ledger Activity Preview */}
        <section aria-label="Recent Ledger Activity" className="rounded-2xl bg-white border border-black/[0.07] overflow-hidden">
          <div className="px-4 py-3.5 border-b border-black/[0.06] flex items-center justify-between">
            <h2 className="font-display text-sm font-bold text-[#0b111b]">Recent Activity</h2>
            <button
              type="button"
              onClick={onOpenLedger}
              className="text-xs font-semibold text-[#b45309] hover:text-[#92400e] min-h-[36px] px-2 cursor-pointer whitespace-nowrap"
            >
              View All
            </button>
          </div>
          {recentLedger.length === 0 ? (
            <p className="px-4 py-6 text-xs text-black/55 text-center">No transactions recorded yet.</p>
          ) : (
            <div className="divide-y divide-black/[0.06]">
              {recentLedger.map((entry) => (
                <div key={entry.id} className="px-4 py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-xs font-bold text-[#0b111b] truncate">{entry.title}</p>
                      {(entry.status === 'Pending' || entry.status === 'Rejected') && (
                        <span
                          className={`text-[10px] font-mono-num font-bold shrink-0 ${
                            entry.status === 'Pending' ? 'text-[#b45309]' : 'text-red-600'
                          }`}
                        >
                          · {entry.status}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-black/55 mt-0.5 truncate">{entry.subtitle}</p>
                  </div>
                  <span
                    className={`font-mono-num text-xs font-bold tabular-nums shrink-0 ${
                      entry.status === 'Rejected'
                        ? 'text-black/40 line-through'
                        : entry.amount >= 0
                        ? 'text-[#0f766e]'
                        : 'text-[#0b111b]'
                    }`}
                  >
                    {entry.amount >= 0 ? '+' : '-'}₱{Math.abs(entry.amount).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
