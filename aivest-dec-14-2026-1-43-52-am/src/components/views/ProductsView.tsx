import React from 'react';
import { ArrowRight, Clock } from 'lucide-react';
import { DashboardRoute, OwnedProduct, PlanProduct } from '../../types/dashboard';
import { formatCurrency } from '../../utils/formatters';
import { PLAN_PRODUCTS } from '../../data/portfolioData';
import { ProductIcon } from '../ProductIcon';

interface ProductsViewProps {
  ownedProducts: (OwnedProduct & { product: PlanProduct })[];
  totalIncome: number;
  nowMs: number;
  onNavigate: (route: DashboardRoute) => void;
}

function formatCountdown(remainingMs: number): string {
  const totalSeconds = Math.max(0, Math.floor(remainingMs / 1000));
  const hours = String(Math.floor(totalSeconds / 3600)).padStart(2, '0');
  const minutes = String(Math.floor((totalSeconds % 3600) / 60)).padStart(2, '0');
  const seconds = String(totalSeconds % 60).padStart(2, '0');
  return `${hours}:${minutes}:${seconds}`;
}

export const ProductsView: React.FC<ProductsViewProps> = ({
  ownedProducts,
  totalIncome,
  nowMs,
  onNavigate,
}) => {
  return (
    <div className="space-y-5">
      <section className="overflow-hidden rounded-2xl bg-gradient-to-br from-[#0B6B5C] to-[#063A32] text-white shadow-sm">
        <div className="flex items-center justify-between px-6 py-5">
          <div>
            <h1 className="font-display text-xl font-bold">My Products</h1>
            <p className="mt-1 text-xs text-emerald-100/90">
              Daily income is credited automatically every 24 hours
            </p>
          </div>
          <svg width="44" height="44" viewBox="0 0 44 44" fill="none" aria-hidden="true" className="opacity-90">
            <rect x="6" y="10" width="32" height="24" rx="6" stroke="#FFFFFF" strokeWidth="2.2" />
            <path d="M6 18H38" stroke="#FFFFFF" strokeWidth="2" strokeOpacity="0.6" />
            <circle cx="22" cy="26" r="3.2" fill="#F59E0B" />
          </svg>
        </div>
      </section>

      <section className="rounded-2xl border border-emerald-950/10 bg-white divide-y divide-slate-100 dark:border-emerald-900/40 dark:bg-[#0E1A17] dark:divide-emerald-900/40">
        <div className="flex items-center justify-between px-5 py-4 text-xs">
          <span className="font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            My Products
          </span>
          <span className="font-mono text-base font-bold text-[#0F1E1B] tabular-nums dark:text-white">
            {ownedProducts.length}
          </span>
        </div>
        <div className="flex items-center justify-between px-5 py-4 text-xs">
          <span className="font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            My Income
          </span>
          <span className="font-mono text-base font-bold text-[#0B6B5C] tabular-nums dark:text-emerald-400">
            {formatCurrency(totalIncome, 'PHP', { decimals: 0 })}
          </span>
        </div>
      </section>

      {ownedProducts.length === 0 ? (
        <section className="rounded-2xl border border-emerald-950/10 bg-white py-14 px-6 text-center dark:border-emerald-900/40 dark:bg-[#0E1A17]">
          <div className="mx-auto mb-3 h-1 w-8 rounded-full bg-amber-400/70 dark:bg-amber-500/50" />
          <h2 className="font-display text-base font-bold text-[#0F1E1B] dark:text-white">
            No products yet
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Your active plans will appear here after purchase
          </p>
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="mt-5 inline-flex items-center gap-2 rounded-xl border border-[#0B6B5C]/30 bg-white px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-[#0B6B5C] hover:bg-emerald-50/60 transition-colors dark:border-emerald-700 dark:bg-[#13221E] dark:text-emerald-300 dark:hover:bg-[#192D28]"
          >
            <span>Buy Now</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </section>
      ) : (
        <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {ownedProducts.map((item) => {
            const pct = Math.min(100, Math.round((item.daysElapsed / item.totalDays) * 100));
            const isCompleted = item.daysElapsed >= item.totalDays;
            const remainingMs = Math.max(0, item.nextPayoutAtMs - nowMs);
            const planIndex = Math.max(
              0,
              PLAN_PRODUCTS.findIndex((p) => p.id === item.product.id)
            );

            return (
              <div
                key={item.instanceId}
                className="rounded-2xl border border-emerald-950/10 bg-white p-5 space-y-4 dark:border-emerald-900/40 dark:bg-[#0E1A17]"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <ProductIcon tierIndex={planIndex} />
                    <div>
                      <p className="text-xs font-bold text-[#0B6B5C] dark:text-emerald-400">
                        {item.product.tierLabel}
                      </p>
                      <h3 className="font-display text-sm font-bold text-[#0F1E1B] dark:text-white">
                        {item.product.name}
                      </h3>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Started {item.purchasedAt}
                      </p>
                    </div>
                  </div>

                  <div className="text-right font-mono tabular-nums">
                    <p className="text-xs text-slate-500 dark:text-slate-400">Daily (24h)</p>
                    <p className="text-sm font-bold text-[#0B6B5C] dark:text-emerald-400">
                      +{formatCurrency(item.dailyIncome, 'PHP', { decimals: 0 })}
                    </p>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    <span>
                      Day {item.daysElapsed} of {item.totalDays}
                    </span>
                    <span>
                      Earned: <strong className="text-[#0F1E1B] dark:text-white">{formatCurrency(item.earnedSoFar, 'PHP', { decimals: 0 })}</strong>
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-emerald-950/10 overflow-hidden dark:bg-emerald-950">
                    <div
                      className="h-full bg-[#0B6B5C] dark:bg-emerald-400 transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between rounded-xl border border-emerald-950/10 bg-[#F4F7F6] px-3.5 py-2.5 text-xs dark:border-emerald-900/40 dark:bg-[#091210]">
                  <span className="flex items-center gap-1.5 font-medium text-slate-600 dark:text-slate-300">
                    <Clock className="h-3.5 w-3.5 text-[#0B6B5C] dark:text-emerald-400" />
                    <span>{isCompleted ? 'Plan Completed' : 'Auto-payout in'}</span>
                  </span>
                  <span className="font-mono font-bold text-[#0B6B5C] tabular-nums dark:text-emerald-400">
                    {isCompleted ? '100 / 100 days' : formatCountdown(remainingMs)}
                  </span>
                </div>
              </div>
            );
          })}
        </section>
      )}
    </div>
  );
};
