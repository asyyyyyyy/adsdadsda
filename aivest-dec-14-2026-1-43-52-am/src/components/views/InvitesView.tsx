import React from 'react';
import { ArrowRight, Check, Copy } from 'lucide-react';
import { CommissionTier } from '../../types/dashboard';
import { formatCurrency } from '../../utils/formatters';
import { ActiveModal } from '../ActionModals';

interface InvitesViewProps {
  inviteCode: string;
  commissionTiers: CommissionTier[];
  successfulInvites: number;
  totalCommission: number;
  onOpenModal: (modal: ActiveModal) => void;
  onNotify: (msg: string) => void;
}

export const InvitesView: React.FC<InvitesViewProps> = ({
  inviteCode,
  commissionTiers,
  successfulInvites,
  totalCommission,
  onOpenModal,
  onNotify,
}) => {
  const [copiedKey, setCopiedKey] = React.useState<'code' | 'link' | null>(null);
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const shortPath = `/#r=${inviteCode}`;
  const inviteLink = origin ? `${origin}${shortPath}` : shortPath;

  const copyText = async (val: string, key: 'code' | 'link') => {
    try {
      await navigator.clipboard.writeText(val);
      setCopiedKey(key);
      onNotify(key === 'code' ? 'Invite code copied.' : 'Invite link copied.');
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      onNotify(`Copy: ${val}`);
    }
  };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-emerald-950/10 bg-white p-5 space-y-4 dark:border-emerald-900/40 dark:bg-[#0E1A17]">
        <h2 className="font-display text-xs font-bold uppercase tracking-wider text-[#0B6B5C] dark:text-emerald-400">
          01. Invite Code
        </h2>

        <div className="divide-y divide-slate-100 dark:divide-emerald-900/40">
          <div className="flex items-center justify-between gap-3 pb-3">
            <div className="min-w-0">
              <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                Invite Code
              </p>
              <p className="mt-0.5 font-mono text-base font-bold text-[#0F1E1B] dark:text-white">
                {inviteCode}
              </p>
            </div>
            <button
              type="button"
              onClick={() => copyText(inviteCode, 'code')}
              aria-label="Copy invite code"
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-emerald-50/50 dark:border-emerald-900/50 dark:text-emerald-200 dark:hover:bg-[#162722]"
            >
              {copiedKey === 'code' ? <Check className="h-4 w-4 text-[#0B6B5C]" /> : <Copy className="h-4 w-4" />}
            </button>
          </div>

          <div className="flex items-center justify-between gap-3 pt-3">
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                Invite Link
              </p>
              <a
                href={shortPath}
                className="mt-0.5 block font-mono text-xs text-[#0B6B5C] hover:underline truncate dark:text-emerald-400"
              >
                {shortPath}
              </a>
            </div>
            <button
              type="button"
              onClick={() => copyText(inviteLink, 'link')}
              aria-label="Copy invite link"
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-emerald-50/50 shrink-0 dark:border-emerald-900/50 dark:text-emerald-200 dark:hover:bg-[#162722]"
            >
              {copiedKey === 'link' ? <Check className="h-4 w-4 text-[#0B6B5C]" /> : <Copy className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onOpenModal('team')}
          className="flex w-full items-center justify-between rounded-xl bg-[#0B6B5C] px-4 py-3.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#084D42] transition-colors"
        >
          <span>My Team</span>
          <ArrowRight className="h-4 w-4 text-amber-300" />
        </button>
      </section>

      <section className="rounded-2xl border border-emerald-950/10 bg-white overflow-hidden dark:border-emerald-900/40 dark:bg-[#0E1A17]">
        <div className="px-5 pt-5 pb-3">
          <h2 className="font-display text-xs font-bold uppercase tracking-wider text-[#0B6B5C] dark:text-emerald-400">
            02. Commission Rate
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#0B6B5C] text-[11px] font-bold uppercase tracking-wider text-white">
                <th className="py-3 pl-5 pr-3">Commission Rate</th>
                <th className="py-3 px-3 text-center">Invited Users</th>
                <th className="py-3 pl-3 pr-5 text-right">Commission Income</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs dark:divide-emerald-900/40">
              {commissionTiers.map((tier) => (
                <tr key={tier.level}>
                  <td className="py-3.5 pl-5 pr-3 font-medium text-[#0F1E1B] dark:text-slate-100">
                    {tier.level} {tier.rateLabel}
                  </td>
                  <td className="py-3.5 px-3 text-center font-mono text-slate-700 tabular-nums dark:text-slate-300">
                    {tier.invitedUsers}
                  </td>
                  <td className="py-3.5 pl-3 pr-5 text-right font-mono font-bold text-[#0B6B5C] tabular-nums dark:text-emerald-400">
                    {formatCurrency(tier.commissionEarned, 'PHP', { decimals: 0 })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="grid grid-cols-2 divide-x divide-emerald-950/10 border-t border-emerald-950/10 dark:divide-emerald-900/40 dark:border-emerald-900/40">
          <div className="p-5">
            <p className="font-mono text-2xl font-bold text-[#0F1E1B] tabular-nums dark:text-white">
              {successfulInvites}
            </p>
            <p className="mt-1 text-[11px] font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Successful Invites
            </p>
          </div>
          <div className="p-5">
            <p className="font-mono text-2xl font-bold text-[#0B6B5C] tabular-nums dark:text-emerald-400">
              {formatCurrency(totalCommission, 'PHP', { decimals: 0 })}
            </p>
            <p className="mt-1 text-[11px] font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Commission Earned
            </p>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-emerald-950/10 bg-white p-5 space-y-3 dark:border-emerald-900/40 dark:bg-[#0E1A17]">
        <h2 className="font-display text-xs font-bold uppercase tracking-wider text-[#0B6B5C] dark:text-emerald-400">
          03. Rules
        </h2>
        <div className="divide-y divide-slate-100 text-xs leading-relaxed text-slate-600 dark:divide-emerald-900/40 dark:text-slate-300">
          <div className="flex gap-4 py-3">
            <span className="font-mono text-amber-600 dark:text-amber-400 shrink-0">01</span>
            <p>
              When a friend you invited completes registration and buys a plan, you immediately receive a 5% reward on their plan amount.
            </p>
          </div>
          <div className="flex gap-4 py-3">
            <span className="font-mono text-amber-600 dark:text-amber-400 shrink-0">02</span>
            <p>
              Level 1 team members generate a 5% direct referral commission credited to your Wallet.
            </p>
          </div>
          <div className="flex gap-4 py-3">
            <span className="font-mono text-amber-600 dark:text-amber-400 shrink-0">03</span>
            <p>
              Level 2 team members generate a 2% commission when they activate a plan.
            </p>
          </div>
          <div className="flex gap-4 py-3">
            <span className="font-mono text-amber-600 dark:text-amber-400 shrink-0">04</span>
            <p>
              Level 3 team members generate a 1% commission when they activate a plan.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
