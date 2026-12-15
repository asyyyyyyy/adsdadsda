import { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { Hammer, Home, LogOut, ShieldCheck, UserRound, Users } from 'lucide-react';
import {
  claimDailyYield,
  claimTeamNode,
  depositFunds,
  fetchSession,
  logoutAccount,
  markNotificationsRead,
  performCheckIn,
  purchaseEnergyUnit,
  redeemGiftCode,
  spinEnergyWheel,
  updateUserProfile,
  withdrawFunds,
} from './lib/api.ts';
import type { PayoutChannel, UserAccount } from './types.ts';
import { AuthViews } from './components/AuthViews.tsx';
import { BootLoader } from './components/BootLoader.tsx';
import { HomeView } from './components/HomeView.tsx';
import { ProductsView } from './components/ProductsView.tsx';
import { TeamView } from './components/TeamView.tsx';
import { ProfileView } from './components/ProfileView.tsx';
import { Modals } from './components/Modals.tsx';
import type { ActiveModalType } from './components/Modals.tsx';

const LazyOwnerView = lazy(() =>
  import('./components/OwnerView.tsx').then((m) => ({ default: m.OwnerView }))
);

type AppTab = 'home' | 'products' | 'team' | 'profile' | 'operations';

function getInitialRoute(): {
  authMode: 'login' | 'register';
  tab: AppTab;
  inviteCode: string;
} {
  if (typeof window === 'undefined') {
    return { authMode: 'login', tab: 'home', inviteCode: '' };
  }
  const path = window.location.pathname;
  const params = new URLSearchParams(window.location.search);
  const code = params.get('code')?.toUpperCase() ?? '';
  if (path === '/register') {
    return { authMode: 'register', tab: 'home', inviteCode: code };
  }
  if (path === '/products') {
    return { authMode: 'login', tab: 'products', inviteCode: code };
  }
  if (path === '/team') {
    return { authMode: 'login', tab: 'team', inviteCode: code };
  }
  if (path === '/profile') {
    return { authMode: 'login', tab: 'profile', inviteCode: code };
  }
  return { authMode: 'login', tab: 'home', inviteCode: code };
}

export default function App() {
  const initial = getInitialRoute();
  const [user, setUser] = useState<UserAccount | null>(null);
  const [booting, setBooting] = useState(true);
  const [authMode, setAuthMode] = useState<'login' | 'register'>(initial.authMode);
  const [activeTab, setActiveTab] = useState<AppTab>(initial.tab);
  const [activeModal, setActiveModal] = useState<ActiveModalType>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    setTimeout(() => {
      setToast((curr) => (curr === message ? null : curr));
    }, 3000);
  }, []);

  const syncUrl = useCallback((nextPath: string) => {
    if (typeof window !== 'undefined' && window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const minAnimationMs = reducedMotion ? 0 : 1150;
    const minDelay = new Promise<void>((resolve) => {
      window.setTimeout(resolve, minAnimationMs);
    });

    const sessionCheck = fetchSession()
      .then((res) => {
        if (active) {
          setUser(res.user);
          if (res.user.isOwner) {
            setActiveTab('operations');
          }
        }
      })
      .catch(() => {
        if (active) {
          setUser(null);
        }
      });

    Promise.all([sessionCheck, minDelay]).finally(() => {
      if (active) {
        setBooting(false);
      }
    });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const onPopState = () => {
      const path = window.location.pathname;
      if (path === '/register') {
        setAuthMode('register');
      } else if (path === '/login') {
        setAuthMode('login');
      } else if (path === '/products') {
        setActiveTab('products');
      } else if (path === '/team') {
        setActiveTab('team');
      } else if (path === '/profile') {
        setActiveTab('profile');
      } else {
        setActiveTab('home');
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const handleNavigateTab = (tab: AppTab) => {
    setActiveTab(tab);
    syncUrl(tab === 'home' ? '/home' : tab === 'operations' ? '/home' : `/${tab}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSwitchAuthMode = (mode: 'login' | 'register') => {
    setAuthMode(mode);
    syncUrl(`/${mode}`);
  };

  const handleAuthenticated = (authedUser: UserAccount) => {
    setUser(authedUser);
    setActiveTab(authedUser.isOwner ? 'operations' : 'home');
    syncUrl('/home');
  };

  const handleSignOut = async () => {
    await logoutAccount();
    setUser(null);
    setActiveModal(null);
    setAuthMode('login');
    syncUrl('/login');
  };

  const isOwner = Boolean(user?.isOwner);

  const navItems: { id: AppTab; label: string; icon: typeof Home }[] = user
    ? isOwner
      ? [{ id: 'operations', label: 'Operations', icon: ShieldCheck }]
      : [
          { id: 'home', label: 'Site', icon: Home },
          { id: 'products', label: 'Machinery', icon: Hammer },
          { id: 'team', label: 'Crew', icon: Users },
          { id: 'profile', label: 'Contractor', icon: UserRound },
        ]
    : [];

  const effectiveTab: AppTab = isOwner ? 'operations' : activeTab;
  const currentTabTitle = navItems.find((item) => item.id === effectiveTab)?.label ?? 'Site';

  return (
    <MotionConfig reducedMotion="user">
      <AnimatePresence>{booting && <BootLoader />}</AnimatePresence>

      {!booting && !user ? (
        <motion.div
          key="auth-shell"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
        >
          <AuthViews
            mode={authMode}
            initialInviteCode={initial.inviteCode}
            onSwitchMode={handleSwitchAuthMode}
            onAuthenticated={handleAuthenticated}
          />
        </motion.div>
      ) : !booting && user ? (
        <div
          className={`min-h-screen bg-[#f3f5f8] bg-light-grid text-[#0b111b] ${
            isOwner ? 'pb-10 lg:pb-14' : 'pb-24 lg:pb-14'
          }`}
        >
        {/* Desktop Top Bar */}
        <header className="hidden lg:block sticky top-0 z-30 bg-[#f3f5f8]/90 backdrop-blur-xl border-b border-black/[0.07]">
          <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
            <button
              type="button"
              onClick={() => handleNavigateTab(isOwner ? 'operations' : 'home')}
              className="font-display text-lg font-extrabold tracking-tight text-[#0b111b] whitespace-nowrap shrink-0 cursor-pointer"
            >
              DM Consunji, Inc.
            </button>

            <nav className="flex items-center gap-8 text-sm font-medium text-black/60" aria-label="Primary">
              {navItems.map((item) => {
                const active = effectiveTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavigateTab(item.id)}
                    className={`relative py-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      active
                        ? 'text-[#0b111b] font-semibold'
                        : 'hover:text-[#0b111b]'
                    }`}
                  >
                    <span>{item.label}</span>
                    {active && (
                      <motion.span
                        layoutId="desktop-nav-underline"
                        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                        className="absolute left-0 right-0 -bottom-[1px] h-0.5 bg-[#d97706] rounded-full"
                      />
                    )}
                  </button>
                );
              })}
            </nav>

            {isOwner ? (
              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="px-4 py-2 min-h-[40px] rounded-xl bg-[#0b111b] hover:bg-[#172133] text-white text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                <LogOut className="w-3.5 h-3.5 text-[#f59e0b]" />
                <span>Sign Out</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setActiveModal('deposit')}
                className="px-4 py-2 min-h-[40px] rounded-xl bg-[#0b111b] hover:bg-[#172133] text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                Deposit
              </button>
            )}
          </div>
        </header>

        {/* Mobile Compact Sticky Header (52px) */}
        <header className="lg:hidden sticky top-0 z-30 h-[52px] bg-[#f3f5f8]/95 backdrop-blur-xl border-b border-black/[0.07] px-4 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => handleNavigateTab(isOwner ? 'operations' : 'home')}
            className="font-display text-sm font-extrabold tracking-tight text-[#0b111b] whitespace-nowrap shrink-0 cursor-pointer"
          >
            DM Consunji, Inc.
          </button>

          <span className="text-sm font-semibold text-black/65 truncate">{currentTabTitle}</span>

          {isOwner ? (
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="px-3.5 min-h-[38px] rounded-xl bg-[#0b111b] hover:bg-[#172133] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5 text-[#f59e0b]" />
              <span>Sign Out</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setActiveModal('deposit')}
              className="px-3.5 min-h-[38px] rounded-xl bg-[#0b111b] hover:bg-[#172133] text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
            >
              Deposit
            </button>
          )}
        </header>

        {/* Main Responsive Content Container */}
        <main className="max-w-lg lg:max-w-7xl mx-auto px-4 sm:px-6 pt-5 sm:pt-7">
          <AnimatePresence mode="wait">
            <motion.div
              key={effectiveTab}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            >
              {effectiveTab === 'home' && !isOwner && (
                <HomeView
                  user={user}
                  onOpenDeposit={() => setActiveModal('deposit')}
                  onOpenWithdraw={() => setActiveModal('withdraw')}
                  onOpenLedger={() => setActiveModal('ledger')}
                  onOpenWheel={() => setActiveModal('wheel')}
                  onOpenSupport={() => setActiveModal('support')}
                  onOpenNotifications={() => setActiveModal('notifications')}
                  onCheckIn={async () => {
                    try {
                      const res = await performCheckIn();
                      setUser(res.user);
                      showToast(`Shift check-in complete: +₱${res.reward}`);
                    } catch (err) {
                      showToast(err instanceof Error ? err.message : 'Check-in failed');
                    }
                  }}
                  onClaimYield={async () => {
                    try {
                      const res = await claimDailyYield();
                      setUser(res.user);
                      showToast(`Settled ₱${res.claimed.toLocaleString()} to Available Balance`);
                    } catch (err) {
                      showToast(err instanceof Error ? err.message : 'Claim failed');
                    }
                  }}
                  onNavigateTab={handleNavigateTab}
                />
              )}

              {effectiveTab === 'products' && !isOwner && (
                <ProductsView
                  user={user}
                  onOpenDeposit={() => setActiveModal('deposit')}
                  onPurchaseUnit={async (unitId) => {
                    const res = await purchaseEnergyUnit(unitId);
                    setUser(res.user);
                    showToast(`Bought ${res.unit.code} (+1 Works Vault Peso spin earned)`);
                  }}
                />
              )}

              {effectiveTab === 'team' && !isOwner && (
                <TeamView
                  user={user}
                  onClaimNode={async (node) => {
                    const res = await claimTeamNode(node);
                    setUser(res.user);
                    showToast(`Tier 0${node} bonus claimed: +₱${res.reward.toLocaleString()}`);
                  }}
                />
              )}

              {effectiveTab === 'profile' && !isOwner && (
                <ProfileView
                  user={user}
                  onOpenLedger={() => setActiveModal('ledger')}
                  onOpenPayoutAccount={() => setActiveModal('payout')}
                  onOpenEditProfile={() => setActiveModal('editProfile')}
                  onOpenAssets={() => setActiveModal('assets')}
                  onOpenWheel={() => setActiveModal('wheel')}
                  onOpenGiftCode={() => setActiveModal('giftCode')}
                  onSignOut={handleSignOut}
                />
              )}

              {effectiveTab === 'operations' && isOwner && (
                <Suspense
                  fallback={
                    <div className="rounded-2xl bg-white border border-black/[0.07] p-8 text-center text-xs text-black/60">
                      Loading site operations...
                    </div>
                  }
                >
                  <LazyOwnerView onShowToast={showToast} />
                </Suspense>
              )}
            </motion.div>
          </AnimatePresence>
        </main>

        {/* Mobile Fixed Bottom Tab Bar (64px) — Contractors only */}
        {!isOwner && (
          <nav
            aria-label="Mobile Navigation"
            className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-white/95 backdrop-blur-xl border-t border-black/[0.08]"
          >
            <div className="max-w-lg mx-auto h-full grid grid-cols-4 items-center px-2">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = effectiveTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavigateTab(item.id)}
                    className={`h-full min-h-[44px] flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                      active ? 'text-[#b45309]' : 'text-black/55 hover:text-[#0b111b]'
                    }`}
                  >
                    <Icon className="w-5 h-5 shrink-0" />
                    <span className="text-[11px] font-semibold leading-none whitespace-nowrap">
                      {item.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </nav>
        )}

        <AnimatePresence>
          {toast && (
            <motion.div
              role="status"
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              className="fixed top-16 lg:top-20 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-[#0b111b] text-white text-xs font-semibold shadow-xl border border-white/15 whitespace-nowrap"
            >
              {toast}
            </motion.div>
          )}
        </AnimatePresence>

        {!isOwner && (
          <Modals
            modal={activeModal}
            user={user}
            onClose={() => setActiveModal(null)}
            onDeposit={async (amount: number, channel: PayoutChannel, referenceNumber?: string) => {
              const res = await depositFunds(amount, channel, referenceNumber);
              setUser(res.user);
              showToast(
                `${channel} deposit of ₱${amount.toLocaleString()} submitted for verification`
              );
            }}
            onWithdraw={async (amount: number) => {
              const res = await withdrawFunds(amount);
              setUser(res.user);
              showToast(
                `Withdrawal of ₱${amount.toLocaleString()} submitted for verification`
              );
            }}
            onSpinWheel={async () => {
              const res = await spinEnergyWheel();
              setUser(res.user);
              return { prizeIndex: res.prizeIndex, amount: res.amount };
            }}
            onUpdateProfile={async (payload) => {
              const res = await updateUserProfile(payload);
              setUser(res.user);
              showToast('Contractor settings saved');
            }}
            onRedeemGiftCode={async (code: string) => {
              const res = await redeemGiftCode(code);
              setUser(res.user);
              return res.amount;
            }}
            onMarkNotificationsRead={async () => {
              const res = await markNotificationsRead();
              setUser(res.user);
            }}
            onNavigateProducts={() => handleNavigateTab('products')}
            onNavigateTeam={() => handleNavigateTab('team')}
          />
        )}
        </div>
      ) : null}
    </MotionConfig>
  );
}
