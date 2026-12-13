import { useCallback, useEffect, useState } from 'react';
import { ActionModals, ActiveModal } from './components/ActionModals';
import { LayoutShell } from './components/LayoutShell';
import { AuthView } from './components/views/AuthView';
import { HomeView } from './components/views/HomeView';
import { InvitesView } from './components/views/InvitesView';
import { OwnerPortalView } from './components/views/OwnerPortalView';
import { ProductsView } from './components/views/ProductsView';
import { WalletView } from './components/views/WalletView';
import { HASH_ROUTE_MAP, OWNER_ACCOUNT, ROUTE_HASH_MAP } from './data/portfolioData';
import { usePortfolioStore } from './hooks/usePortfolioStore';
import { AuthRoute, DashboardRoute } from './types/dashboard';

const PENDING_INVITE_KEY = 'narra_pending_invite';

function isOwnerHash(): boolean {
  const hash = window.location.hash.toLowerCase();
  const params = new URLSearchParams(window.location.search);
  return hash === '#owner' || hash.startsWith('#owner/') || params.get('portal') === 'owner';
}

function parseInviteContext(): { isRegisterUrl: boolean; inviteCode: string } {
  const searchParams = new URLSearchParams(window.location.search);
  const queryInvite = (searchParams.get('i') || searchParams.get('invite') || '').trim().toUpperCase();

  const hash = window.location.hash;
  let hashInvite = '';
  if (hash.startsWith('#r=')) {
    hashInvite = hash.slice(3).split('&')[0].trim().toUpperCase();
  } else if (hash.includes('?')) {
    const queryPart = hash.split('?')[1] || '';
    const hashParams = new URLSearchParams(queryPart);
    hashInvite = (hashParams.get('i') || hashParams.get('invite') || '').trim().toUpperCase();
  } else if (hash.toLowerCase().includes('invite=') || hash.toLowerCase().includes('i=')) {
    const raw = hash.replace(/^#\/?/, '');
    const hashParams = new URLSearchParams(raw);
    hashInvite = (hashParams.get('i') || hashParams.get('invite') || '').trim().toUpperCase();
  }

  const detectedInvite = hashInvite || queryInvite;
  if (detectedInvite) {
    try {
      sessionStorage.setItem(PENDING_INVITE_KEY, detectedInvite);
    } catch {
      // Ignore storage errors
    }
    return { isRegisterUrl: true, inviteCode: detectedInvite };
  }

  if (hash.startsWith('#register')) {
    let savedInvite = '';
    try {
      savedInvite = sessionStorage.getItem(PENDING_INVITE_KEY) || '';
    } catch {
      // Ignore storage errors
    }
    return { isRegisterUrl: true, inviteCode: savedInvite };
  }

  return { isRegisterUrl: false, inviteCode: '' };
}

function getDashboardRouteFromHash(): DashboardRoute {
  return HASH_ROUTE_MAP[window.location.hash] ?? 'home';
}

export default function App() {
  const {
    theme,
    currentUser,
    isOwner,
    ownerWithdrawalQueue,
    promoterAccounts,
    nowMs,
    enrichedOwned,
    totalProductIncome,
    commissionTiers,
    inviteSummary,
    registerAccount,
    loginAccount,
    loginOwner,
    logoutAccount,
    buyProduct,
    depositFunds,
    withdrawFunds,
    reviewWithdrawal,
    claimCheckIn,
    redeemGiftCode,
    simulateFriendInvite,
    updateWithdrawalAccount,
    toggleTheme,
  } = usePortfolioStore();

  const initialInvite = parseInviteContext();
  const [ownerPortalMode, setOwnerPortalMode] = useState<boolean>(() => isOwnerHash());
  const [authMode, setAuthMode] = useState<AuthRoute>(
    initialInvite.isRegisterUrl ? 'register' : 'login'
  );
  const [prefilledInvite, setPrefilledInvite] = useState<string>(initialInvite.inviteCode);
  const [forceRegisterFromLink, setForceRegisterFromLink] = useState<boolean>(
    initialInvite.isRegisterUrl && Boolean(initialInvite.inviteCode)
  );

  const [activeRoute, setActiveRoute] = useState<DashboardRoute>(getDashboardRouteFromHash);
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);
  const [toast, setToast] = useState<{ message: string; isError: boolean } | null>(null);

  useEffect(() => {
    const syncFromUrl = () => {
      if (isOwnerHash()) {
        setOwnerPortalMode(true);
        setForceRegisterFromLink(false);
        return;
      }

      const ctx = parseInviteContext();
      if (ctx.isRegisterUrl) {
        setOwnerPortalMode(false);
        setAuthMode('register');
        if (ctx.inviteCode) {
          setPrefilledInvite(ctx.inviteCode);
          setForceRegisterFromLink(true);
        }
        return;
      }

      if (window.location.hash === '#login') {
        setOwnerPortalMode(false);
        setAuthMode('login');
        setForceRegisterFromLink(false);
        return;
      }

      if (HASH_ROUTE_MAP[window.location.hash]) {
        setOwnerPortalMode(false);
        setActiveRoute(HASH_ROUTE_MAP[window.location.hash]);
      }
    };

    syncFromUrl();
    window.addEventListener('hashchange', syncFromUrl);
    return () => window.removeEventListener('hashchange', syncFromUrl);
  }, []);

  useEffect(() => {
    if (
      !currentUser &&
      !ownerPortalMode &&
      !forceRegisterFromLink &&
      window.location.hash !== '#register' &&
      !window.location.hash.startsWith('#register?') &&
      !window.location.hash.startsWith('#r=')
    ) {
      if (window.location.hash !== '#login') {
        window.history.replaceState(null, '', '#login');
      }
    }
  }, [currentUser, ownerPortalMode, forceRegisterFromLink]);

  const handleNavigate = useCallback((route: DashboardRoute) => {
    const targetHash = ROUTE_HASH_MAP[route];
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
    setActiveRoute(route);
  }, []);

  const notify = useCallback((message: string, isError = false) => {
    setToast({ message, isError });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3400);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const handleBuyProduct = (productId: string) => {
    const res = buyProduct(productId);
    notify(res.message, !res.ok);
    if (res.needsDeposit) {
      setActiveModal('deposit');
    }
  };

  const handleSwitchAuthMode = (mode: AuthRoute) => {
    setAuthMode(mode);
    setForceRegisterFromLink(false);
    if (mode === 'register') {
      window.location.hash = prefilledInvite ? `#register?invite=${prefilledInvite}` : '#register';
    } else {
      window.location.hash = '#login';
    }
  };

  const handleOpenOwnerPortal = () => {
    setOwnerPortalMode(true);
    setForceRegisterFromLink(false);
    window.location.hash = '#owner';
  };

  const handleGoToPromoterSite = () => {
    if (isOwner) {
      logoutAccount();
    }
    setOwnerPortalMode(false);
    setAuthMode('login');
    window.location.hash = '#login';
  };

  const handleLogin = (phone: string, password: string) => {
    const res = loginAccount(phone, password);
    if (res.ok) {
      setForceRegisterFromLink(false);
      if (phone.trim().replace(/\s+/g, '') === OWNER_ACCOUNT.phone) {
        setOwnerPortalMode(true);
        window.location.hash = '#owner';
      } else {
        setOwnerPortalMode(false);
        setActiveRoute('home');
        window.location.hash = ROUTE_HASH_MAP.home;
      }
    }
    return res;
  };

  const handleOwnerLogin = (phone: string, password: string) => {
    const res = loginOwner(phone, password);
    if (res.ok) {
      setOwnerPortalMode(true);
      setForceRegisterFromLink(false);
      window.location.hash = '#owner';
    }
    return res;
  };

  const handleRegister = (
    phone: string,
    password: string,
    confirmPassword: string,
    inviteCode?: string
  ) => {
    const res = registerAccount(phone, password, confirmPassword, inviteCode);
    if (res.ok) {
      try {
        sessionStorage.removeItem(PENDING_INVITE_KEY);
      } catch {
        // Ignore storage errors
      }
      setPrefilledInvite('');
      setForceRegisterFromLink(false);
      setOwnerPortalMode(false);
      setActiveRoute('home');
      window.location.hash = ROUTE_HASH_MAP.home;
    }
    return res;
  };

  const handleLogout = () => {
    const wasOwner = isOwner || ownerPortalMode;
    logoutAccount();
    setActiveModal(null);
    setForceRegisterFromLink(false);
    if (wasOwner) {
      setOwnerPortalMode(true);
      window.location.hash = '#owner';
      notify('Signed out of Owner Portal.');
    } else {
      setOwnerPortalMode(false);
      setAuthMode('login');
      window.location.hash = '#login';
      notify('You have logged out.');
    }
  };

  const showOwnerPortal = (ownerPortalMode || isOwner) && !forceRegisterFromLink;
  const showPromoterAuth = !currentUser || forceRegisterFromLink;

  return (
    <>
      {showOwnerPortal ? (
        <OwnerPortalView
          isOwnerAuthenticated={isOwner}
          ownerPhone={OWNER_ACCOUNT.phone}
          ownerInviteCode={OWNER_ACCOUNT.inviteCode}
          theme={theme}
          withdrawalQueue={ownerWithdrawalQueue}
          promoterAccounts={promoterAccounts}
          onToggleTheme={toggleTheme}
          onLoginOwner={handleOwnerLogin}
          onReviewWithdrawal={reviewWithdrawal}
          onLogout={handleLogout}
          onGoToPromoterSite={handleGoToPromoterSite}
          onNotify={notify}
        />
      ) : showPromoterAuth ? (
        <AuthView
          mode={authMode}
          prefilledInviteCode={prefilledInvite}
          theme={theme}
          onToggleTheme={toggleTheme}
          onSwitchMode={handleSwitchAuthMode}
          onOpenOwnerPortal={handleOpenOwnerPortal}
          onLogin={handleLogin}
          onRegister={handleRegister}
          onNotify={notify}
        />
      ) : (
        <>
          <LayoutShell
            activeRoute={activeRoute}
            onNavigate={handleNavigate}
            theme={theme}
            onToggleTheme={toggleTheme}
          >
            {activeRoute === 'home' && (
              <HomeView
                balance={currentUser.balance}
                transactions={currentUser.transactions}
                onBuyProduct={handleBuyProduct}
                onOpenModal={setActiveModal}
              />
            )}

            {activeRoute === 'products' && (
              <ProductsView
                ownedProducts={enrichedOwned}
                totalIncome={totalProductIncome}
                nowMs={nowMs}
                onNavigate={handleNavigate}
              />
            )}

            {activeRoute === 'invites' && (
              <InvitesView
                inviteCode={currentUser.inviteCode}
                commissionTiers={commissionTiers}
                successfulInvites={inviteSummary.successfulInvites}
                totalCommission={inviteSummary.totalCommission}
                onOpenModal={setActiveModal}
                onNotify={(msg) => notify(msg, false)}
              />
            )}

            {activeRoute === 'wallet' && (
              <WalletView
                balance={currentUser.balance}
                phone={currentUser.phone}
                checkedInToday={currentUser.checkedInToday}
                onClaimCheckIn={() => {
                  const res = claimCheckIn();
                  notify(res.message, !res.ok);
                }}
                onOpenModal={setActiveModal}
                onLogout={handleLogout}
              />
            )}
          </LayoutShell>

          <ActionModals
            modal={activeModal}
            onClose={() => setActiveModal(null)}
            balance={currentUser.balance}
            hasPurchasedPlan={currentUser.ownedProducts.length > 0}
            transactions={currentUser.transactions}
            teamMembers={currentUser.teamMembers}
            withdrawalAccount={currentUser.withdrawalAccount}
            onDeposit={depositFunds}
            onWithdraw={withdrawFunds}
            onRedeemGift={redeemGiftCode}
            onUpdateAccount={updateWithdrawalAccount}
            onSimulateInvite={simulateFriendInvite}
            onGoToPlans={() => {
              setActiveModal(null);
              handleNavigate('home');
            }}
            onNotify={notify}
          />
        </>
      )}

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-20 md:bottom-6 right-4 sm:right-6 z-50 rounded-xl border px-4 py-3 text-xs font-semibold shadow-lg ${
            toast.isError
              ? 'border-red-200 bg-red-50 text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-200'
              : 'border-emerald-800 bg-[#0B6B5C] text-white'
          }`}
        >
          {toast.message}
        </div>
      )}
    </>
  );
}
