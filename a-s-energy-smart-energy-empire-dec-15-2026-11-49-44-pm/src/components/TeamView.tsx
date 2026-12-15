import { useEffect, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Copy,
  Info,
  Search,
  Share2,
  Users,
  X,
} from 'lucide-react';
import { ASSET_PATHS } from '../lib/assets.ts';
import { SITE_CAPACITY_TIERS } from '../types.ts';
import type { UserAccount } from '../types.ts';
import { ResilientImage } from './BrandMark.tsx';

interface TeamViewProps {
  user: UserAccount;
  onClaimNode: (node: number) => Promise<void>;
}

export function TeamView({ user, onClaimNode }: TeamViewProps) {
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [shareNote, setShareNote] = useState<string | null>(null);
  const [nodesExpanded, setNodesExpanded] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [infoModal, setInfoModal] = useState<'commission' | 'rewards' | null>(null);
  const [tierFilter, setTierFilter] = useState<'ALL' | 'L1' | 'L2' | 'L3'>('ALL');
  const [memberQuery, setMemberQuery] = useState('');
  const [claimingNode, setClaimingNode] = useState<number | null>(null);

  useEffect(() => {
    if (!historyOpen && !infoModal) {
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setHistoryOpen(false);
        setInfoModal(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [historyOpen, infoModal]);

  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'https://dmconsunji.ph';
  const referralUrl = `${origin}/register?code=${user.inviteCode}`;

  const totalTeamInvested = user.teamMembers.reduce((sum, m) => sum + m.invested, 0);
  const unlockedTiers = SITE_CAPACITY_TIERS.filter((n) => totalTeamInvested >= n.target);
  const nextTier =
    SITE_CAPACITY_TIERS.find((n) => totalTeamInvested < n.target) ??
    SITE_CAPACITY_TIERS[SITE_CAPACITY_TIERS.length - 1];
  const remainingToNext = Math.max(0, nextTier.target - totalTeamInvested);
  const progressPct = Math.min(100, Math.round((totalTeamInvested / nextTier.target) * 100));

  const commissionHistory = user.ledger.filter((entry) => entry.type === 'commission');
  const normalizedMemberQuery = memberQuery.trim().toLowerCase();
  const filteredMembers = user.teamMembers.filter((m) => {
    if (tierFilter !== 'ALL' && m.tier !== tierFilter) {
      return false;
    }
    if (!normalizedMemberQuery) {
      return true;
    }
    return (
      m.label.toLowerCase().includes(normalizedMemberQuery) ||
      m.mobileMasked.toLowerCase().includes(normalizedMemberQuery)
    );
  });

  const handleCopy = async (text: string, type: 'code' | 'link') => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // clipboard fallback
    }
    if (type === 'code') {
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    } else {
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 1800);
    }
  };

  const handleShare = async () => {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: 'Join DM Consunji, Inc. — Build Heavy. Earn Daily.',
          text: `Use my contractor invite code ${user.inviteCode} to claim your ₱100 welcome bonus.`,
          url: referralUrl,
        });
        return;
      } catch {
        // fallback
      }
    }
    await handleCopy(referralUrl, 'link');
    setShareNote('Invite link copied to clipboard.');
    setTimeout(() => setShareNote(null), 2200);
  };

  const handleClaimNodeClick = async (node: number) => {
    setClaimingNode(node);
    try {
      await onClaimNode(node);
    } finally {
      setClaimingNode(null);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Left Column: Invite Card + Contract Commission */}
      <div className="lg:col-span-5 space-y-5">
        <section className="rounded-3xl overflow-hidden relative bg-[#0b111b] text-white border border-white/10 shadow-xl shadow-black/15">
          <ResilientImage
            src={ASSET_PATHS.teamSunset}
            alt="DM Consunji, Inc. civil engineers beside cranes at sunset"
            className="absolute inset-0 w-full h-full object-cover opacity-50"
          />
          <div
            className="absolute inset-0 bg-gradient-to-b from-[#0b111b]/65 via-[#0b111b]/55 to-[#0b111b]"
            aria-hidden="true"
          />

          <div className="relative z-10 p-5 sm:p-6">
            <div className="flex items-center justify-between">
              <h1 className="font-display text-2xl font-extrabold tracking-tight">Site Crew</h1>
              <span className="font-mono-num text-xs text-white/75">
                DM Consunji, Inc. · 2026
              </span>
            </div>

            <div className="mt-8">
              <p className="font-mono-num text-xs text-white/65">Partner Invite Code</p>
              <div className="flex items-center justify-between mt-1.5">
                <p className="font-display text-3xl font-extrabold tracking-[0.06em] font-mono-num">
                  {user.inviteCode}
                </p>
                <button
                  type="button"
                  onClick={() => handleCopy(user.inviteCode, 'code')}
                  aria-label="Copy invite code"
                  className="w-11 h-11 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 flex items-center justify-center text-white transition-colors cursor-pointer"
                >
                  {copiedCode ? (
                    <Check className="w-4 h-4 text-emerald-400" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                </button>
              </div>

              <p className="mt-3 text-xs text-white/80 leading-relaxed">
                When an invited friend buys any machinery unit, you earn{' '}
                <strong className="text-[#f59e0b]">30% commission</strong> and{' '}
                <strong className="text-[#f59e0b]">+1 Peso Wheel Spin</strong>.
              </p>

              <div className="mt-4 pt-3.5 border-t border-white/15 flex items-center justify-between gap-3">
                <span className="font-mono-num text-xs text-white/75 truncate">{referralUrl}</span>
                <button
                  type="button"
                  onClick={() => handleCopy(referralUrl, 'link')}
                  className="text-xs font-semibold text-white hover:text-[#f59e0b] shrink-0 min-h-[44px] px-2 cursor-pointer"
                >
                  {copiedLink ? 'Copied' : 'Copy'}
                </button>
              </div>

              <button
                type="button"
                onClick={handleShare}
                className="mt-3 w-full h-12 rounded-xl bg-[#d97706] hover:bg-[#f59e0b] text-[#0b111b] font-display font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors shadow-lg shadow-[#d97706]/25 cursor-pointer"
              >
                <Share2 className="w-4 h-4" />
                <span>Share Invite Link</span>
              </button>
              {shareNote && (
                <p className="mt-2 text-center text-xs text-emerald-300">{shareNote}</p>
              )}
            </div>
          </div>
        </section>

        {/* 01. Contract Commission */}
        <section>
          <div className="flex items-center justify-between mb-2.5 px-1">
            <h2 className="font-display text-sm font-bold text-[#0b111b]">
              01. Contract Commission
            </h2>
            <button
              type="button"
              onClick={() => setInfoModal('commission')}
              aria-label="Commission rules"
              className="w-11 h-11 rounded-full hover:bg-black/5 flex items-center justify-center text-black/50 hover:text-black cursor-pointer"
            >
              <Info className="w-4 h-4" />
            </button>
          </div>

          <div className="rounded-2xl bg-white border border-black/[0.07] overflow-hidden">
            <div className="grid grid-cols-3 divide-x divide-black/[0.06]">
              <div className="p-4 text-center">
                <p className="font-mono-num text-xs text-black/55">L1 Direct</p>
                <p className="font-display text-2xl font-extrabold text-[#b45309] mt-1 tabular-nums">
                  30%
                </p>
                <p className="text-[11px] text-[#0f766e] font-medium mt-0.5">+1 Peso Spin</p>
              </div>
              <div className="p-4 text-center">
                <p className="font-mono-num text-xs text-black/55">L2 Crew</p>
                <p className="font-display text-2xl font-extrabold text-[#0b111b] mt-1 tabular-nums">
                  2%
                </p>
              </div>
              <div className="p-4 text-center">
                <p className="font-mono-num text-xs text-black/55">L3 Crew</p>
                <p className="font-display text-2xl font-extrabold text-[#0b111b] mt-1 tabular-nums">
                  1%
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setHistoryOpen(true)}
              className="w-full px-4 min-h-[48px] border-t border-black/[0.06] flex items-center justify-between text-xs font-semibold text-[#0b111b] hover:bg-black/[0.02] transition-colors cursor-pointer"
            >
              <span>Commission History</span>
              <ChevronRight className="w-4 h-4 text-black/40" />
            </button>
          </div>
        </section>
      </div>

      {/* Right Column: 02. Project Milestones + 03. Contractors Directory */}
      <div className="lg:col-span-7 space-y-5">
        <section>
          <div className="flex items-center justify-between mb-2.5 px-1">
            <h2 className="font-display text-sm font-bold text-[#0b111b]">
              02. Project Milestones
            </h2>
            <button
              type="button"
              onClick={() => setInfoModal('rewards')}
              aria-label="Project milestone details"
              className="w-11 h-11 rounded-full hover:bg-black/5 flex items-center justify-center text-black/50 hover:text-black cursor-pointer"
            >
              <Info className="w-4 h-4" />
            </button>
          </div>

          <div className="rounded-3xl bg-[#0b111b] bg-blueprint-grid text-white p-5 sm:p-6 border border-white/10 shadow-xl shadow-black/10">
            <div className="flex items-center justify-between gap-3">
              <span className="font-mono-num text-xs text-white/75">
                Site Capacity · {unlockedTiers.length} / 10 tiers unlocked
              </span>
              <span className="font-mono-num text-xs font-bold text-emerald-400 tabular-nums">
                Up to ₱185,000
              </span>
            </div>

            <div className="mt-5 flex items-end justify-between gap-4">
              <div>
                <p className="font-display text-3xl font-extrabold tabular-nums">
                  ₱{totalTeamInvested.toLocaleString()}
                </p>
                <p className="text-xs text-white/55 mt-1">Crew Lease Volume</p>
              </div>
              <div className="text-right">
                <p className="font-mono-num text-xs text-white/60">
                  Next · Tier {String(nextTier.node).padStart(2, '0')}
                </p>
                <p className="font-display text-lg font-extrabold text-emerald-400 tabular-nums">
                  +₱{nextTier.reward.toLocaleString()}
                </p>
                <p className="font-mono-num text-xs text-white/55 tabular-nums">
                  ₱{remainingToNext.toLocaleString()} remaining
                </p>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-[repeat(20,minmax(0,1fr))] gap-1" aria-hidden="true">
              {Array.from({ length: 20 }).map((_, idx) => {
                const filled = (idx + 1) * 5 <= progressPct;
                return (
                  <span
                    key={idx}
                    className={`h-2 rounded-sm ${filled ? 'bg-[#d97706]' : 'bg-white/12'}`}
                  />
                );
              })}
            </div>

            <div className="mt-2.5 flex items-center justify-between font-mono-num text-xs text-white/60 tabular-nums">
              <span>
                {progressPct}% · {nextTier.title}
              </span>
              <span>₱{nextTier.target.toLocaleString()}</span>
            </div>

            <div className="mt-4 grid grid-cols-10 gap-1.5">
              {SITE_CAPACITY_TIERS.map((n) => {
                const isNext = n.node === nextTier.node;
                const isUnlocked = totalTeamInvested >= n.target;
                return (
                  <div key={n.node} className="text-center">
                    <div
                      className={`h-0.5 rounded-full mb-1.5 ${
                        isUnlocked
                          ? 'bg-emerald-400'
                          : isNext
                          ? 'bg-[#d97706]'
                          : 'bg-white/15'
                      }`}
                    />
                    <span
                      className={`font-mono-num text-[11px] ${
                        isUnlocked
                          ? 'text-emerald-400 font-bold'
                          : isNext
                          ? 'text-white font-bold'
                          : 'text-white/40'
                      }`}
                    >
                      {String(n.node).padStart(2, '0')}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="mt-5 pt-4 border-t border-white/10 flex items-center justify-between gap-3">
              <span className="text-xs text-white/65">Milestone Bonus Schedule</span>
              <button
                type="button"
                onClick={() => setNodesExpanded((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3.5 min-h-[40px] rounded-xl bg-white/[0.08] hover:bg-white/[0.14] text-xs font-semibold text-white cursor-pointer whitespace-nowrap"
              >
                <span>{nodesExpanded ? 'Hide 10 Tiers' : 'View All 10 Tiers'}</span>
                {nodesExpanded ? (
                  <ChevronUp className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
              </button>
            </div>

            {nodesExpanded && (
              <div className="mt-4 divide-y divide-white/10 border-t border-white/10 pt-2">
                {SITE_CAPACITY_TIERS.map((n) => {
                  const unlocked = totalTeamInvested >= n.target;
                  const claimed = user.claimedNodes.includes(n.node);
                  return (
                    <div
                      key={n.node}
                      className="py-3 flex items-center justify-between gap-3 text-xs"
                    >
                      <div>
                        <span className="font-mono-num text-white/50 mr-2">
                          {String(n.node).padStart(2, '0')}
                        </span>
                        <span className="font-semibold text-white">{n.title}</span>
                        <span className="font-mono-num text-white/50 ml-2 tabular-nums">
                          · ₱{n.target.toLocaleString()}
                        </span>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <span className="font-mono-num font-bold text-emerald-400 tabular-nums">
                          +₱{n.reward.toLocaleString()}
                        </span>
                        {claimed ? (
                          <span className="text-xs font-mono-num text-white/55">Claimed</span>
                        ) : unlocked ? (
                          <button
                            type="button"
                            onClick={() => handleClaimNodeClick(n.node)}
                            disabled={claimingNode === n.node}
                            className="px-3 min-h-[36px] rounded-lg bg-[#d97706] text-[#0b111b] text-xs font-bold cursor-pointer whitespace-nowrap"
                          >
                            {claimingNode === n.node ? '...' : 'Claim'}
                          </button>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* 03. Contractors Directory */}
        <section>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-2.5 px-1 gap-3">
            <h2 className="font-display text-sm font-bold text-[#0b111b]">
              03. Contractors ({user.teamMembers.length})
            </h2>
            <div className="flex items-center gap-2">
              <div className="relative flex-1 sm:w-48">
                <Search className="w-3.5 h-3.5 text-black/40 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={memberQuery}
                  onChange={(e) => setMemberQuery(e.target.value)}
                  placeholder="Search crew..."
                  aria-label="Search contractors"
                  className="h-9 w-full rounded-xl bg-white border border-black/[0.07] pl-8 pr-3 text-xs text-[#0b111b] placeholder:text-black/45 focus:outline-none focus:ring-2 focus:ring-[#d97706]"
                />
              </div>
              <div
                className="flex items-center gap-1 p-1 rounded-xl bg-white border border-black/[0.07]"
                role="group"
                aria-label="Filter contractors by tier"
              >
                {(['ALL', 'L1', 'L2', 'L3'] as const).map((tier) => (
                  <button
                    key={tier}
                    type="button"
                    onClick={() => setTierFilter(tier)}
                    className={`px-2.5 min-h-[30px] rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      tierFilter === tier
                        ? 'bg-[#0b111b] text-white'
                        : 'text-black/60 hover:text-black'
                    }`}
                  >
                    {tier}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-white border border-black/[0.07] overflow-hidden">
            {filteredMembers.length === 0 ? (
              <div className="p-8 text-center">
                <Users className="w-7 h-7 text-black/25 mx-auto mb-2" />
                <p className="text-sm font-semibold text-[#0b111b]">No matching contractors</p>
                <p className="text-xs text-black/55 mt-1">
                  Share invite code <span className="font-mono-num font-bold">{user.inviteCode}</span>{' '}
                  to invite friends and earn +1 Peso spin when they buy machinery.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-black/[0.06]">
                {filteredMembers.map((member) => (
                  <div key={member.id} className="px-4 py-3.5 flex items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-display font-bold text-sm text-[#0b111b]">
                          {member.label}
                        </span>
                        <span className="font-mono-num text-xs font-semibold text-[#b45309]">
                          · {member.tier}
                        </span>
                      </div>
                      <p className="font-mono-num text-xs text-black/55 mt-0.5 tabular-nums">
                        {member.mobileMasked} · {member.activeUnits} active units
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-mono-num text-sm font-bold text-[#0b111b] tabular-nums">
                        ₱{member.invested.toLocaleString()}
                      </p>
                      <p className="font-mono-num text-xs text-[#0f766e] tabular-nums">
                        +₱{member.commissionEarned.toLocaleString()} comm.
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>

      {historyOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="comm-history-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setHistoryOpen(false);
            }
          }}
        >
          <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-white p-5 max-h-[80vh] flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-black/[0.06]">
              <h3 id="comm-history-title" className="font-display text-base font-bold">
                Commission History
              </h3>
              <button
                type="button"
                onClick={() => setHistoryOpen(false)}
                aria-label="Close"
                className="w-11 h-11 rounded-full hover:bg-black/5 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="overflow-y-auto py-3 divide-y divide-black/[0.06]">
              {commissionHistory.length === 0 ? (
                <p className="text-xs text-black/55 py-6 text-center">
                  No commission payouts recorded yet.
                </p>
              ) : (
                commissionHistory.map((item) => (
                  <div
                    key={item.id}
                    className="py-3 flex items-center justify-between gap-3"
                  >
                    <div>
                      <p className="text-xs font-bold text-[#0b111b]">{item.title}</p>
                      <p className="text-xs text-black/55 mt-0.5">{item.subtitle}</p>
                    </div>
                    <span className="font-mono-num text-sm font-bold text-[#0f766e] tabular-nums">
                      +₱{item.amount.toLocaleString()}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {infoModal && (
        <div
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setInfoModal(null);
            }
          }}
        >
          <div className="w-full max-w-sm rounded-3xl bg-white p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold">
                {infoModal === 'commission'
                  ? 'Contractor Referral Tiers'
                  : 'Project Capacity Milestones'}
              </h3>
              <button
                type="button"
                onClick={() => setInfoModal(null)}
                aria-label="Close"
                className="w-11 h-11 rounded-full hover:bg-black/5 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-black/70 leading-relaxed">
              {infoModal === 'commission'
                ? 'Earn 30% instant commission plus +1 Works Vault Peso Spin whenever an L1 invited contractor buys a machinery unit, plus 2% on L2 and 1% on L3 crew leases.'
                : 'Cumulative machinery contracts across your crew unlock 10 sequential civil milestone bonuses totaling up to ₱185,000.'}
            </p>
            <button
              type="button"
              onClick={() => setInfoModal(null)}
              className="w-full h-11 rounded-xl bg-[#0b111b] text-white text-xs font-semibold cursor-pointer"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
