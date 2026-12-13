import React from 'react';
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  BookOpen,
  CalendarCheck,
  CreditCard,
  Gift,
  Headphones,
  Info,
  Landmark,
  LogOut,
  Receipt,
} from 'lucide-react';
import { formatCurrency } from '../../utils/formatters';
import { ActiveModal } from '../ActionModals';

interface WalletViewProps {
  balance: number;
  phone: string;
  checkedInToday: boolean;
  onClaimCheckIn: () => void;
  onOpenModal: (modal: ActiveModal) => void;
  onLogout: () => void;
}

export const WalletView: React.FC<WalletViewProps> = ({
  balance,
  phone,
  checkedInToday,
  onClaimCheckIn,
  onOpenModal,
  onLogout,
}) => {
  const tiles: {
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    onClick: () => void;
    sub?: string;
  }[] = [
    {
      label: 'Daily Check-in',
      icon: CalendarCheck,
      onClick: onClaimCheckIn,
      sub: checkedInToday ? 'Claimed today' : '+₱2 bonus',
    },
    {
      label: 'Withdrawal Account',
      icon: Landmark,
      onClick: () => onOpenModal('account'),
    },
    {
      label: 'Deposit History',
      icon: CreditCard,
      onClick: () => onOpenModal('deposit-history'),
    },
    {
      label: 'Withdraw History',
      icon: Receipt,
      onClick: () => onOpenModal('withdraw-history'),
    },
    {
      label: 'Gift Code',
      icon: Gift,
      onClick: () => onOpenModal('gift'),
    },
    {
      label: 'Customer Service',
      icon: Headphones,
      onClick: () => onOpenModal('support'),
    },
    {
      label: 'About Us',
      icon: Info,
      onClick: () => onOpenModal('about'),
    },
  ];

  return (
    <div className="space-y-5">
      <section className="overflow-hidden rounded-2xl bg-gradient-to-br from-[#0B6B5C] to-[#063A32] p-6 text-white shadow-sm">
        <p className="text-xs font-medium uppercase tracking-wider text-amber-200/95">
          Narra Wallet Balance
        </p>
        <p className="mt-1 font-mono text-4xl font-bold tracking-tight tabular-nums">
          {formatCurrency(balance, 'PHP', { decimals: 0 })}
        </p>
        <div className="mt-4 border-t border-white/20 pt-3 font-mono text-xs text-emerald-50">
          {phone}
        </div>
      </section>

      <section className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => onOpenModal('deposit')}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0B6B5C] py-3.5 text-sm font-semibold text-white hover:bg-[#084D42] transition-colors min-h-[48px]"
        >
          <ArrowDownToLine className="h-4 w-4 text-amber-300" />
          <span>Deposit</span>
        </button>

        <button
          type="button"
          onClick={() => onOpenModal('withdraw')}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#0B6B5C] bg-white py-3.5 text-sm font-semibold text-[#0B6B5C] hover:bg-emerald-50/60 transition-colors min-h-[48px] dark:bg-[#0E1A17] dark:text-emerald-400 dark:border-emerald-600 dark:hover:bg-[#162722]"
        >
          <ArrowUpFromLine className="h-4 w-4" />
          <span>Withdraw</span>
        </button>
      </section>

      <section className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {tiles.map(({ label, icon: Icon, onClick, sub }) => (
          <button
            key={label}
            type="button"
            onClick={onClick}
            className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-emerald-950/10 bg-white px-3 py-5 text-center hover:border-[#0B6B5C]/45 hover:bg-emerald-50/40 transition-colors min-h-[96px] dark:border-emerald-900/40 dark:bg-[#0E1A17] dark:hover:border-emerald-500/40 dark:hover:bg-[#162722]"
          >
            <Icon className="h-5 w-5 text-[#0B6B5C] dark:text-emerald-400" />
            <div>
              <p className="text-xs font-semibold text-[#0F1E1B] dark:text-slate-100">
                {label}
              </p>
              {sub && (
                <p className="mt-0.5 text-[11px] font-medium text-[#B45309] dark:text-amber-400">
                  {sub}
                </p>
              )}
            </div>
          </button>
        ))}
      </section>

      <section className="rounded-2xl border border-emerald-950/10 bg-white divide-y divide-slate-100 dark:border-emerald-900/40 dark:bg-[#0E1A17] dark:divide-emerald-900/40">
        <button
          type="button"
          onClick={() => onOpenModal('rules')}
          className="flex w-full items-center gap-3 px-5 py-4 text-left text-xs font-semibold text-[#0F1E1B] hover:bg-emerald-50/40 transition-colors rounded-t-2xl dark:text-slate-200 dark:hover:bg-[#162722]"
        >
          <BookOpen className="h-4 w-4 text-slate-500 dark:text-slate-400" />
          <span>Platform Rules</span>
        </button>

        <button
          type="button"
          onClick={onLogout}
          className="flex w-full items-center gap-3 px-5 py-4 text-left text-xs font-semibold text-red-600 hover:bg-red-50/60 transition-colors rounded-b-2xl dark:text-red-400 dark:hover:bg-red-950/20"
        >
          <LogOut className="h-4 w-4" />
          <span>Log Out</span>
        </button>
      </section>
    </div>
  );
};
