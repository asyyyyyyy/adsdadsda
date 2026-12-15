import { useEffect, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Check,
  Gift,
  Hammer,
  Headphones,
  Send,
  ShieldAlert,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { createSupportTicket, fetchSupportTickets } from '../lib/api.ts';
import type { PayoutChannel, SupportTicket, UserAccount } from '../types.ts';
import { MIN_DEPOSIT_PHP, MIN_WITHDRAWAL_PHP, WHEEL_PRIZES } from '../types.ts';

export type ActiveModalType =
  | null
  | 'deposit'
  | 'withdraw'
  | 'ledger'
  | 'wheel'
  | 'notifications'
  | 'support'
  | 'payout'
  | 'editProfile'
  | 'assets'
  | 'giftCode';

interface ModalsProps {
  modal: ActiveModalType;
  user: UserAccount;
  onClose: () => void;
  onDeposit: (amount: number, channel: PayoutChannel, referenceNumber?: string) => Promise<void>;
  onWithdraw: (amount: number) => Promise<void>;
  onSpinWheel: () => Promise<{ prizeIndex: number; amount: number }>;
  onUpdateProfile: (payload: {
    displayName?: string;
    payoutChannel?: PayoutChannel;
    payoutAccountNumber?: string;
    payoutAccountName?: string;
  }) => Promise<void>;
  onRedeemGiftCode: (code: string) => Promise<number>;
  onMarkNotificationsRead: () => Promise<void>;
  onNavigateProducts: () => void;
  onNavigateTeam: () => void;
}

export function Modals({
  modal,
  user,
  onClose,
  onDeposit,
  onWithdraw,
  onSpinWheel,
  onUpdateProfile,
  onRedeemGiftCode,
  onMarkNotificationsRead,
  onNavigateProducts,
  onNavigateTeam,
}: ModalsProps) {
  useEffect(() => {
    if (!modal) {
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [modal, onClose]);

  if (!modal) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      {modal === 'deposit' && <DepositDialog onClose={onClose} onDeposit={onDeposit} />}
      {modal === 'withdraw' && (
        <WithdrawDialog
          user={user}
          onClose={onClose}
          onWithdraw={onWithdraw}
          onBrowsePlans={() => {
            onClose();
            onNavigateProducts();
          }}
        />
      )}
      {modal === 'ledger' && <LedgerDialog user={user} onClose={onClose} />}
      {modal === 'wheel' && (
        <WheelDialog
          user={user}
          onClose={onClose}
          onSpinWheel={onSpinWheel}
          onNavigateProducts={() => {
            onClose();
            onNavigateProducts();
          }}
          onNavigateTeam={() => {
            onClose();
            onNavigateTeam();
          }}
        />
      )}
      {modal === 'notifications' && (
        <NotificationsDialog
          user={user}
          onClose={onClose}
          onMarkRead={onMarkNotificationsRead}
        />
      )}
      {modal === 'support' && <SupportDialog onClose={onClose} />}
      {modal === 'payout' && (
        <PayoutDialog user={user} onClose={onClose} onSave={onUpdateProfile} />
      )}
      {modal === 'editProfile' && (
        <EditProfileDialog user={user} onClose={onClose} onSave={onUpdateProfile} />
      )}
      {modal === 'assets' && (
        <AssetsDialog
          user={user}
          onClose={onClose}
          onBrowse={() => {
            onClose();
            onNavigateProducts();
          }}
        />
      )}
      {modal === 'giftCode' && (
        <GiftCodeDialog onClose={onClose} onRedeem={onRedeemGiftCode} />
      )}
    </div>
  );
}

function DepositDialog({
  onClose,
  onDeposit,
}: {
  onClose: () => void;
  onDeposit: (amount: number, channel: PayoutChannel, referenceNumber?: string) => Promise<void>;
}) {
  const [channel, setChannel] = useState<PayoutChannel>('GCash');
  const [amount, setAmount] = useState(String(MIN_DEPOSIT_PHP));
  const [referenceNumber, setReferenceNumber] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const presets = [350, 900, 2000, 3800, 7000];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const num = Number(amount);
    if (!Number.isFinite(num) || num < MIN_DEPOSIT_PHP) {
      setError(`Minimum deposit is ₱${MIN_DEPOSIT_PHP}.`);
      return;
    }
    setLoading(true);
    try {
      await onDeposit(num, channel, referenceNumber.trim() || undefined);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Deposit failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-white p-6 space-y-5 shadow-2xl">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span className="w-9 h-9 rounded-xl bg-[#d97706] text-[#0b111b] flex items-center justify-center">
            <ArrowDownLeft className="w-4 h-4" />
          </span>
          <div>
            <h3 className="font-display text-lg font-bold">Deposit Funds</h3>
            <p className="text-xs text-black/55">Minimum ₱{MIN_DEPOSIT_PHP} · Site Verification</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="w-11 h-11 rounded-full hover:bg-black/5 flex items-center justify-center cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-2.5">
          {(['GCash', 'Maya'] as const).map((ch) => (
            <button
              key={ch}
              type="button"
              onClick={() => setChannel(ch)}
              className={`h-11 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                channel === ch
                  ? 'bg-[#0b111b] border-[#0b111b] text-white'
                  : 'bg-[#f3f5f8] border-transparent text-black/70 hover:text-black'
              }`}
            >
              {ch}
            </button>
          ))}
        </div>

        <div>
          <label htmlFor="deposit-amt" className="block text-xs font-semibold text-black/70 mb-1.5">
            Amount (PHP · Min ₱{MIN_DEPOSIT_PHP})
          </label>
          <input
            id="deposit-amt"
            type="number"
            min={MIN_DEPOSIT_PHP}
            max={500000}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="h-12 w-full rounded-xl bg-[#f3f5f8] px-4 font-mono-num text-base font-bold focus:outline-none focus:ring-2 focus:ring-[#d97706]"
          />
          <div className="flex flex-wrap gap-2 mt-2.5">
            {presets.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setAmount(String(p))}
                className={`min-h-[36px] px-3 py-1.5 rounded-lg font-mono-num text-xs font-semibold cursor-pointer ${
                  Number(amount) === p
                    ? 'bg-[#d97706] text-[#0b111b]'
                    : 'bg-[#f3f5f8] text-black/70 hover:bg-black/10'
                }`}
              >
                ₱{p.toLocaleString()}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label htmlFor="deposit-ref" className="block text-xs font-semibold text-black/70 mb-1.5">
            {channel} Reference No. (Optional)
          </label>
          <input
            id="deposit-ref"
            type="text"
            maxLength={32}
            placeholder={`Enter ${channel} reference number for verification`}
            value={referenceNumber}
            onChange={(e) => setReferenceNumber(e.target.value.toUpperCase())}
            className="h-11 w-full rounded-xl bg-[#f3f5f8] px-4 font-mono-num text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#d97706]"
          />
        </div>

        {error && (
          <p className="text-xs text-red-700 bg-red-500/10 rounded-xl px-3.5 py-2.5">{error}</p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full h-12 rounded-xl bg-[#d97706] hover:bg-[#f59e0b] disabled:opacity-60 text-[#0b111b] font-display font-bold text-sm cursor-pointer"
        >
          {loading ? 'Submitting Deposit...' : `Submit ${channel} Deposit`}
        </button>
      </form>
    </div>
  );
}

function WithdrawDialog({
  user,
  onClose,
  onWithdraw,
  onBrowsePlans,
}: {
  user: UserAccount;
  onClose: () => void;
  onWithdraw: (amount: number) => Promise<void>;
  onBrowsePlans: () => void;
}) {
  const hasActivePlan = user.activeUnits.length >= 1;
  const [amount, setAmount] = useState(
    user.availableBalance >= MIN_WITHDRAWAL_PHP
      ? String(user.availableBalance)
      : String(MIN_WITHDRAWAL_PHP)
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!hasActivePlan) {
      setError('You must buy at least one machinery plan before withdrawing.');
      return;
    }
    const num = Number(amount);
    if (!Number.isFinite(num) || num < MIN_WITHDRAWAL_PHP) {
      setError(`Minimum withdrawal is ₱${MIN_WITHDRAWAL_PHP}.`);
      return;
    }
    if (num > user.availableBalance) {
      setError('Insufficient available balance.');
      return;
    }
    setLoading(true);
    try {
      await onWithdraw(num);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Withdrawal failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-white p-6 space-y-5 shadow-2xl">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span className="w-9 h-9 rounded-xl bg-[#0b111b] text-white flex items-center justify-center">
            <ArrowUpRight className="w-4 h-4" />
          </span>
          <div>
            <h3 className="font-display text-lg font-bold">Withdraw Balance</h3>
            <p className="text-xs text-black/55">
              Min ₱{MIN_WITHDRAWAL_PHP} · Site Verification
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="w-11 h-11 rounded-full hover:bg-black/5 flex items-center justify-center cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {!hasActivePlan ? (
        <div className="rounded-2xl bg-amber-50 border border-[#d97706]/30 p-5 space-y-3">
          <div className="flex items-center gap-2.5 text-[#92400e]">
            <ShieldAlert className="w-5 h-5 shrink-0" />
            <p className="font-display font-bold text-sm">Active Machinery Plan Required</p>
          </div>
          <p className="text-xs text-black/70 leading-relaxed">
            To request a withdrawal (minimum ₱{MIN_WITHDRAWAL_PHP}), contractors must buy at least
            one heavy machinery lease plan first.
          </p>
          <button
            type="button"
            onClick={onBrowsePlans}
            className="w-full h-11 rounded-xl bg-[#0b111b] hover:bg-[#172133] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Hammer className="w-4 h-4 text-[#f59e0b]" />
            <span>Browse Machinery Plans (From ₱350)</span>
          </button>
        </div>
      ) : (
        <>
          <div className="rounded-xl bg-[#f3f5f8] px-4 py-3 flex items-center justify-between text-xs">
            <span className="text-black/60">Destination</span>
            <span className="font-mono-num font-bold">
              {user.payoutChannel} ··{user.payoutAccountNumber.slice(-4)}
            </span>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="withdraw-amt" className="text-xs font-semibold text-black/70">
                  Amount (Available: ₱{user.availableBalance.toLocaleString()} · Min ₱
                  {MIN_WITHDRAWAL_PHP})
                </label>
                <button
                  type="button"
                  onClick={() => setAmount(String(user.availableBalance))}
                  className="text-xs font-bold text-[#b45309] min-h-[36px] px-2 cursor-pointer"
                >
                  Max
                </button>
              </div>
              <input
                id="withdraw-amt"
                type="number"
                min={MIN_WITHDRAWAL_PHP}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="h-12 w-full rounded-xl bg-[#f3f5f8] px-4 font-mono-num text-base font-bold focus:outline-none focus:ring-2 focus:ring-[#0b111b]"
              />
            </div>

            {error && (
              <p className="text-xs text-red-700 bg-red-500/10 rounded-xl px-3.5 py-2.5">{error}</p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full h-12 rounded-xl bg-[#0b111b] hover:bg-[#172133] disabled:opacity-60 text-white font-display font-semibold text-sm cursor-pointer"
            >
              {loading ? 'Submitting Withdrawal...' : `Request ${user.payoutChannel} Withdrawal`}
            </button>
          </form>
        </>
      )}
    </div>
  );
}

function LedgerDialog({ user, onClose }: { user: UserAccount; onClose: () => void }) {
  const [filter, setFilter] = useState<'all' | 'in' | 'out'>('all');

  const items = user.ledger.filter((item) => {
    if (filter === 'in') {
      return item.amount >= 0;
    }
    if (filter === 'out') {
      return item.amount < 0;
    }
    return true;
  });

  return (
    <div className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl bg-white p-6 max-h-[82vh] flex flex-col shadow-2xl">
      <div className="flex items-center justify-between pb-4 border-b border-black/[0.06]">
        <div>
          <h3 className="font-display text-lg font-bold">Site Ledger</h3>
          <p className="font-mono-num text-xs text-black/55 mt-0.5 tabular-nums">
            Available: ₱{user.availableBalance.toLocaleString()}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="w-11 h-11 rounded-full hover:bg-black/5 flex items-center justify-center cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex items-center gap-1.5 py-3">
        {(
          [
            { id: 'all', label: 'All Entries' },
            { id: 'in', label: 'Credits' },
            { id: 'out', label: 'Debits' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
              filter === tab.id ? 'bg-[#0b111b] text-white' : 'bg-[#f3f5f8] text-black/65'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="overflow-y-auto flex-1 divide-y divide-black/[0.06] pr-1">
        {items.length === 0 ? (
          <p className="text-xs text-black/50 text-center py-8">No ledger entries found.</p>
        ) : (
          items.map((entry) => (
            <div
              key={entry.id}
              className="py-3 flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <p className="text-xs font-bold text-[#0b111b] truncate">{entry.title}</p>
                <p className="text-xs text-black/55 mt-0.5 truncate">{entry.subtitle}</p>
              </div>
              <div className="text-right shrink-0">
                <p
                  className={`font-mono-num text-sm font-bold tabular-nums ${
                    entry.status === 'Rejected'
                      ? 'text-black/40 line-through'
                      : entry.amount >= 0
                      ? 'text-[#0f766e]'
                      : 'text-[#0b111b]'
                  }`}
                >
                  {entry.amount >= 0 ? '+' : '-'}₱{Math.abs(entry.amount).toLocaleString()}
                </p>
                <p className="font-mono-num text-[11px] text-black/45">
                  {entry.status !== 'Completed' ? `${entry.status} · ` : ''}
                  {new Date(entry.createdAt).toLocaleDateString('en-PH', {
                    month: 'short',
                    day: 'numeric',
                  })}
                </p>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

function WheelDialog({
  user,
  onClose,
  onSpinWheel,
  onNavigateProducts,
  onNavigateTeam,
}: {
  user: UserAccount;
  onClose: () => void;
  onSpinWheel: () => Promise<{ prizeIndex: number; amount: number }>;
  onNavigateProducts: () => void;
  onNavigateTeam: () => void;
}) {
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [wonAmount, setWonAmount] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const sectorAngle = 360 / WHEEL_PRIZES.length;
  const hasBoughtMachinery = user.activeUnits.length > 0;
  const friendsBoughtCount = user.teamMembers.filter(
    (m) => m.activeUnits > 0 || m.invested > 0
  ).length;
  const hasFriendBoughtMachinery = friendsBoughtCount > 0;
  const isQualified = hasBoughtMachinery || hasFriendBoughtMachinery;
  const canSpin = user.spinsRemaining > 0 && isQualified;

  const handleSpin = async () => {
    if (spinning || !canSpin) {
      return;
    }
    setError(null);
    setWonAmount(null);
    setSpinning(true);
    try {
      const result = await onSpinWheel();
      const targetSectorCenter = result.prizeIndex * sectorAngle;
      const currentMod = rotation % 360;
      const desiredMod = (360 - targetSectorCenter) % 360;
      const delta = (desiredMod - currentMod + 360) % 360;
      setRotation((prev) => prev + 360 * 5 + delta);

      setTimeout(() => {
        setSpinning(false);
        setWonAmount(result.amount);
      }, 3100);
    } catch (err) {
      setSpinning(false);
      setError(err instanceof Error ? err.message : 'Unable to spin.');
    }
  };

  return (
    <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-[#0b111b] bg-blueprint-grid text-white border border-white/12 p-6 space-y-5 shadow-2xl max-h-[90vh] overflow-y-auto">
      <div className="flex items-center justify-between">
        <div>
          <p className="font-mono-num text-xs text-[#f59e0b]">
            100% Peso Cash Prizes · ₱40 – ₱5,000
          </p>
          <h3 className="font-display text-xl font-extrabold mt-0.5">
            Works Peso Wheel
          </h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="w-11 h-11 rounded-full bg-white/10 hover:bg-white/15 flex items-center justify-center cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="relative w-64 h-64 mx-auto flex items-center justify-center">
        <div
          className="absolute -top-2 left-1/2 -translate-x-1/2 z-20 w-0 h-0 border-l-[10px] border-r-[10px] border-t-[16px] border-l-transparent border-r-transparent border-t-[#f59e0b] drop-shadow"
          aria-hidden="true"
        />
        <div
          className="w-64 h-64 transition-transform duration-[3000ms] ease-[cubic-bezier(0.16,1,0.3,1)]"
          style={{ transform: `rotate(${rotation}deg)` }}
        >
          <svg viewBox="0 0 240 240" className="w-full h-full">
            <circle cx="120" cy="120" r="115" fill="#121a28" stroke="#313f57" strokeWidth="4" />
            {WHEEL_PRIZES.map((prize, idx) => {
              const count = WHEEL_PRIZES.length;
              const anglePer = (2 * Math.PI) / count;
              const start = idx * anglePer - Math.PI / 2 - anglePer / 2;
              const end = start + anglePer;
              const x1 = 120 + 106 * Math.cos(start);
              const y1 = 120 + 106 * Math.sin(start);
              const x2 = 120 + 106 * Math.cos(end);
              const y2 = 120 + 106 * Math.sin(end);
              const isTop = idx === 0;
              const fill = isTop ? '#d97706' : idx % 2 === 0 ? '#1d2636' : '#131923';
              const mid = (start + end) / 2;
              const tx = 120 + 76 * Math.cos(mid);
              const ty = 120 + 76 * Math.sin(mid);
              const rx = 120 + 111 * Math.cos(start);
              const ry = 120 + 111 * Math.sin(start);
              return (
                <g key={prize}>
                  <path
                    d={`M120,120 L${x1},${y1} A106,106 0 0,1 ${x2},${y2} Z`}
                    fill={fill}
                    stroke="#0b111b"
                    strokeWidth="2"
                  />
                  <circle cx={rx} cy={ry} r="2" fill="#f59e0b" />
                  <text
                    x={tx}
                    y={ty}
                    fill={isTop ? '#0b111b' : '#ffffff'}
                    fontSize="11"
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
          </svg>
        </div>

        <button
          type="button"
          onClick={handleSpin}
          disabled={spinning || !canSpin}
          className="absolute z-10 w-16 h-16 rounded-full bg-[#d97706] hover:bg-[#f59e0b] disabled:bg-white/20 disabled:text-white/60 text-[#0b111b] font-display font-extrabold text-xs border-4 border-white shadow-xl flex flex-col items-center justify-center cursor-pointer disabled:cursor-not-allowed"
        >
          <span className="text-sm leading-none font-black">₱</span>
          <span className="mt-0.5">SPIN</span>
        </button>
      </div>

      {wonAmount !== null && (
        <div className="rounded-2xl bg-emerald-500/20 border border-emerald-400/40 px-4 py-3 text-center">
          <p className="text-xs text-emerald-300 font-semibold">Peso Cash Prize Credited!</p>
          <p className="font-display text-2xl font-extrabold text-white mt-0.5 tabular-nums">
            +₱{wonAmount.toLocaleString()}
          </p>
        </div>
      )}

      {error && (
        <p className="text-xs text-red-200 bg-red-500/20 rounded-xl px-4 py-2.5 text-center">
          {error}
        </p>
      )}

      {/* Eligibility & Trigger Paths */}
      <div className="rounded-2xl bg-white/[0.05] border border-white/10 p-4 space-y-2.5 text-xs">
        <div className="flex items-center justify-between">
          <span className="text-white/70">Available Spins</span>
          <span className="font-mono-num font-bold text-[#f59e0b] tabular-nums">
            {user.spinsRemaining} {user.spinsRemaining === 1 ? 'spin' : 'spins'}
          </span>
        </div>
        <div className="pt-2 border-t border-white/10 space-y-1.5">
          <p className="text-white/60">Unlock spins by completing either action:</p>
          <div className="flex items-center justify-between">
            <span className="text-white/85">1. Buy a machinery unit</span>
            <span
              className={`font-mono-num font-semibold ${
                hasBoughtMachinery ? 'text-emerald-400' : 'text-white/50'
              }`}
            >
              {hasBoughtMachinery ? `${user.activeUnits.length} unit(s)` : 'Pending'}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-white/85">2. Invite a friend who buys machinery</span>
            <span
              className={`font-mono-num font-semibold ${
                hasFriendBoughtMachinery ? 'text-emerald-400' : 'text-white/50'
              }`}
            >
              {hasFriendBoughtMachinery ? `${friendsBoughtCount} friend(s)` : 'Pending'}
            </span>
          </div>
        </div>
      </div>

      {canSpin ? (
        <button
          type="button"
          onClick={handleSpin}
          disabled={spinning}
          className="w-full h-12 rounded-xl bg-[#d97706] hover:bg-[#f59e0b] text-[#0b111b] font-display font-bold text-sm cursor-pointer disabled:opacity-60"
        >
          {spinning ? 'Spinning Peso Wheel...' : `Spin Wheel (${user.spinsRemaining} left)`}
        </button>
      ) : (
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onNavigateProducts}
            className="h-11 rounded-xl bg-[#d97706] hover:bg-[#f59e0b] text-[#0b111b] font-display font-bold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Hammer className="w-3.5 h-3.5" />
            <span>Buy Machinery</span>
          </button>
          <button
            type="button"
            onClick={onNavigateTeam}
            className="h-11 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white font-display font-bold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Users className="w-3.5 h-3.5 text-[#f59e0b]" />
            <span>Invite Friends</span>
          </button>
        </div>
      )}
    </div>
  );
}

function NotificationsDialog({
  user,
  onClose,
  onMarkRead,
}: {
  user: UserAccount;
  onClose: () => void;
  onMarkRead: () => Promise<void>;
}) {
  return (
    <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-white p-6 space-y-4 shadow-2xl">
      <div className="flex items-center justify-between pb-3 border-b border-black/[0.06]">
        <h3 className="font-display text-lg font-bold">Site Alerts</h3>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onMarkRead}
            className="text-xs font-semibold text-[#b45309] hover:underline min-h-[36px] px-2 py-1 cursor-pointer"
          >
            Mark all read
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-11 h-11 rounded-full hover:bg-black/5 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="space-y-2.5 max-h-[60vh] overflow-y-auto">
        {user.notifications.map((n) => (
          <div
            key={n.id}
            className={`rounded-2xl p-4 border ${
              n.read ? 'bg-[#f3f5f8] border-transparent' : 'bg-amber-50/70 border-[#d97706]/25'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-bold text-[#0b111b]">{n.title}</p>
              <span className="font-mono-num text-[11px] text-black/45">{n.time}</span>
            </div>
            <p className="text-xs text-black/65 mt-1 leading-relaxed">{n.body}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function SupportDialog({ onClose }: { onClose: () => void }) {
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [loadingTickets, setLoadingTickets] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchSupportTickets()
      .then((res) => setTickets(res.tickets))
      .catch(() => {})
      .finally(() => setLoadingTickets(false));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await createSupportTicket(subject || 'Site Engineering Inquiry', message);
      setTickets((prev) => [res.ticket, ...prev]);
      setSubject('');
      setMessage('');
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit ticket.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-white p-6 space-y-4 shadow-2xl max-h-[88vh] flex flex-col">
      <div className="flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2.5">
          <span className="w-9 h-9 rounded-xl bg-[#0b111b] text-[#f59e0b] flex items-center justify-center">
            <Headphones className="w-4 h-4" />
          </span>
          <div>
            <h3 className="font-display text-lg font-bold">Site Engineering Desk</h3>
            <p className="text-xs text-black/55">DM Consunji, Inc. Customer Service</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="w-11 h-11 rounded-full hover:bg-black/5 flex items-center justify-center cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="overflow-y-auto space-y-4 pr-1">
        {sent ? (
          <div className="rounded-2xl bg-amber-50 border border-[#d97706]/30 p-4 space-y-2">
            <p className="text-sm font-bold text-[#92400e] inline-flex items-center gap-1.5">
              <Check className="w-4 h-4" />
              <span>Ticket Sent to Engineering Desk</span>
            </p>
            <p className="text-xs text-black/70 leading-relaxed">
              Your inquiry is queued for the DM Consunji, Inc. Engineering Desk. Replies appear below
              and in Site Alerts.
            </p>
            <button
              type="button"
              onClick={() => setSent(false)}
              className="mt-1 w-full h-10 rounded-xl bg-[#0b111b] text-white text-xs font-semibold cursor-pointer"
            >
              Submit Another Inquiry
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="rounded-xl bg-[#f3f5f8] p-3.5 text-xs text-black/70 space-y-1.5">
              <p className="font-bold text-[#0b111b]">Quick Site Notes</p>
              <p>· Minimum deposit is ₱{MIN_DEPOSIT_PHP}; credited once verified.</p>
              <p>
                · Minimum withdrawal is ₱{MIN_WITHDRAWAL_PHP} (must own at least 1 machinery plan).
              </p>
              <p>· Peso Wheel spins unlock when you or an invited friend buys machinery.</p>
            </div>

            <input
              type="text"
              maxLength={80}
              placeholder="Topic (e.g., Deposit ref verification, Withdrawal, Machinery)"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="h-11 w-full rounded-xl bg-[#f3f5f8] px-3.5 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#d97706]"
            />

            <textarea
              rows={3}
              required
              placeholder="Describe your inquiry..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full rounded-xl bg-[#f3f5f8] p-3.5 text-xs focus:outline-none focus:ring-2 focus:ring-[#d97706]"
            />
            {error && <p className="text-xs text-red-700">{error}</p>}
            <button
              type="submit"
              disabled={submitting}
              className="w-full h-11 rounded-xl bg-[#0b111b] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{submitting ? 'Sending...' : 'Send to Customer Service'}</span>
            </button>
          </form>
        )}

        <div className="pt-2 border-t border-black/[0.06] space-y-2.5">
          <p className="text-xs font-bold text-[#0b111b]">Your Support Tickets</p>
          {loadingTickets ? (
            <p className="text-xs text-black/50">Loading tickets...</p>
          ) : tickets.length === 0 ? (
            <p className="text-xs text-black/50">No support tickets sent yet.</p>
          ) : (
            tickets.map((t) => (
              <div
                key={t.id}
                className="rounded-xl bg-[#f3f5f8] p-3.5 space-y-2 border border-black/[0.05]"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold text-[#0b111b] truncate">{t.subject}</p>
                  <span
                    className={`text-[10px] font-mono-num font-bold uppercase shrink-0 ${
                      t.status === 'resolved' ? 'text-[#0f766e]' : 'text-[#b45309]'
                    }`}
                  >
                    {t.status}
                  </span>
                </div>
                <p className="text-xs text-black/70">{t.message}</p>
                {t.ownerReply && (
                  <div className="rounded-lg bg-white p-2.5 border border-black/[0.06]">
                    <p className="text-[10px] font-mono-num font-bold text-[#b45309]">
                      Engineering Desk Reply
                    </p>
                    <p className="text-xs text-[#0b111b] mt-0.5">{t.ownerReply}</p>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

function PayoutDialog({
  user,
  onClose,
  onSave,
}: {
  user: UserAccount;
  onClose: () => void;
  onSave: (payload: {
    payoutChannel: PayoutChannel;
    payoutAccountNumber: string;
    payoutAccountName: string;
  }) => Promise<void>;
}) {
  const [channel, setChannel] = useState<PayoutChannel>(user.payoutChannel);
  const [accountNumber, setAccountNumber] = useState(user.payoutAccountNumber);
  const [accountName, setAccountName] = useState(user.payoutAccountName);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await onSave({
        payoutChannel: channel,
        payoutAccountNumber: accountNumber,
        payoutAccountName: accountName,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Update failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-white p-6 space-y-4 shadow-2xl">
      <div className="flex items-center justify-between">
        <h3 className="font-display text-lg font-bold">Payout Account</h3>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="w-11 h-11 rounded-full hover:bg-black/5 flex items-center justify-center cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-2.5">
          {(['GCash', 'Maya'] as const).map((ch) => (
            <button
              key={ch}
              type="button"
              onClick={() => setChannel(ch)}
              className={`h-11 rounded-xl text-xs font-bold cursor-pointer ${
                channel === ch ? 'bg-[#0b111b] text-white' : 'bg-[#f3f5f8] text-black/70'
              }`}
            >
              {ch}
            </button>
          ))}
        </div>

        <div>
          <label htmlFor="payout-num" className="block text-xs font-semibold text-black/70 mb-1.5">
            {channel} Mobile Number
          </label>
          <input
            id="payout-num"
            type="tel"
            required
            value={accountNumber}
            onChange={(e) => setAccountNumber(e.target.value)}
            className="h-11 w-full rounded-xl bg-[#f3f5f8] px-4 font-mono-num text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-[#d97706]"
          />
        </div>

        <div>
          <label htmlFor="payout-name" className="block text-xs font-semibold text-black/70 mb-1.5">
            Account Holder Name
          </label>
          <input
            id="payout-name"
            type="text"
            required
            value={accountName}
            onChange={(e) => setAccountName(e.target.value)}
            className="h-11 w-full rounded-xl bg-[#f3f5f8] px-4 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-[#d97706]"
          />
        </div>

        {error && <p className="text-xs text-red-700">{error}</p>}

        <button
          type="submit"
          disabled={loading}
          className="w-full h-11 rounded-xl bg-[#0b111b] text-white font-semibold text-sm cursor-pointer"
        >
          {loading ? 'Saving...' : 'Save Payout Account'}
        </button>
      </form>
    </div>
  );
}

function EditProfileDialog({
  user,
  onClose,
  onSave,
}: {
  user: UserAccount;
  onClose: () => void;
  onSave: (payload: { displayName: string }) => Promise<void>;
}) {
  const [name, setName] = useState(user.displayName);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await onSave({ displayName: name });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Update failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full sm:max-w-sm rounded-t-3xl sm:rounded-3xl bg-white p-6 space-y-4 shadow-2xl">
      <div className="flex items-center justify-between">
        <h3 className="font-display text-lg font-bold">Edit Contractor Name</h3>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="w-11 h-11 rounded-full hover:bg-black/5 flex items-center justify-center cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
      <form onSubmit={handleSubmit} className="space-y-4">
        <input
          type="text"
          required
          minLength={2}
          maxLength={40}
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="h-12 w-full rounded-xl bg-[#f3f5f8] px-4 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-[#d97706]"
        />
        {error && <p className="text-xs text-red-700">{error}</p>}
        <button
          type="submit"
          disabled={loading}
          className="w-full h-11 rounded-xl bg-[#0b111b] text-white text-sm font-semibold cursor-pointer"
        >
          {loading ? 'Saving...' : 'Update Name'}
        </button>
      </form>
    </div>
  );
}

function AssetsDialog({
  user,
  onClose,
  onBrowse,
}: {
  user: UserAccount;
  onClose: () => void;
  onBrowse: () => void;
}) {
  return (
    <div className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl bg-white p-6 max-h-[80vh] flex flex-col shadow-2xl">
      <div className="flex items-center justify-between pb-3 border-b border-black/[0.06]">
        <h3 className="font-display text-lg font-bold">
          My Heavy Machinery ({user.activeUnits.length})
        </h3>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="w-11 h-11 rounded-full hover:bg-black/5 flex items-center justify-center cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="overflow-y-auto py-4 divide-y divide-black/[0.06] flex-1">
        {user.activeUnits.length === 0 ? (
          <div className="text-center py-6 space-y-3">
            <Wallet className="w-8 h-8 text-black/25 mx-auto" />
            <p className="text-sm font-semibold">No machinery units deployed</p>
            <button
              type="button"
              onClick={onBrowse}
              className="px-5 h-11 rounded-xl bg-[#0b111b] text-white text-xs font-semibold cursor-pointer"
            >
              Browse Heavy Machinery
            </button>
          </div>
        ) : (
          user.activeUnits.map((unit) => (
            <div
              key={unit.id}
              className="py-3.5 flex items-center justify-between gap-3"
            >
              <div>
                <p className="font-display font-bold text-sm text-[#0b111b]">
                  {unit.code} · {unit.category}
                </p>
                <p className="font-mono-num text-xs text-black/55 mt-1 tabular-nums">
                  Day {unit.daysElapsed}/{unit.durationDays} · Cost ₱{unit.price.toLocaleString()}
                </p>
              </div>
              <div className="text-right">
                <p className="font-mono-num text-sm font-bold text-[#0f766e] tabular-nums">
                  +₱{unit.dailyYield.toLocaleString()}/day
                </p>
                <p className="font-mono-num text-xs text-black/50 mt-0.5 tabular-nums">
                  Total ₱{unit.totalEarned.toLocaleString()}
                </p>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

function GiftCodeDialog({
  onClose,
  onRedeem,
}: {
  onClose: () => void;
  onRedeem: (code: string) => Promise<number>;
}) {
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [credited, setCredited] = useState<number | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const amount = await onRedeem(code);
      setCredited(amount);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to redeem code.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full sm:max-w-sm rounded-t-3xl sm:rounded-3xl bg-white p-6 space-y-4 shadow-2xl">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span className="w-9 h-9 rounded-xl bg-[#d97706]/15 text-[#b45309] flex items-center justify-center">
            <Gift className="w-4 h-4" />
          </span>
          <h3 className="font-display text-lg font-bold">Redeem Voucher Code</h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="w-11 h-11 rounded-full hover:bg-black/5 flex items-center justify-center cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {credited !== null ? (
        <div className="rounded-2xl bg-emerald-50 border border-emerald-500/30 p-4 text-center space-y-2">
          <p className="text-xs font-semibold text-emerald-700">Voucher Redeemed</p>
          <p className="font-display text-2xl font-extrabold text-[#0b111b] tabular-nums">
            +₱{credited.toLocaleString()} Added
          </p>
          <button
            type="button"
            onClick={onClose}
            className="w-full h-11 rounded-xl bg-[#0b111b] text-white text-xs font-semibold mt-2 cursor-pointer"
          >
            Done
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            type="text"
            required
            placeholder="Enter official voucher code"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            className="h-12 w-full rounded-xl bg-[#f3f5f8] px-4 font-mono-num text-sm font-bold tracking-wider uppercase focus:outline-none focus:ring-2 focus:ring-[#d97706]"
          />
          <p className="text-xs text-black/55 leading-relaxed">
            Official voucher codes are limited to the first 10 contractors to redeem.
          </p>
          {error && <p className="text-xs text-red-700">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="w-full h-11 rounded-xl bg-[#d97706] hover:bg-[#f59e0b] text-[#0b111b] font-bold text-sm cursor-pointer"
          >
            {loading ? 'Redeeming...' : 'Redeem Voucher'}
          </button>
        </form>
      )}
    </div>
  );
}
