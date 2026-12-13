import React, { useState } from 'react';
import {
  Check,
  Copy,
  Gift,
  LogOut,
  Moon,
  ShieldCheck,
  Sun,
  Users,
  Wallet,
} from 'lucide-react';
import { VALID_GIFT_CODES } from '../../data/portfolioData';
import { formatCurrency } from '../../utils/formatters';
import { OwnerWithdrawalItem } from '../ActionModals';

export interface PromoterAccountSummary {
  id: string;
  phone: string;
  inviteCode: string;
  referredByCode: string;
  balance: number;
  activePlans: number;
  teamCount: number;
  totalWithdrawn: number;
}

interface OwnerPortalViewProps {
  isOwnerAuthenticated: boolean;
  ownerPhone: string;
  ownerInviteCode: string;
  theme: 'light' | 'dark';
  withdrawalQueue: OwnerWithdrawalItem[];
  promoterAccounts: PromoterAccountSummary[];
  onToggleTheme: () => void;
  onLoginOwner: (phone: string, password: string) => { ok: boolean; message: string };
  onReviewWithdrawal: (
    userId: string,
    txId: string,
    decision: 'approve' | 'reject'
  ) => { ok: boolean; message: string };
  onLogout: () => void;
  onGoToPromoterSite: () => void;
  onNotify: (msg: string, isError?: boolean) => void;
}

type OwnerTab = 'payouts' | 'promoters' | 'codes';

