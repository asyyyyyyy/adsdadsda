import React from 'react';
import { ArrowDownToLine, ArrowUpFromLine, Bell, Headphones } from 'lucide-react';
import { PLAN_PRODUCTS } from '../../data/portfolioData';
import { WalletTransaction } from '../../types/dashboard';
import { formatCurrency } from '../../utils/formatters';
import { ActiveModal } from '../ActionModals';
import { ProductIcon } from '../ProductIcon';

interface HomeViewProps {
  balance: number;
  transactions: WalletTransaction[];
  onBuyProduct: (productId: string) => void;
  onOpenModal: (modal: ActiveModal) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  balance,
  transactions,
  onBuyProduct,
  onOpenModal,
}) => {
  const latestNotice = transactions[0];

  return (
    <div className="space-y-5">
      <section className="overflow-hidden rounded-2xl bg-gradient-to-br from-[#0B6B5C] via-[#095347] to-[#063A32] text-white shadow-sm">
        <div className="relative flex items-center justify-between border-b border-white/15 px-5 py-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-200/95">
              Narra Peso Account
            </p>
            <p className="mt-0.5 text-xs text-emerald-100/85">
              Daily-payout Peso plans · Instant GCash &amp; Maya transfers
            </p>
          </div>
          <svg width="52" height="36" viewBox="0 0 52 36" fill="none" aria-hidden="true" className="shrink-0">
            <rect x="2" y="19" width="8" height="13" rx="2" fill="#FFFFFF" fillOpacity="0.28" />
            <rect x="14" y="13" width="8" height="19" rx="2" fill="#FFFFFF" fillOpacity="0.48" />
            <rect x="26" y="8" width="8" height="24" rx="2" fill="#FFFFFF" fillOpacity="0.72" />
            <rect x="38" y="2" width="8" height="30" rx="2" fill="#F59E0B" />
          </svg>
        </div>

        <div className="p-5 sm:p-6">
          <p className="text-xs font-medium uppercase tracking-wider text-emerald-100/90">
            Balance
          </p>
          <p className="mt-1 font-mono text-4xl font-bold tracking-tight tabular-nums">
            {formatCurrency(balance, 'PHP', { decimals: 0 })}
          </p>

          <div className="mt-5 grid grid-cols-3 gap-2.5">
            <button
              type="button"
              onClick={() => onOpenModal('deposit')}
              className="flex items-center justify-center gap-2 rounded-xl bg-white/16 px-3 py-3 text-xs font-semibold text-white hover:bg-white/24 transition-colors min-h-[44px]"
            >
              <ArrowDownToLine className="h-4 w-4 shrink-0 text-amber-300" />
              <span>Deposit</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenModal('withdraw')}
              className="flex items-center justify-center gap-2 rounded-xl bg-white/16 px-3 py-3 text-xs font-semibold text-white hover:bg-white/24 transition-colors min-h-[44px]"
            >
              <ArrowUpFromLine className="h-4 w-4 shrink-0 text-amber-300" />
              <span>Withdraw</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenModal('support')}
              className="flex items-center justify-center gap-2 rounded-xl bg-white/16 px-3 py-3 text-xs font-semibold text-white hover:bg-white/24 transition-colors min-h-[44px]"
            >
              <Headphones className="h-4 w-4 shrink-0 text-amber-300" />
              <span>Support</span>
            </button>
          </div>

          {latestNotice && (
            <div className="mt-4 flex items-center gap-2 border-t border-white/15 pt-3 text-xs text-emerald-50/95">
              <Bell className="h-3.5 w-3.5 shrink-0 text-amber-300" />
              <p className="truncate">
                Latest: {latestNotice.title} ({formatCurrency(latestNotice.amount, 'PHP', { decimals: 0 })})
              </p>
            </div>
          )}
        </div>
      </section>

      <section aria-label="Available plans" className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-sm font-bold text-[#0F1E1B] dark:text-white">
            Daily Income Plans
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            100-day active term
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
          {PLAN_PRODUCTS.map((product, index) => (
            <div
              key={product.id}
              className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-950/10 bg-white p-4 shadow-2xs dark:border-emerald-900/40 dark:bg-[#0E1A17]"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <ProductIcon tierIndex={index} />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#0F1E1B] dark:text-white">
                    <span>{product.tierLabel}</span>
                    <span className="text-slate-300 dark:text-slate-600">·</span>
                    <span className="truncate font-semibold text-slate-700 dark:text-emerald-100/80">
                      {product.name}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                    Daily Income
                  </p>
                  <p className="font-mono text-base font-bold text-[#0B6B5C] tabular-nums dark:text-emerald-400">
                    +{formatCurrency(product.dailyIncome, 'PHP', { decimals: 0 })}
                  </p>
                  <p className="mt-0.5 font-mono text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                    Income Cap {formatCurrency(product.incomeCap, 'PHP', { decimals: 0 })} · {product.durationDays} days
                  </p>
                </div>
              </div>

              <div className="flex flex-col items-end gap-2 shrink-0">
                <span className="font-mono text-sm font-bold text-[#0F1E1B] tabular-nums dark:text-white">
                  {formatCurrency(product.price, 'PHP', { decimals: 0 })}
                </span>
                <button
                  type="button"
                  onClick={() => onBuyProduct(product.id)}
                  className="rounded-xl bg-[#0B6B5C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#084D42] active:scale-[0.98] transition-all whitespace-nowrap min-h-[38px]"
                >
                  Buy Now
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
