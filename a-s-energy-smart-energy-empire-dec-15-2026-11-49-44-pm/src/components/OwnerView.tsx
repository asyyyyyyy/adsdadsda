import { useCallback, useEffect, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Check,
  Copy,
  Gift,
  Headphones,
  Plus,
  RefreshCw,
  Send,
  Share2,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  decideDepositRequest,
  decideWithdrawalRequest,
  deleteOwnerVoucherCode,
  fetchOwnerDashboard,
  replySupportTicket,
  saveOwnerVoucherCode,
  updateOwnerPromoterCode,
} from '../lib/api.ts';
import type { OwnerDashboardData } from '../types.ts';

interface OwnerViewProps {
  onShowToast: (message: string) => void;
}

type OwnerTab = 'approvals' | 'promoters' | 'vouchers' | 'support';

export function OwnerView({ onShowToast }: OwnerViewProps) {
  const [dashboard, setDashboard] = useState<OwnerDashboardData | null>(null);
  const [loadingDash, setLoadingDash] = useState(true);
  const [activeTab, setActiveTab] = useState<OwnerTab>('approvals');
  const [queueFilter, setQueueFilter] = useState<'pending' | 'all'>('pending');
  const [ticketFilter, setTicketFilter] = useState<'open' | 'all'>('open');

  const [ownerCodeInput, setOwnerCodeInput] = useState('');
  const [savingCode, setSavingCode] = useState(false);

  const [newVoucherCode, setNewVoucherCode] = useState('');
  const [newVoucherAmount, setNewVoucherAmount] = useState('100');
  const [savingVoucher, setSavingVoucher] = useState(false);

  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    setLoadingDash(true);
    try {
      const data = await fetchOwnerDashboard();
      setDashboard(data);
      setOwnerCodeInput(data.ownerInviteCode);
    } catch (err) {
      onShowToast(err instanceof Error ? err.message : 'Failed to load site operations');
    } finally {
      setLoadingDash(false);
    }
  }, [onShowToast]);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const handleCopyText = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // ignore clipboard fallback
    }
    onShowToast(`${label} copied`);
  };

  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'https://dmconsunji.ph';

  const ownerInviteCode = dashboard?.ownerInviteCode ?? 'DMCOWN';
  const masterPromoterLink = `${origin}/register?code=${ownerInviteCode}`;

  const visibleDeposits = (dashboard?.deposits ?? []).filter((d) =>
    queueFilter === 'pending' ? d.status === 'pending' : true
  );
  const visibleWithdrawals = (dashboard?.withdrawals ?? []).filter((w) =>
    queueFilter === 'pending' ? w.status === 'pending' : true
  );
  const visibleTickets = (dashboard?.supportTickets ?? []).filter((t) =>
    ticketFilter === 'open' ? t.status === 'open' : true
  );

  const handleDepositDecision = async (id: string, decision: 'approved' | 'rejected') => {
    setBusyId(id);
    try {
      const res = await decideDepositRequest(id, decision);
      setDashboard(res.dashboard);
      onShowToast(
        decision === 'approved' ? 'Deposit approved & balance credited' : 'Deposit declined'
      );
    } catch (err) {
      onShowToast(err instanceof Error ? err.message : 'Action failed');
    } finally {
      setBusyId(null);
    }
  };

  const handleWithdrawalDecision = async (id: string, decision: 'approved' | 'rejected') => {
    setBusyId(id);
    try {
      const res = await decideWithdrawalRequest(id, decision);
      setDashboard(res.dashboard);
      onShowToast(
        decision === 'approved'
          ? 'Withdrawal approved & marked sent'
          : 'Withdrawal declined & refunded to contractor'
      );
    } catch (err) {
      onShowToast(err instanceof Error ? err.message : 'Action failed');
    } finally {
      setBusyId(null);
    }
  };

  const handleUpdateOwnerCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingCode(true);
    try {
      const res = await updateOwnerPromoterCode(ownerCodeInput);
      setDashboard(res.dashboard);
      setOwnerCodeInput(res.ownerInviteCode);
      onShowToast(`Promoter code updated to ${res.ownerInviteCode}`);
    } catch (err) {
      onShowToast(err instanceof Error ? err.message : 'Unable to update code');
    } finally {
      setSavingCode(false);
    }
  };

  const handleCreateVoucher = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(newVoucherAmount);
    if (!Number.isFinite(amt) || amt < 10) {
      onShowToast('Enter a valid Peso amount (min ₱10)');
      return;
    }
    setSavingVoucher(true);
    try {
      const res = await saveOwnerVoucherCode(newVoucherCode, amt);
      setDashboard(res.dashboard);
      setNewVoucherCode('');
      onShowToast('Voucher code saved (10-claim limit)');
    } catch (err) {
      onShowToast(err instanceof Error ? err.message : 'Unable to save voucher');
    } finally {
      setSavingVoucher(false);
    }
  };

  const handleDeleteVoucher = async (code: string) => {
    setBusyId(code);
    try {
      const res = await deleteOwnerVoucherCode(code);
      setDashboard(res.dashboard);
      onShowToast(`Voucher ${code} removed`);
    } catch (err) {
      onShowToast(err instanceof Error ? err.message : 'Unable to remove voucher');
    } finally {
      setBusyId(null);
    }
  };

  const handleReplyTicket = async (ticketId: string) => {
    const reply = (replyDrafts[ticketId] ?? '').trim();
    if (reply.length < 2) {
      onShowToast('Enter a reply message first');
      return;
    }
    setBusyId(ticketId);
    try {
      const res = await replySupportTicket(ticketId, reply, true);
      setDashboard(res.dashboard);
      setReplyDrafts((prev) => ({ ...prev, [ticketId]: '' }));
      onShowToast('Reply sent & ticket resolved');
    } catch (err) {
      onShowToast(err instanceof Error ? err.message : 'Unable to send reply');
    } finally {
      setBusyId(null);
    }
  };

  const handleShareMasterLink = async () => {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: 'DM Consunji, Inc. — Promoter Invite',
          text: `Join DM Consunji, Inc. heavy machinery co-leasing with promoter code ${ownerInviteCode} and receive ₱100 welcome bonus.`,
          url: masterPromoterLink,
        });
        return;
      } catch {
        // fallback to clipboard
      }
    }
    await handleCopyText(masterPromoterLink, 'Promoter link');
  };

  const tabs: { id: OwnerTab; label: string; badge?: number }[] = [
    {
      id: 'approvals',
      label: 'Approvals',
      badge:
        (dashboard?.stats.pendingDepositsCount ?? 0) +
        (dashboard?.stats.pendingWithdrawalsCount ?? 0),
    },
    {
      id: 'promoters',
      label: 'Promoters & Links',
      badge: dashboard?.stats.totalContractors,
    },
    {
      id: 'vouchers',
      label: 'Voucher Codes',
      badge: dashboard?.voucherCodes.length,
    },
    {
      id: 'support',
      label: 'Customer Service',
      badge: dashboard?.stats.openTicketsCount,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="font-mono-num text-xs text-[#b45309] font-semibold">
            Site Operations Desk
          </p>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-[#0b111b]">
            Approvals, Promoters &amp; Desk
          </h1>
        </div>
        <button
          type="button"
          onClick={() => void loadDashboard()}
          disabled={loadingDash}
          aria-label="Refresh operations"
          className="min-h-[42px] px-4 rounded-xl bg-white border border-black/[0.08] hover:border-black/25 text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loadingDash ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-2xl bg-[#0b111b] bg-blueprint-grid text-white p-4 border border-white/10">
          <p className="text-xs text-white/60">Pending Approvals</p>
          <p className="font-display text-2xl font-extrabold text-[#f59e0b] mt-1 tabular-nums">
            {(dashboard?.stats.pendingDepositsCount ?? 0) +
              (dashboard?.stats.pendingWithdrawalsCount ?? 0)}
          </p>
          <p className="font-mono-num text-[11px] text-white/55 mt-1 tabular-nums">
            {dashboard?.stats.pendingDepositsCount ?? 0} deposits ·{' '}
            {dashboard?.stats.pendingWithdrawalsCount ?? 0} withdrawals
          </p>
        </div>

        <div className="rounded-2xl bg-white border border-black/[0.07] p-4">
          <p className="text-xs text-black/55">Open Support Tickets</p>
          <p className="font-display text-2xl font-extrabold text-[#0b111b] mt-1 tabular-nums">
            {dashboard?.stats.openTicketsCount ?? 0}
          </p>
          <p className="font-mono-num text-[11px] text-black/50 mt-1">Customer Service Queue</p>
        </div>

        <div className="rounded-2xl bg-white border border-black/[0.07] p-4">
          <p className="text-xs text-black/55">Contractors &amp; Promoters</p>
          <p className="font-display text-2xl font-extrabold text-[#0b111b] mt-1 tabular-nums">
            {dashboard?.stats.totalContractors ?? 0}
          </p>
          <p className="font-mono-num text-[11px] text-[#0f766e] mt-1 tabular-nums">
            Fleet ₱{(dashboard?.stats.totalFleetCapital ?? 0).toLocaleString()}
          </p>
        </div>

        <div className="rounded-2xl bg-white border border-black/[0.07] p-4">
          <p className="text-xs text-black/55">Approved Volume</p>
          <p className="font-display text-2xl font-extrabold text-[#0f766e] mt-1 tabular-nums">
            ₱{(dashboard?.stats.approvedDepositVolume ?? 0).toLocaleString()}
          </p>
          <p className="font-mono-num text-[11px] text-black/50 mt-1 tabular-nums">
            Out: ₱{(dashboard?.stats.approvedWithdrawalVolume ?? 0).toLocaleString()}
          </p>
        </div>
      </section>

      {/* Tab Navigation */}
      <div
        className="flex items-center gap-2 overflow-x-auto pb-1"
        role="tablist"
        aria-label="Operations sections"
      >
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={`min-h-[42px] px-4 rounded-xl text-xs font-bold inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                active
                  ? 'bg-[#0b111b] text-white shadow-sm'
                  : 'bg-white border border-black/[0.07] text-black/70 hover:text-[#0b111b]'
              }`}
            >
              <span>{tab.label}</span>
              {typeof tab.badge === 'number' && (
                <span
                  className={`font-mono-num text-[11px] px-1.5 py-0.5 rounded-md tabular-nums ${
                    active ? 'bg-[#d97706] text-[#0b111b]' : 'bg-[#f3f5f8] text-black/65'
                  }`}
                >
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Tab 1: Approvals */}
      {activeTab === 'approvals' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-lg font-bold">Deposit &amp; Withdrawal Approvals</h2>
            <div className="flex items-center gap-1 p-1 rounded-xl bg-white border border-black/[0.07]">
              {(['pending', 'all'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setQueueFilter(f)}
                  className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold cursor-pointer ${
                    queueFilter === f ? 'bg-[#0b111b] text-white' : 'text-black/60'
                  }`}
                >
                  {f === 'pending' ? 'Pending Only' : 'All Requests'}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
            {/* Deposits Queue */}
            <section className="rounded-2xl bg-white border border-black/[0.07] overflow-hidden">
              <div className="px-5 py-4 border-b border-black/[0.06] flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <span className="w-8 h-8 rounded-lg bg-[#d97706]/15 text-[#b45309] flex items-center justify-center">
                    <ArrowDownLeft className="w-4 h-4" />
                  </span>
                  <div>
                    <h3 className="font-display text-sm font-bold">Deposit Requests</h3>
                    <p className="text-[11px] text-black/55">Min ₱350 · GCash &amp; Maya</p>
                  </div>
                </div>
                <span className="font-mono-num text-xs font-bold text-[#b45309] tabular-nums">
                  {visibleDeposits.length}
                </span>
              </div>

              {visibleDeposits.length === 0 ? (
                <p className="p-8 text-center text-xs text-black/55">
                  No {queueFilter === 'pending' ? 'pending ' : ''}deposit requests.
                </p>
              ) : (
                <div className="divide-y divide-black/[0.06]">
                  {visibleDeposits.map((dep) => (
                    <div key={dep.id} className="p-4 space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="font-display font-bold text-sm text-[#0b111b] truncate">
                            {dep.userName}{' '}
                            <span className="font-mono-num text-xs font-normal text-black/55">
                              (+63 {dep.userMobile})
                            </span>
                          </p>
                          <p className="font-mono-num text-xs text-black/60 mt-0.5">
                            {dep.channel} · Ref: <strong>{dep.referenceNumber}</strong>
                          </p>
                          <p className="font-mono-num text-[11px] text-black/45 mt-0.5">
                            {new Date(dep.createdAt).toLocaleString('en-PH')}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="font-mono-num text-base font-extrabold text-[#0f766e] tabular-nums">
                            +₱{dep.amount.toLocaleString()}
                          </p>
                          <span
                            className={`text-[11px] font-mono-num font-bold uppercase ${
                              dep.status === 'approved'
                                ? 'text-[#0f766e]'
                                : dep.status === 'rejected'
                                ? 'text-red-600'
                                : 'text-[#b45309]'
                            }`}
                          >
                            {dep.status}
                          </span>
                        </div>
                      </div>

                      {dep.status === 'pending' && (
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            disabled={busyId === dep.id}
                            onClick={() => void handleDepositDecision(dep.id, 'approved')}
                            className="h-10 rounded-xl bg-[#0f766e] hover:bg-[#0d625b] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Approve &amp; Credit</span>
                          </button>
                          <button
                            type="button"
                            disabled={busyId === dep.id}
                            onClick={() => void handleDepositDecision(dep.id, 'rejected')}
                            className="h-10 rounded-xl bg-[#f3f5f8] hover:bg-red-50 text-red-700 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                          >
                            <X className="w-3.5 h-3.5" />
                            <span>Decline</span>
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Withdrawals Queue */}
            <section className="rounded-2xl bg-white border border-black/[0.07] overflow-hidden">
              <div className="px-5 py-4 border-b border-black/[0.06] flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <span className="w-8 h-8 rounded-lg bg-[#0b111b] text-white flex items-center justify-center">
                    <ArrowUpRight className="w-4 h-4" />
                  </span>
                  <div>
                    <h3 className="font-display text-sm font-bold">Withdrawal Requests</h3>
                    <p className="text-[11px] text-black/55">Min ₱150 · 1+ Plan Verified</p>
                  </div>
                </div>
                <span className="font-mono-num text-xs font-bold text-[#0b111b] tabular-nums">
                  {visibleWithdrawals.length}
                </span>
              </div>

              {visibleWithdrawals.length === 0 ? (
                <p className="p-8 text-center text-xs text-black/55">
                  No {queueFilter === 'pending' ? 'pending ' : ''}withdrawal requests.
                </p>
              ) : (
                <div className="divide-y divide-black/[0.06]">
                  {visibleWithdrawals.map((wd) => (
                    <div key={wd.id} className="p-4 space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="font-display font-bold text-sm text-[#0b111b] truncate">
                            {wd.userName}{' '}
                            <span className="font-mono-num text-xs font-normal text-black/55">
                              ({wd.activePlansCount} active plan{wd.activePlansCount === 1 ? '' : 's'})
                            </span>
                          </p>
                          <p className="font-mono-num text-xs text-black/65 mt-0.5">
                            {wd.channel}: <strong>{wd.accountNumber}</strong> · {wd.accountName}
                          </p>
                          <p className="font-mono-num text-[11px] text-black/45 mt-0.5">
                            {new Date(wd.createdAt).toLocaleString('en-PH')}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="font-mono-num text-base font-extrabold text-[#0b111b] tabular-nums">
                            ₱{wd.amount.toLocaleString()}
                          </p>
                          <span
                            className={`text-[11px] font-mono-num font-bold uppercase ${
                              wd.status === 'approved'
                                ? 'text-[#0f766e]'
                                : wd.status === 'rejected'
                                ? 'text-red-600'
                                : 'text-[#b45309]'
                            }`}
                          >
                            {wd.status}
                          </span>
                        </div>
                      </div>

                      {wd.status === 'pending' && (
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            disabled={busyId === wd.id}
                            onClick={() => void handleWithdrawalDecision(wd.id, 'approved')}
                            className="h-10 rounded-xl bg-[#0b111b] hover:bg-[#172133] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                          >
                            <Check className="w-3.5 h-3.5 text-[#f59e0b]" />
                            <span>Approve Payout</span>
                          </button>
                          <button
                            type="button"
                            disabled={busyId === wd.id}
                            onClick={() => void handleWithdrawalDecision(wd.id, 'rejected')}
                            className="h-10 rounded-xl bg-[#f3f5f8] hover:bg-red-50 text-red-700 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                          >
                            <X className="w-3.5 h-3.5" />
                            <span>Reject &amp; Refund</span>
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      )}

      {/* Tab 2: Promoters & Links */}
      {activeTab === 'promoters' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <section className="lg:col-span-5 rounded-3xl bg-[#0b111b] bg-blueprint-grid text-white p-6 border border-white/10 shadow-xl space-y-5">
            <div>
              <p className="font-mono-num text-xs text-[#f59e0b]">Master Promoter Link</p>
              <h2 className="font-display text-xl font-extrabold mt-1">
                Spread Promoter Referral Link
              </h2>
              <p className="text-xs text-white/65 mt-1 leading-relaxed">
                Share this link directly with promoters and new contractors. Signups receive the
                ₱100 welcome bonus under your primary invite code.
              </p>
            </div>

            <div className="rounded-2xl bg-white/[0.06] border border-white/12 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-white/60">Primary Code</span>
                <span className="font-mono-num text-base font-extrabold text-[#f59e0b] tracking-wider">
                  {ownerInviteCode}
                </span>
              </div>
              <div className="pt-2 border-t border-white/10 flex items-center justify-between gap-2">
                <span className="font-mono-num text-xs text-white/80 truncate">
                  {masterPromoterLink}
                </span>
                <button
                  type="button"
                  onClick={() => void handleCopyText(masterPromoterLink, 'Promoter link')}
                  className="min-h-[36px] px-3 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy</span>
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={() => void handleShareMasterLink()}
              className="w-full h-12 rounded-xl bg-[#d97706] hover:bg-[#f59e0b] text-[#0b111b] font-display font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Share2 className="w-4 h-4" />
              <span>Share Link to Promoters</span>
            </button>

            <form onSubmit={handleUpdateOwnerCode} className="pt-4 border-t border-white/10 space-y-2.5">
              <label htmlFor="owner-code-input" className="block text-xs font-semibold text-white/80">
                Customize Primary Promoter Code
              </label>
              <div className="flex gap-2">
                <input
                  id="owner-code-input"
                  type="text"
                  minLength={4}
                  maxLength={12}
                  value={ownerCodeInput}
                  onChange={(e) => setOwnerCodeInput(e.target.value.toUpperCase())}
                  className="h-11 flex-1 rounded-xl bg-white/[0.06] border border-white/12 px-3.5 font-mono-num text-sm font-bold uppercase focus:outline-none focus:border-[#d97706]"
                />
                <button
                  type="submit"
                  disabled={savingCode}
                  className="h-11 px-4 rounded-xl bg-white text-[#0b111b] text-xs font-bold cursor-pointer disabled:opacity-60"
                >
                  {savingCode ? 'Saving...' : 'Update'}
                </button>
              </div>
            </form>
          </section>

          <section className="lg:col-span-7 rounded-2xl bg-white border border-black/[0.07] overflow-hidden">
            <div className="px-5 py-4 border-b border-black/[0.06] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Users className="w-4 h-4 text-[#b45309]" />
                <h3 className="font-display text-sm font-bold">
                  Promoters &amp; Contractors ({dashboard?.promoters.length ?? 0})
                </h3>
              </div>
              <span className="text-xs text-black/50">Click copy to spread a promoter&apos;s link</span>
            </div>

            <div className="divide-y divide-black/[0.06]">
              {(dashboard?.promoters ?? []).map((p) => {
                const link = `${origin}/register?code=${p.inviteCode}`;
                return (
                  <div
                    key={p.id}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-display font-bold text-sm text-[#0b111b]">
                          {p.displayName}
                        </p>
                        <span className="font-mono-num text-xs text-[#b45309] font-semibold">
                          · Code {p.inviteCode}
                        </span>
                        {p.invitedByCode && (
                          <span className="font-mono-num text-[11px] text-black/50">
                            via {p.invitedByCode}
                          </span>
                        )}
                      </div>
                      <p className="font-mono-num text-xs text-black/55 mt-0.5 tabular-nums">
                        {p.mobile} · {p.recruitsCount} recruits · {p.activeUnitsCount} active plans
                      </p>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                      <div className="text-left sm:text-right">
                        <p className="font-mono-num text-xs font-bold text-[#0f766e] tabular-nums">
                          Crew ₱{p.teamVolume.toLocaleString()}
                        </p>
                        <p className="font-mono-num text-[11px] text-black/50 tabular-nums">
                          Bal ₱{p.availableBalance.toLocaleString()}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleCopyText(link, `${p.displayName} link`)}
                        className="h-9 px-3 rounded-xl bg-[#f3f5f8] hover:bg-[#0b111b] hover:text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy Link</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* Tab 3: Voucher Codes */}
      {activeTab === 'vouchers' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <section className="lg:col-span-5 rounded-2xl bg-white border border-black/[0.07] p-5 space-y-4">
            <div className="flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-xl bg-[#d97706]/15 text-[#b45309] flex items-center justify-center">
                <Gift className="w-4 h-4" />
              </span>
              <div>
                <h2 className="font-display text-base font-bold">Create Voucher Code</h2>
                <p className="text-xs text-black/55">Limited to the first 10 redemptions</p>
              </div>
            </div>

            <form onSubmit={handleCreateVoucher} className="space-y-3.5">
              <div>
                <label htmlFor="v-code" className="block text-xs font-semibold text-black/70 mb-1.5">
                  Voucher Code
                </label>
                <input
                  id="v-code"
                  type="text"
                  required
                  minLength={3}
                  maxLength={20}
                  placeholder="e.g. BONUS100"
                  value={newVoucherCode}
                  onChange={(e) => setNewVoucherCode(e.target.value.toUpperCase())}
                  className="h-11 w-full rounded-xl bg-[#f3f5f8] px-4 font-mono-num text-sm font-bold uppercase focus:outline-none focus:ring-2 focus:ring-[#d97706]"
                />
              </div>

              <div>
                <label htmlFor="v-amt" className="block text-xs font-semibold text-black/70 mb-1.5">
                  Peso Reward (₱)
                </label>
                <input
                  id="v-amt"
                  type="number"
                  required
                  min={10}
                  max={50000}
                  value={newVoucherAmount}
                  onChange={(e) => setNewVoucherAmount(e.target.value)}
                  className="h-11 w-full rounded-xl bg-[#f3f5f8] px-4 font-mono-num text-sm font-bold focus:outline-none focus:ring-2 focus:ring-[#d97706]"
                />
              </div>

              <button
                type="submit"
                disabled={savingVoucher}
                className="w-full h-11 rounded-xl bg-[#0b111b] hover:bg-[#172133] text-white text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <Plus className="w-4 h-4 text-[#f59e0b]" />
                <span>{savingVoucher ? 'Saving Code...' : 'Publish Voucher Code'}</span>
              </button>
            </form>
          </section>

          <section className="lg:col-span-7 rounded-2xl bg-white border border-black/[0.07] overflow-hidden">
            <div className="px-5 py-4 border-b border-black/[0.06] flex items-center justify-between">
              <h3 className="font-display text-sm font-bold">
                Active Voucher Codes ({dashboard?.voucherCodes.length ?? 0})
              </h3>
              <span className="text-xs text-black/50">Hidden from contractor UI</span>
            </div>

            <div className="divide-y divide-black/[0.06]">
              {(dashboard?.voucherCodes ?? []).map((v) => {
                const pct = Math.min(100, Math.round((v.claimsCount / v.maxClaims) * 100));
                return (
                  <div key={v.code} className="p-4 flex items-center justify-between gap-4">
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex items-center gap-2.5">
                        <span className="font-mono-num text-sm font-extrabold text-[#0b111b]">
                          {v.code}
                        </span>
                        <span className="font-mono-num text-xs font-bold text-[#0f766e]">
                          +₱{v.amount.toLocaleString()}
                        </span>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="h-1.5 flex-1 max-w-[160px] rounded-full bg-[#f3f5f8] overflow-hidden">
                          <div
                            className="h-full bg-[#d97706] rounded-full"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="font-mono-num text-[11px] text-black/55 tabular-nums">
                          {v.claimsCount}/{v.maxClaims} claimed
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => void handleCopyText(v.code, `Code ${v.code}`)}
                        className="h-9 px-3 rounded-xl bg-[#f3f5f8] hover:bg-[#0b111b] hover:text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy</span>
                      </button>
                      <button
                        type="button"
                        disabled={busyId === v.code}
                        onClick={() => void handleDeleteVoucher(v.code)}
                        aria-label={`Delete ${v.code}`}
                        className="w-9 h-9 rounded-xl bg-[#f3f5f8] hover:bg-red-50 text-red-700 flex items-center justify-center cursor-pointer disabled:opacity-60"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* Tab 4: Customer Service */}
      {activeTab === 'support' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Headphones className="w-5 h-5 text-[#b45309]" />
              <h2 className="font-display text-lg font-bold">Customer Service Desk</h2>
            </div>
            <div className="flex items-center gap-1 p-1 rounded-xl bg-white border border-black/[0.07]">
              {(['open', 'all'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setTicketFilter(f)}
                  className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold cursor-pointer ${
                    ticketFilter === f ? 'bg-[#0b111b] text-white' : 'text-black/60'
                  }`}
                >
                  {f === 'open' ? 'Open Tickets' : 'All Tickets'}
                </button>
              ))}
            </div>
          </div>

          {visibleTickets.length === 0 ? (
            <div className="rounded-2xl bg-white border border-black/[0.07] p-10 text-center">
              <ShieldCheck className="w-8 h-8 text-[#0f766e] mx-auto mb-2" />
              <p className="text-sm font-bold text-[#0b111b]">All caught up</p>
              <p className="text-xs text-black/55 mt-1">
                No {ticketFilter === 'open' ? 'open ' : ''}customer service tickets in queue.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {visibleTickets.map((t) => (
                <div
                  key={t.id}
                  className="rounded-2xl bg-white border border-black/[0.07] p-5 space-y-3.5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-display font-bold text-sm text-[#0b111b]">{t.subject}</p>
                      <p className="font-mono-num text-xs text-black/55 mt-0.5">
                        {t.userName} · +63 {t.userMobile}
                      </p>
                    </div>
                    <span
                      className={`font-mono-num text-[11px] font-bold uppercase shrink-0 ${
                        t.status === 'resolved' ? 'text-[#0f766e]' : 'text-[#b45309]'
                      }`}
                    >
                      {t.status}
                    </span>
                  </div>

                  <p className="text-xs text-black/75 leading-relaxed bg-[#f3f5f8] rounded-xl p-3.5">
                    {t.message}
                  </p>

                  {t.ownerReply && (
                    <div className="rounded-xl bg-emerald-50 border border-emerald-500/25 p-3">
                      <p className="font-mono-num text-[10px] font-bold text-[#0f766e]">Sent Reply</p>
                      <p className="text-xs text-[#0b111b] mt-0.5">{t.ownerReply}</p>
                    </div>
                  )}

                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Write reply to contractor..."
                      value={replyDrafts[t.id] ?? ''}
                      onChange={(e) =>
                        setReplyDrafts((prev) => ({ ...prev, [t.id]: e.target.value }))
                      }
                      className="h-10 flex-1 rounded-xl bg-[#f3f5f8] px-3.5 text-xs focus:outline-none focus:ring-2 focus:ring-[#d97706]"
                    />
                    <button
                      type="button"
                      disabled={busyId === t.id}
                      onClick={() => void handleReplyTicket(t.id)}
                      className="h-10 px-4 rounded-xl bg-[#0b111b] hover:bg-[#172133] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                    >
                      <Send className="w-3.5 h-3.5 text-[#f59e0b]" />
                      <span>{t.status === 'resolved' ? 'Update' : 'Reply & Resolve'}</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