export const OwnerPortalView: React.FC<OwnerPortalViewProps> = ({
  isOwnerAuthenticated,
  ownerPhone,
  ownerInviteCode,
  theme,
  withdrawalQueue,
  promoterAccounts,
  onToggleTheme,
  onLoginOwner,
  onReviewWithdrawal,
  onLogout,
  onGoToPromoterSite,
  onNotify,
}) => {
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [activeTab, setActiveTab] = useState<OwnerTab>('payouts');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const shortInvitePath = `/#r=${ownerInviteCode}`;
  const fullInviteLink = origin ? `${origin}${shortInvitePath}` : shortInvitePath;

  const copyText = async (val: string, key: string, msg: string) => {
    try {
      await navigator.clipboard.writeText(val);
      setCopiedKey(key);
      onNotify(msg);
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      onNotify(`Copy: ${val}`);
    }
  };

  if (!isOwnerAuthenticated) {
    return (
      <div className="min-h-screen flex flex-col bg-[#F4F7F6] text-[#0F1E1B] dark:bg-[#091210] dark:text-[#F2F7F5]">
        <header className="border-b border-emerald-950/10 bg-white/95 backdrop-blur-md dark:border-emerald-900/40 dark:bg-[#0E1A17]/95">
          <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4 sm:px-6">
            <div className="flex items-center gap-2.5">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#0B6B5C] text-white">
                <ShieldCheck className="h-4 w-4 text-amber-300" />
              </div>
              <span className="font-display text-base font-bold tracking-tight text-[#0F1E1B] dark:text-white">
                Narra · Owner Site
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onGoToPromoterSite}
                className="rounded-lg border border-emerald-950/15 bg-white px-3 py-1.5 text-xs font-semibold text-[#0B6B5C] hover:bg-emerald-50/60 transition-colors dark:border-emerald-900/60 dark:bg-[#13221E] dark:text-emerald-300"
              >
                Promoters Site
              </button>
              <button
                type="button"
                onClick={onToggleTheme}
                aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-emerald-950/15 bg-white text-slate-600 hover:bg-emerald-50/50 transition-colors dark:border-emerald-900/60 dark:bg-[#13221E] dark:text-emerald-200"
              >
                {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 flex items-center justify-center px-4 py-8">
          <div className="w-full max-w-md space-y-5">
            <section className="overflow-hidden rounded-2xl bg-gradient-to-br from-[#063A32] via-[#084D42] to-[#0B6B5C] p-6 text-white shadow-sm">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-300">
                Owner Administration
              </p>
              <h1 className="mt-1 font-display text-2xl font-bold">
                Sign in to Owner Portal
              </h1>
              <p className="mt-1 text-xs text-emerald-100/85">
                Review promoter withdrawals, track accounts, and manage invite links.
              </p>
            </section>

            <section className="rounded-2xl border border-emerald-950/10 bg-white p-6 shadow-2xs dark:border-emerald-900/40 dark:bg-[#0E1A17]">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setErrorMsg('');
                  const res = onLoginOwner(phone, password);
                  if (!res.ok) {
                    setErrorMsg(res.message);
                    return;
                  }
                  onNotify(res.message);
                }}
                className="space-y-4"
              >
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
                    htmlFor="owner-phone"
                    className="block text-xs font-medium text-slate-600 mb-1.5 dark:text-slate-400"
                  >
                    Owner Mobile Number
                  </label>
                  <input
                    id="owner-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="09XXXXXXXXX"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 font-mono text-sm text-[#0F1E1B] focus:border-[#0B6B5C] focus:outline-none dark:border-emerald-900/60 dark:bg-[#091210] dark:text-white"
                    required
                  />
                </div>

                <div>
                  <label
                    htmlFor="owner-pass"
                    className="block text-xs font-medium text-slate-600 mb-1.5 dark:text-slate-400"
                  >
                    Owner Password
                  </label>
                  <input
                    id="owner-pass"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter owner password"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#0F1E1B] focus:border-[#0B6B5C] focus:outline-none dark:border-emerald-900/60 dark:bg-[#091210] dark:text-white"
                    required
                  />
                </div>

                <button
                  type="submit"
                  className="w-full rounded-xl bg-[#0B6B5C] py-3 text-sm font-semibold text-white hover:bg-[#084D42] transition-colors min-h-[44px]"
                >
                  Open Owner Dashboard
                </button>
              </form>
            </section>
          </div>
        </main>
      </div>
    );
  }

  const processingItems = withdrawalQueue.filter((w) => w.status === 'Processing');
  const processingNetTotal = processingItems.reduce((sum, w) => sum + w.netAmount, 0);
  const completedTotal = withdrawalQueue
    .filter((w) => w.status === 'Completed')
    .reduce((sum, w) => sum + w.netAmount, 0);
  const totalPromoterBalances = promoterAccounts.reduce((sum, p) => sum + p.balance, 0);

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F7F6] text-[#0F1E1B] dark:bg-[#091210] dark:text-[#F2F7F5]">
      <header className="sticky top-0 z-30 border-b border-emerald-950/10 bg-white/95 backdrop-blur-md dark:border-emerald-900/40 dark:bg-[#0E1A17]/95">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#0B6B5C] text-white">
              <ShieldCheck className="h-4 w-4 text-amber-300" />
            </div>
            <span className="font-display text-base font-bold tracking-tight text-[#0F1E1B] truncate dark:text-white">
              Narra · Owner Portal
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-emerald-950/15 bg-white text-slate-600 hover:bg-emerald-50/50 transition-colors dark:border-emerald-900/60 dark:bg-[#13221E] dark:text-emerald-200"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 transition-colors dark:border-red-900/50 dark:bg-[#13221E] dark:text-red-400"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Log Out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 space-y-5">
        <section className="overflow-hidden rounded-2xl bg-gradient-to-br from-[#063A32] via-[#084D42] to-[#0B6B5C] p-6 text-white shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-300">
                Owner Console · {ownerPhone}
              </p>
              <h1 className="mt-1 font-display text-2xl font-bold">
                Payouts &amp; Promoter Network
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-3.5 py-2.5 text-xs">
              <div>
                <span className="text-emerald-100/80 block text-[10px] uppercase tracking-wider">
                  Owner Invite Link
                </span>
                <span className="font-mono font-bold text-amber-200">{shortInvitePath}</span>
              </div>
              <button
                type="button"
                onClick={() => copyText(fullInviteLink, 'owner-link', 'Owner invite link copied.')}
                className="inline-flex items-center gap-1 rounded-lg bg-white/20 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-white/30"
              >
                {copiedKey === 'owner-link' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                <span>Copy Link</span>
              </button>
            </div>
          </div>
        </section>

        <section className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="rounded-2xl border border-emerald-950/10 bg-white p-4 dark:border-emerald-900/40 dark:bg-[#0E1A17]">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Pending Requests
            </p>
            <p className="mt-1 font-mono text-2xl font-bold text-[#B45309] tabular-nums dark:text-amber-400">
              {processingItems.length}
            </p>
            <p className="mt-0.5 font-mono text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
              Net {formatCurrency(processingNetTotal, 'PHP', { decimals: 0 })}
            </p>
          </div>

          <div className="rounded-2xl border border-emerald-950/10 bg-white p-4 dark:border-emerald-900/40 dark:bg-[#0E1A17]">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Completed Payouts
            </p>
            <p className="mt-1 font-mono text-2xl font-bold text-[#0B6B5C] tabular-nums dark:text-emerald-400">
              {formatCurrency(completedTotal, 'PHP', { decimals: 0 })}
            </p>
          </div>

          <div className="rounded-2xl border border-emerald-950/10 bg-white p-4 dark:border-emerald-900/40 dark:bg-[#0E1A17]">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Promoters
            </p>
            <p className="mt-1 font-mono text-2xl font-bold text-[#0F1E1B] tabular-nums dark:text-white">
              {promoterAccounts.length}
            </p>
          </div>

          <div className="rounded-2xl border border-emerald-950/10 bg-white p-4 dark:border-emerald-900/40 dark:bg-[#0E1A17]">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Promoter Balances
            </p>
            <p className="mt-1 font-mono text-2xl font-bold text-[#0F1E1B] tabular-nums dark:text-white">
              {formatCurrency(totalPromoterBalances, 'PHP', { decimals: 0 })}
            </p>
          </div>
        </section>

        <section className="flex gap-2 border-b border-emerald-950/10 pb-3 dark:border-emerald-900/40">
          {(
            [
              { id: 'payouts', label: `Payout Queue (${processingItems.length})`, icon: Wallet },
              { id: 'promoters', label: `Promoters (${promoterAccounts.length})`, icon: Users },
              { id: 'codes', label: 'Channel Gift Codes', icon: Gift },
            ] as const
          ).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
                activeTab === id
                  ? 'bg-[#0B6B5C] text-white'
                  : 'border border-emerald-950/10 bg-white text-slate-600 hover:bg-emerald-50/60 dark:border-emerald-900/50 dark:bg-[#0E1A17] dark:text-slate-300'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </section>

        {activeTab === 'payouts' && (
          <section className="space-y-3">
            {withdrawalQueue.length === 0 ? (
              <div className="rounded-2xl border border-emerald-950/10 bg-white p-10 text-center text-xs text-slate-500 dark:border-emerald-900/40 dark:bg-[#0E1A17] dark:text-slate-400">
                No promoter withdrawal requests yet.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {withdrawalQueue.map((item) => (
                  <div
                    key={`${item.userId}-${item.txId}`}
                    className="rounded-2xl border border-emerald-950/10 bg-white p-4 space-y-3 text-xs dark:border-emerald-900/40 dark:bg-[#0E1A17]"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-mono text-sm font-bold text-[#0F1E1B] dark:text-white">
                          {item.userPhone}
                        </p>
                        <p className="text-slate-500 dark:text-slate-400">
                          {item.timestamp} · {item.txId}
                        </p>
                      </div>
                      <span
                        className={`font-semibold ${
                          item.status === 'Processing'
                            ? 'text-[#B45309] dark:text-amber-400'
                            : item.status === 'Rejected'
                            ? 'text-red-600 dark:text-red-400'
                            : 'text-[#0B6B5C] dark:text-emerald-400'
                        }`}
                      >
                        {item.status}
                      </span>
                    </div>

                    {item.payoutTo && (
                      <div className="rounded-xl bg-[#F4F7F6] p-3 text-slate-700 dark:bg-[#091210] dark:text-slate-300">
                        <p className="font-semibold">
                          {item.payoutTo.provider} · {item.payoutTo.accountName}
                        </p>
                        <p className="font-mono mt-0.5">{item.payoutTo.accountNumber}</p>
                      </div>
                    )}

                    <div className="flex justify-between font-mono text-[11px] text-slate-600 tabular-nums dark:text-slate-300">
                      <span>Gross: {formatCurrency(item.amount, 'PHP', { decimals: 0 })}</span>
                      <span>5% Fee: {formatCurrency(item.feeAmount, 'PHP', { decimals: 0 })}</span>
                      <span className="font-bold text-[#0B6B5C] dark:text-emerald-400">
                        Send: {formatCurrency(item.netAmount, 'PHP', { decimals: 0 })}
                      </span>
                    </div>

                    {item.status === 'Processing' && (
                      <div className="grid grid-cols-2 gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            const res = onReviewWithdrawal(item.userId, item.txId, 'approve');
                            onNotify(res.message, !res.ok);
                          }}
                          className="rounded-xl bg-[#0B6B5C] py-2.5 text-xs font-semibold text-white hover:bg-[#084D42]"
                        >
                          Approve &amp; Complete
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const res = onReviewWithdrawal(item.userId, item.txId, 'reject');
                            onNotify(res.message, !res.ok);
                          }}
                          className="rounded-xl border border-red-200 bg-white py-2.5 text-xs font-semibold text-red-600 hover:bg-red-50 dark:border-red-900/60 dark:bg-[#091210] dark:text-red-400"
                        >
                          Reject &amp; Refund
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {activeTab === 'promoters' && (
          <section className="rounded-2xl border border-emerald-950/10 bg-white overflow-hidden dark:border-emerald-900/40 dark:bg-[#0E1A17]">
            {promoterAccounts.length === 0 ? (
              <p className="p-10 text-center text-xs text-slate-500 dark:text-slate-400">
                No promoters registered yet. Share <span className="font-mono font-semibold">{shortInvitePath}</span> to invite your first promoter.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#0B6B5C] text-[11px] font-bold uppercase tracking-wider text-white">
                      <th className="py-3 pl-5 pr-3">Promoter</th>
                      <th className="py-3 px-3">Invite Code</th>
                      <th className="py-3 px-3">Upline</th>
                      <th className="py-3 px-3 text-center">Plans</th>
                      <th className="py-3 px-3 text-center">Team</th>
                      <th className="py-3 pl-3 pr-5 text-right">Balance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-emerald-900/40">
                    {promoterAccounts.map((p) => (
                      <tr key={p.id}>
                        <td className="py-3.5 pl-5 pr-3 font-mono font-semibold text-[#0F1E1B] dark:text-white">
                          {p.phone}
                        </td>
                        <td className="py-3.5 px-3 font-mono text-[#0B6B5C] dark:text-emerald-400">
                          {p.inviteCode}
                        </td>
                        <td className="py-3.5 px-3 font-mono text-slate-500 dark:text-slate-400">
                          {p.referredByCode}
                        </td>
                        <td className="py-3.5 px-3 text-center font-mono tabular-nums">
                          {p.activePlans}
                        </td>
                        <td className="py-3.5 px-3 text-center font-mono tabular-nums">
                          {p.teamCount}
                        </td>
                        <td className="py-3.5 pl-3 pr-5 text-right font-mono font-bold text-[#0B6B5C] tabular-nums dark:text-emerald-400">
                          {formatCurrency(p.balance, 'PHP', { decimals: 0 })}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {activeTab === 'codes' && (
          <section className="rounded-2xl border border-emerald-950/10 bg-white divide-y divide-slate-100 dark:border-emerald-900/40 dark:bg-[#0E1A17] dark:divide-emerald-900/40">
            <div className="px-5 py-4">
              <h2 className="font-display text-sm font-bold text-[#0F1E1B] dark:text-white">
                Active Channel Gift Codes
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Hidden from the Promoters site until you announce them in your channel.
              </p>
            </div>
            {Object.entries(VALID_GIFT_CODES).map(([code, reward]) => (
              <div key={code} className="flex items-center justify-between px-5 py-3.5 text-xs">
                <div>
                  <p className="font-mono text-sm font-bold text-[#0F1E1B] dark:text-white">{code}</p>
                  <p className="text-slate-500 dark:text-slate-400">
                    Reward: {formatCurrency(reward, 'PHP', { decimals: 0 })}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => copyText(code, `gift-${code}`, `Copied gift code ${code}.`)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-950/15 px-3 py-1.5 text-xs font-semibold text-[#0B6B5C] hover:bg-emerald-50/50 dark:border-emerald-900/60 dark:text-emerald-300"
                >
                  {copiedKey === `gift-${code}` ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>Copy</span>
                </button>
              </div>
            ))}
          </section>
        )}
      </main>
    </div>
  );
};
