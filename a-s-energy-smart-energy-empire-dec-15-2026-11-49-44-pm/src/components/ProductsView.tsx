import { useEffect, useState } from 'react';
import { ChevronRight, Hammer, Search, ShieldCheck, Wallet, X } from 'lucide-react';
import { ASSET_PATHS, getMachineryImage } from '../lib/assets.ts';
import { MACHINERY_UNITS } from '../types.ts';
import type { MachineryUnitSpec, UserAccount } from '../types.ts';
import { ResilientImage } from './BrandMark.tsx';

interface ProductsViewProps {
  user: UserAccount;
  onPurchaseUnit: (unitId: string) => Promise<void>;
  onOpenDeposit: () => void;
}

export function ProductsView({ user, onPurchaseUnit, onOpenDeposit }: ProductsViewProps) {
  const [filter, setFilter] = useState<'all' | 'earthworks' | 'heavy'>('all');
  const [sortBy, setSortBy] = useState<'default' | 'price' | 'yield'>('default');
  const [query, setQuery] = useState('');
  const [selectedUnit, setSelectedUnit] = useState<MachineryUnitSpec | null>(null);
  const [roiMultiplier, setRoiMultiplier] = useState<1 | 2 | 3>(1);
  const [purchasing, setPurchasing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!selectedUnit) {
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedUnit(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedUnit]);

  const normalizedQuery = query.trim().toLowerCase();
  const filteredUnits = MACHINERY_UNITS.filter((unit) => {
    if (filter === 'earthworks' && unit.price > 3800) {
      return false;
    }
    if (filter === 'heavy' && unit.price <= 3800) {
      return false;
    }
    if (!normalizedQuery) {
      return true;
    }
    return (
      unit.code.toLowerCase().includes(normalizedQuery) ||
      unit.name.toLowerCase().includes(normalizedQuery) ||
      unit.category.toLowerCase().includes(normalizedQuery)
    );
  }).sort((a, b) => {
    if (sortBy === 'price') {
      return a.price - b.price;
    }
    if (sortBy === 'yield') {
      return b.dailyYield - a.dailyYield;
    }
    return Number(a.index) - Number(b.index);
  });

  const handleActivate = async () => {
    if (!selectedUnit || purchasing) {
      return;
    }
    setError(null);
    setPurchasing(true);
    try {
      await onPurchaseUnit(selectedUnit.id);
      setSelectedUnit(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lease deployment failed.');
    } finally {
      setPurchasing(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Dark Heavy Machinery Banner Header */}
      <section className="rounded-3xl overflow-hidden relative bg-[#0b111b] text-white border border-white/10 shadow-xl shadow-black/15">
        <ResilientImage
          src={ASSET_PATHS.crane}
          alt="DM Consunji, Inc. tower cranes and civil piling rigs"
          className="absolute inset-0 w-full h-full object-cover opacity-40"
        />
        <div
          className="absolute inset-0 bg-gradient-to-r from-[#0b111b] via-[#0b111b]/85 to-[#0b111b]/45"
          aria-hidden="true"
        />
        <div className="relative z-10 p-5 sm:p-7 flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div>
            <p className="font-mono-num text-xs text-[#f59e0b]">
              DM Consunji, Inc. · Fleet Procurement
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight mt-1 text-balance">
              Heavy Machinery Fleet
            </h1>
            <p className="mt-1.5 text-xs font-mono-num text-white/75 tabular-nums">
              8 Units · 30–45d Contracts · Available: ₱{user.availableBalance.toLocaleString()}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div
              className="flex items-center gap-1 p-1 rounded-xl bg-black/50 backdrop-blur-md border border-white/12"
              role="group"
              aria-label="Filter machinery units"
            >
              {(
                [
                  { id: 'all', label: 'All Units' },
                  { id: 'earthworks', label: 'Earthworks' },
                  { id: 'heavy', label: 'Mega Civil' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`min-h-[40px] px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    filter === tab.id
                      ? 'bg-[#d97706] text-[#0b111b]'
                      : 'text-white/75 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Search & Sort Control Bar */}
      <div className="rounded-2xl bg-white border border-black/[0.07] p-3 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-black/40 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by unit code (M1–M8), crane, excavator, or TBM..."
            aria-label="Search heavy machinery"
            className="h-11 w-full rounded-xl bg-[#f3f5f8] pl-10 pr-4 text-xs font-medium text-[#0b111b] placeholder:text-black/45 focus:outline-none focus:ring-2 focus:ring-[#d97706]"
          />
        </div>

        <div
          className="flex items-center gap-1 p-1 rounded-xl bg-[#f3f5f8] self-start sm:self-auto"
          role="group"
          aria-label="Sort machinery units"
        >
          {(
            [
              { id: 'default', label: 'Catalog' },
              { id: 'price', label: 'Lowest Cost' },
              { id: 'yield', label: 'Top Yield' },
            ] as const
          ).map((option) => (
            <button
              key={option.id}
              type="button"
              onClick={() => setSortBy(option.id)}
              className={`min-h-[38px] px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                sortBy === option.id
                  ? 'bg-[#0b111b] text-white'
                  : 'text-black/60 hover:text-[#0b111b]'
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      {/* Machinery Grid */}
      {filteredUnits.length === 0 ? (
        <div className="rounded-2xl bg-white border border-black/[0.07] p-10 text-center">
          <p className="text-sm font-semibold text-[#0b111b]">No matching machinery found</p>
          <p className="text-xs text-black/55 mt-1">Try clearing your search or category filter.</p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setFilter('all');
            }}
            className="mt-4 px-4 min-h-[40px] rounded-xl bg-[#0b111b] text-white text-xs font-semibold cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredUnits.map((unit) => {
            const activeCount = user.activeUnits.filter((a) => a.unitId === unit.id).length;
            const totalReturn = unit.dailyYield * unit.durationDays;
            const canAfford = user.availableBalance >= unit.price;
            return (
              <button
                key={unit.id}
                type="button"
                onClick={() => {
                  setError(null);
                  setRoiMultiplier(1);
                  setSelectedUnit(unit);
                }}
                className="group rounded-2xl bg-white border border-black/[0.07] hover:border-[#0b111b]/35 overflow-hidden text-left transition-all hover:-translate-y-0.5 flex flex-col cursor-pointer"
              >
                <div className="relative h-44 w-full overflow-hidden bg-[#0b111b]">
                  <ResilientImage
                    src={getMachineryImage(unit.imageKey)}
                    alt={`${unit.code} ${unit.category}`}
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                    fallbackLabel={unit.category}
                  />
                  <div
                    className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent"
                    aria-hidden="true"
                  />
                  <p className="absolute bottom-3 left-4 right-4 font-mono-num text-xs text-white/90 truncate">
                    {unit.index} · {unit.category}
                    {activeCount > 0 ? ` · ${activeCount} active` : ''}
                  </p>
                </div>

                <div className="p-4 w-full space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <h2 className="font-display text-base font-extrabold text-[#0b111b] truncate">
                        {unit.code} · {unit.name}
                      </h2>
                      <p className="font-mono-num text-xs text-black/50 mt-0.5">
                        {unit.capacityLabel} · {unit.durationDays}d term
                      </p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-black/35 group-hover:translate-x-0.5 transition-transform shrink-0" />
                  </div>

                  <div className="pt-3 border-t border-black/[0.06] grid grid-cols-3 gap-2">
                    <div>
                      <p className="text-[11px] text-black/50">Lease Cost</p>
                      <p className="font-mono-num text-sm font-bold text-[#0b111b] tabular-nums">
                        ₱{unit.price.toLocaleString()}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-black/50">Daily Yield</p>
                      <p className="font-mono-num text-sm font-bold text-[#0f766e] tabular-nums">
                        +₱{unit.dailyYield.toLocaleString()}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-[11px] text-black/50">Total Return</p>
                      <p className="font-mono-num text-sm font-bold text-[#0b111b] tabular-nums">
                        ₱{totalReturn.toLocaleString()}
                      </p>
                    </div>
                  </div>

                  <p className="text-xs font-medium text-black/60 pt-1">
                    {canAfford ? (
                      <span className="text-[#0f766e] font-semibold">Ready to buy with wallet</span>
                    ) : (
                      <span>
                        Need ₱{(unit.price - user.availableBalance).toLocaleString()} more to buy
                      </span>
                    )}
                    <span aria-hidden="true"> · </span>
                    <span>+1 Peso spin</span>
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Equipment Lease Modal with ROI Estimator */}
      {selectedUnit && (
        <div
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="unit-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setSelectedUnit(null);
            }
          }}
        >
          <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-white text-[#0b111b] overflow-hidden shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="relative h-44 bg-[#0b111b]">
              <ResilientImage
                src={getMachineryImage(selectedUnit.imageKey)}
                alt={selectedUnit.name}
                className="w-full h-full object-cover"
              />
              <div
                className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent"
                aria-hidden="true"
              />
              <button
                type="button"
                onClick={() => setSelectedUnit(null)}
                aria-label="Close"
                className="absolute top-3 right-3 w-11 h-11 rounded-full bg-black/60 hover:bg-black/80 text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
              <div className="absolute bottom-4 left-5 right-5 text-white">
                <p className="font-mono-num text-xs text-[#f59e0b]">
                  {selectedUnit.index} · {selectedUnit.category}
                </p>
                <h3 id="unit-modal-title" className="font-display text-xl font-extrabold mt-1">
                  {selectedUnit.code} — {selectedUnit.name}
                </h3>
              </div>
            </div>

            <div className="p-5 space-y-4">
              <p className="text-xs text-black/70 leading-relaxed">{selectedUnit.description}</p>

              {/* Interactive ROI Projection Estimator */}
              <div className="rounded-2xl bg-[#f3f5f8] p-3.5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#0b111b]">
                    Contract Yield Projection
                  </span>
                  <div className="flex items-center gap-1 p-0.5 rounded-lg bg-white border border-black/[0.06]">
                    {([1, 2, 3] as const).map((mult) => (
                      <button
                        key={mult}
                        type="button"
                        onClick={() => setRoiMultiplier(mult)}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-mono-num font-bold cursor-pointer ${
                          roiMultiplier === mult
                            ? 'bg-[#0b111b] text-white'
                            : 'text-black/60 hover:text-[#0b111b]'
                        }`}
                      >
                        {mult}x
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-3 divide-x divide-black/[0.08]">
                  <div className="pr-2">
                    <p className="text-[11px] text-black/55">Capital</p>
                    <p className="font-mono-num text-sm font-bold mt-1 tabular-nums">
                      ₱{(selectedUnit.price * roiMultiplier).toLocaleString()}
                    </p>
                  </div>
                  <div className="px-2">
                    <p className="text-[11px] text-black/55">Daily Yield</p>
                    <p className="font-mono-num text-sm font-bold text-[#0f766e] mt-1 tabular-nums">
                      +₱{(selectedUnit.dailyYield * roiMultiplier).toLocaleString()}
                    </p>
                  </div>
                  <div className="pl-2">
                    <p className="text-[11px] text-black/55">Total ({selectedUnit.durationDays}d)</p>
                    <p className="font-mono-num text-sm font-bold mt-1 tabular-nums">
                      ₱
                      {(
                        selectedUnit.dailyYield *
                        selectedUnit.durationDays *
                        roiMultiplier
                      ).toLocaleString()}
                    </p>
                  </div>
                </div>
              </div>

              <div className="border-t border-b border-black/[0.08] py-3 flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-2 text-black/65">
                  <Wallet className="w-4 h-4 text-[#b45309]" />
                  <span>Available Balance</span>
                </span>
                <span className="font-mono-num font-bold tabular-nums">
                  ₱{user.availableBalance.toLocaleString()}
                </span>
              </div>

              <div className="flex items-center gap-2 text-xs text-black/65">
                <ShieldCheck className="w-4 h-4 text-[#b45309] shrink-0" />
                <span>Unlocks +1 Works Vault Peso Spin upon machinery purchase</span>
              </div>

              {error && (
                <div className="rounded-xl bg-red-500/10 border border-red-500/25 px-3.5 py-2.5 text-xs text-red-700">
                  {error}
                </div>
              )}

              {user.availableBalance < selectedUnit.price ? (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedUnit(null);
                    onOpenDeposit();
                  }}
                  className="w-full h-12 rounded-xl bg-[#d97706] hover:bg-[#f59e0b] text-[#0b111b] font-display font-bold text-sm cursor-pointer"
                >
                  Deposit ₱{(selectedUnit.price - user.availableBalance).toLocaleString()} to Buy
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleActivate}
                  disabled={purchasing}
                  className="w-full h-12 rounded-xl bg-[#0b111b] hover:bg-[#172133] disabled:opacity-60 text-white font-display font-semibold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Hammer className="w-4 h-4 text-[#f59e0b]" />
                  <span>
                    {purchasing
                      ? 'Mobilizing Machinery...'
                      : `Buy ${selectedUnit.code} · ₱${selectedUnit.price.toLocaleString()}`}
                  </span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
