import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  createNewUserAccount,
  generateRandomInviteCode,
  OWNER_ACCOUNT,
  PLAN_PRODUCTS,
  VALID_GIFT_CODES,
} from '../data/portfolioData';
import {
  AppStoreState,
  CommissionTier,
  OwnedProduct,
  PlanProduct,
  UserAccount,
  WalletTransaction,
  WithdrawalAccount,
} from '../types/dashboard';

const STORAGE_KEY = 'narra_auth_peso_v7';
export const PAYOUT_INTERVAL_MS = 24 * 60 * 60 * 1000;
export const WITHDRAWAL_FEE_PCT = 5;

export function todayDateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function nowLabel(ms = Date.now()): string {
  const now = new Date(ms);
  const month = now.toLocaleString('en-US', { month: 'short' });
  const day = String(now.getDate()).padStart(2, '0');
  const time = now.toLocaleString('en-US', { hour: 'numeric', minute: '2-digit' });
  return `${month} ${day} · ${time}`;
}

function processDuePayoutsForAccount(account: UserAccount, nowMs: number): UserAccount {
  let creditedTotal = 0;
  const newTxs: WalletTransaction[] = [];
  let changed = false;

  const updatedProducts = account.ownedProducts.map((item) => {
    if (item.daysElapsed >= item.totalDays || nowMs < item.nextPayoutAtMs) {
      return item;
    }

    const remaining = item.totalDays - item.daysElapsed;
    const dueCycles = Math.min(
      remaining,
      Math.floor((nowMs - item.nextPayoutAtMs) / PAYOUT_INTERVAL_MS) + 1
    );

    if (dueCycles <= 0) {
      return item;
    }

    changed = true;
    const payout = dueCycles * item.dailyIncome;
    creditedTotal += payout;

    const product = PLAN_PRODUCTS.find((p) => p.id === item.productId);
    newTxs.push({
      id: `TX-${Math.floor(4200 + Math.random() * 999)}`,
      timestamp: nowLabel(nowMs),
      type: 'Income',
      title: `Auto 24h Income · ${product ? product.tierLabel : 'Plan'}${dueCycles > 1 ? ` (${dueCycles}d)` : ''}`,
      method: 'Auto Credit',
      amount: payout,
      status: 'Completed',
    });

    return {
      ...item,
      daysElapsed: item.daysElapsed + dueCycles,
      earnedSoFar: item.earnedSoFar + payout,
      nextPayoutAtMs: item.nextPayoutAtMs + dueCycles * PAYOUT_INTERVAL_MS,
    };
  });

  if (!changed) return account;

  return {
    ...account,
    balance: account.balance + creditedTotal,
    ownedProducts: updatedProducts,
    transactions: [...newTxs, ...account.transactions],
  };
}

function loadStore(): AppStoreState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AppStoreState;
      if (parsed && Array.isArray(parsed.accounts)) {
        const now = Date.now();
        return {
          theme: parsed.theme === 'dark' ? 'dark' : 'light',
          currentUserId: parsed.currentUserId ?? null,
          accounts: parsed.accounts.map((acc) =>
            processDuePayoutsForAccount(
              {
                ...acc,
                ...(acc.id === OWNER_ACCOUNT.id
                  ? { phone: OWNER_ACCOUNT.phone, password: OWNER_ACCOUNT.password }
                  : {}),
                ownedProducts: (acc.ownedProducts ?? []).map((o) => ({
                  ...o,
                  purchasedAtMs: o.purchasedAtMs ?? now,
                  nextPayoutAtMs: o.nextPayoutAtMs ?? now + PAYOUT_INTERVAL_MS,
                })),
              },
              now
            )
          ),
        };
      }
    }
  } catch {
    // Fall back to empty store (first-time visitor lands on Login)
  }
  return {
    theme: 'light',
    currentUserId: null,
    accounts: [OWNER_ACCOUNT],
  };
}

export function usePortfolioStore() {
  const [store, setStore] = useState<AppStoreState>(loadStore);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    } catch {
      // Ignore storage quota errors
    }
  }, [store]);

  useEffect(() => {
    const root = document.documentElement;
    if (store.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [store.theme]);

  const currentUser = useMemo(
    () => store.accounts.find((a) => a.id === store.currentUserId) ?? null,
    [store.accounts, store.currentUserId]
  );

  // Tick every second when active account has ongoing 24h plans
  useEffect(() => {
    if (!currentUser) return;
    const hasActive = currentUser.ownedProducts.some((p) => p.daysElapsed < p.totalDays);
    if (!hasActive) return;

    const timer = window.setInterval(() => {
      const current = Date.now();
      setNowMs(current);
      setStore((prev) => ({
        ...prev,
        accounts: prev.accounts.map((acc) =>
          acc.id === prev.currentUserId ? processDuePayoutsForAccount(acc, current) : acc
        ),
      }));
    }, 1000);

    return () => window.clearInterval(timer);
  }, [currentUser]);

  const updateCurrentUser = useCallback((updater: (user: UserAccount) => UserAccount) => {
    setStore((prev) => ({
      ...prev,
      accounts: prev.accounts.map((acc) =>
        acc.id === prev.currentUserId ? updater(acc) : acc
      ),
    }));
  }, []);

  const registerAccount = useCallback(
    (
      rawPhone: string,
      password: string,
      confirmPassword: string,
      rawInviteCode?: string
    ): { ok: boolean; message: string; inviteCode?: string } => {
      const phone = rawPhone.trim();
      if (!phone || phone.length < 7) {
        return { ok: false, message: 'Enter a valid mobile number.' };
      }
      if (password.length < 6) {
        return { ok: false, message: 'Password must be at least 6 characters.' };
      }
      if (password !== confirmPassword) {
        return { ok: false, message: 'Passwords do not match.' };
      }

      const duplicate = store.accounts.some(
        (acc) => acc.phone.replace(/\s+/g, '') === phone.replace(/\s+/g, '')
      );
      if (duplicate) {
        return { ok: false, message: 'This mobile number is already registered. Please log in.' };
      }

      const existingCodes = new Set(store.accounts.map((a) => a.inviteCode));
      const refCode = rawInviteCode?.trim().toUpperCase() || '';
      if (!refCode) {
        return { ok: false, message: 'Invite code is required to register.' };
      }
      const inviterExists = store.accounts.some((a) => a.inviteCode === refCode);
      if (!inviterExists) {
        return { ok: false, message: 'Invalid invite code. Please use a valid invite link.' };
      }

      const newInviteCode = generateRandomInviteCode(existingCodes);
      const newUser = createNewUserAccount(phone, password, newInviteCode, refCode);

      setStore((prev) => {
        const byCode = new Map(prev.accounts.map((a) => [a.inviteCode, a]));
        const uplines = new Map<string, 1 | 2 | 3>();
        const l1 = byCode.get(refCode);
        if (l1) {
          uplines.set(l1.id, 1);
          const l2 = l1.referredByCode ? byCode.get(l1.referredByCode) : undefined;
          if (l2) {
            uplines.set(l2.id, 2);
            const l3 = l2.referredByCode ? byCode.get(l2.referredByCode) : undefined;
            if (l3) {
              uplines.set(l3.id, 3);
            }
          }
        }

        const updatedAccounts = prev.accounts.map((acc) => {
          const level = uplines.get(acc.id);
          if (level) {
            return {
              ...acc,
              teamMembers: [
                {
                  id: `TM-${Math.floor(200 + Math.random() * 799)}`,
                  name: phone,
                  level,
                  joinedAt: 'Today',
                  investedAmount: 0,
                  commissionEarned: 0,
                },
                ...acc.teamMembers,
              ],
            };
          }
          return acc;
        });

        return {
          ...prev,
          currentUserId: newUser.id,
          accounts: [...updatedAccounts, newUser],
        };
      });

      return {
        ok: true,
        inviteCode: newInviteCode,
        message: 'Account registered! You received a ₱20 welcome bonus.',
      };
    },
    [store.accounts]
  );

  const loginAccount = useCallback(
    (rawPhone: string, password: string): { ok: boolean; message: string } => {
      const phone = rawPhone.trim().replace(/\s+/g, '');
      const matched = store.accounts.find(
        (acc) => acc.phone.replace(/\s+/g, '') === phone && acc.password === password
      );
      if (!matched) {
        return { ok: false, message: 'Invalid mobile number or password.' };
      }
      setStore((prev) => ({
        ...prev,
        currentUserId: matched.id,
      }));
      return { ok: true, message: 'Logged in successfully.' };
    },
    [store.accounts]
  );

  const loginOwner = useCallback(
    (rawPhone: string, password: string): { ok: boolean; message: string } => {
      const phone = rawPhone.trim().replace(/\s+/g, '');
      const owner = store.accounts.find((acc) => acc.id === OWNER_ACCOUNT.id);
      if (!owner || owner.phone.replace(/\s+/g, '') !== phone || owner.password !== password) {
        return { ok: false, message: 'Invalid owner mobile number or password.' };
      }
      setStore((prev) => ({
        ...prev,
        currentUserId: owner.id,
      }));
      return { ok: true, message: 'Signed in to Owner Portal.' };
    },
    [store.accounts]
  );

  const logoutAccount = useCallback(() => {
    setStore((prev) => ({
      ...prev,
      currentUserId: null,
    }));
  }, []);

  const productMap = useMemo(() => {
    const m = new Map<string, PlanProduct>();
    PLAN_PRODUCTS.forEach((p) => m.set(p.id, p));
    return m;
  }, []);

  const enrichedOwned = useMemo(() => {
    if (!currentUser) return [];
    return currentUser.ownedProducts
      .map((owned) => {
        const product = productMap.get(owned.productId);
        if (!product) return null;
        return { ...owned, product };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
  }, [currentUser, productMap]);

  const totalProductIncome = useMemo(
    () => (currentUser ? currentUser.ownedProducts.reduce((sum, o) => sum + o.earnedSoFar, 0) : 0),
    [currentUser]
  );

  const commissionTiers: CommissionTier[] = useMemo(() => {
    const levels: { level: string; lvlNum: 1 | 2 | 3; rateLabel: string; ratePct: number }[] = [
      { level: 'Level 1', lvlNum: 1, rateLabel: '5%', ratePct: 5 },
      { level: 'Level 2', lvlNum: 2, rateLabel: '2%', ratePct: 2 },
      { level: 'Level 3', lvlNum: 3, rateLabel: '1%', ratePct: 1 },
    ];
    return levels.map((l) => {
      const members = currentUser
        ? currentUser.teamMembers.filter((m) => m.level === l.lvlNum)
        : [];
      return {
        level: l.level,
        rateLabel: l.rateLabel,
        ratePct: l.ratePct,
        invitedUsers: members.length,
        commissionEarned: members.reduce((s, m) => s + m.commissionEarned, 0),
      };
    });
  }, [currentUser]);

  const inviteSummary = useMemo(() => {
    if (!currentUser) return { successfulInvites: 0, totalCommission: 0 };
    return {
      successfulInvites: currentUser.teamMembers.length,
      totalCommission: currentUser.teamMembers.reduce((s, m) => s + m.commissionEarned, 0),
    };
  }, [currentUser]);

  const buyProduct = useCallback(
    (productId: string): { ok: boolean; message: string; needsDeposit?: boolean } => {
      if (!currentUser) return { ok: false, message: 'Please log in first.' };
      const product = productMap.get(productId);
      if (!product) return { ok: false, message: 'Product not found.' };
      if (currentUser.balance < product.price) {
        const diff = product.price - currentUser.balance;
        return {
          ok: false,
          needsDeposit: true,
          message: `Insufficient balance. Deposit ₱${diff.toLocaleString('en-US')} more to buy ${product.tierLabel}.`,
        };
      }

      const purchasedAtMs = Date.now();
      setNowMs(purchasedAtMs);

      setStore((prev) => {
        const buyer = prev.accounts.find((a) => a.id === prev.currentUserId);
        if (!buyer) return prev;
        const owned: OwnedProduct = {
          instanceId: `OWN-${Date.now().toString().slice(-5)}-${Math.floor(Math.random() * 90 + 10)}`,
          productId: product.id,
          purchasedAt: nowLabel(purchasedAtMs),
          purchasedAtMs,
          nextPayoutAtMs: purchasedAtMs + PAYOUT_INTERVAL_MS,
          daysElapsed: 0,
          totalDays: product.durationDays,
          dailyIncome: product.dailyIncome,
          earnedSoFar: 0,
        };
        const tx: WalletTransaction = {
          id: `TX-${Math.floor(4200 + Math.random() * 999)}`,
          timestamp: nowLabel(purchasedAtMs),
          type: 'Purchase',
          title: `Purchased ${product.tierLabel} · ${product.name}`,
          method: 'Wallet Balance',
          amount: product.price,
          status: 'Completed',
        };
        const byCode = new Map(prev.accounts.map((a) => [a.inviteCode, a]));
        const uplines = new Map<string, { level: 1 | 2 | 3; pct: number }>();
        const l1 = buyer.referredByCode ? byCode.get(buyer.referredByCode) : undefined;
        if (l1) {
          uplines.set(l1.id, { level: 1, pct: 5 });
          const l2 = l1.referredByCode ? byCode.get(l1.referredByCode) : undefined;
          if (l2) {
            uplines.set(l2.id, { level: 2, pct: 2 });
            const l3 = l2.referredByCode ? byCode.get(l2.referredByCode) : undefined;
            if (l3) {
              uplines.set(l3.id, { level: 3, pct: 1 });
            }
          }
        }

        return {
          ...prev,
          accounts: prev.accounts.map((acc) => {
            if (acc.id === buyer.id) {
              return {
                ...acc,
                balance: acc.balance - product.price,
                ownedProducts: [owned, ...acc.ownedProducts],
                transactions: [tx, ...acc.transactions],
              };
            }
            const upline = uplines.get(acc.id);
            if (upline) {
              const comm = Math.round((product.price * upline.pct) / 100);
              const commTx: WalletTransaction = {
                id: `TX-${Math.floor(4200 + Math.random() * 999)}`,
                timestamp: nowLabel(purchasedAtMs),
                type: 'Bonus',
                title: `Level ${upline.level} Commission (${buyer.phone})`,
                method: `Invite ${upline.pct}%`,
                amount: comm,
                status: 'Completed',
              };
              const hasMember = acc.teamMembers.some((m) => m.name === buyer.phone);
              return {
                ...acc,
                balance: acc.balance + comm,
                teamMembers: hasMember
                  ? acc.teamMembers.map((m) =>
                      m.name === buyer.phone
                        ? {
                            ...m,
                            investedAmount: m.investedAmount + product.price,
                            commissionEarned: m.commissionEarned + comm,
                          }
                        : m
                    )
                  : [
                      {
                        id: `TM-${Math.floor(200 + Math.random() * 799)}`,
                        name: buyer.phone,
                        level: upline.level,
                        joinedAt: 'Today',
                        investedAmount: product.price,
                        commissionEarned: comm,
                      },
                      ...acc.teamMembers,
                    ],
                transactions: [commTx, ...acc.transactions],
              };
            }
            return acc;
          }),
        };
      });

      return {
        ok: true,
        message: `${product.tierLabel} activated! First ₱${product.dailyIncome.toLocaleString('en-US')} auto-collects in 24 hours.`,
      };
    },
    [currentUser, productMap]
  );

  const depositFunds = useCallback(
    (amount: number, method: string): { ok: boolean; message: string } => {
      if (!currentUser) return { ok: false, message: 'Please log in first.' };
      if (!Number.isFinite(amount) || amount < 200) {
        return { ok: false, message: 'Minimum deposit is ₱200.' };
      }
      updateCurrentUser((prev) => {
        const tx: WalletTransaction = {
          id: `TX-${Math.floor(4200 + Math.random() * 999)}`,
          timestamp: nowLabel(),
          type: 'Deposit',
          title: `Deposit via ${method}`,
          method,
          amount,
          status: 'Completed',
        };
        return {
          ...prev,
          balance: prev.balance + amount,
          transactions: [tx, ...prev.transactions],
        };
      });
      return { ok: true, message: `Deposited ₱${amount.toLocaleString('en-US')} into your Wallet.` };
    },
    [currentUser, updateCurrentUser]
  );

  const withdrawFunds = useCallback(
    (amount: number): { ok: boolean; message: string } => {
      if (!currentUser) return { ok: false, message: 'Please log in first.' };
      if (currentUser.ownedProducts.length === 0) {
        return { ok: false, message: 'Please buy a plan first before withdrawing.' };
      }
      if (!currentUser.withdrawalAccount) {
        return { ok: false, message: 'Please set up your GCash or Maya account first.' };
      }
      const todayKey = todayDateKey();
      if (currentUser.lastWithdrawDate === todayKey) {
        return { ok: false, message: 'You can only submit one withdrawal per day. Please try again tomorrow.' };
      }
      if (!Number.isFinite(amount) || amount < 150) {
        return { ok: false, message: 'Minimum withdrawal is ₱150.' };
      }
      if (amount > currentUser.balance) {
        return { ok: false, message: 'Withdrawal amount exceeds your available balance.' };
      }
      const acct = currentUser.withdrawalAccount;
      const fee = Math.round((amount * WITHDRAWAL_FEE_PCT) / 100);
      const netAmount = Math.max(0, amount - fee);
      updateCurrentUser((prev) => {
        if (!prev.withdrawalAccount) return prev;
        const masked = prev.withdrawalAccount.accountNumber.slice(-4);
        const tx: WalletTransaction = {
          id: `TX-${Math.floor(4200 + Math.random() * 999)}`,
          timestamp: nowLabel(),
          type: 'Withdraw',
          title: `Withdraw to ${prev.withdrawalAccount.provider} · ${masked} (Net ₱${netAmount.toLocaleString('en-US')}, 5% fee)`,
          method: `${prev.withdrawalAccount.provider} · ${masked}`,
          amount,
          feeAmount: fee,
          netAmount,
          payoutTo: { ...prev.withdrawalAccount },
          status: 'Processing',
        };
        return {
          ...prev,
          balance: prev.balance - amount,
          lastWithdrawDate: todayKey,
          transactions: [tx, ...prev.transactions],
        };
      });
      return {
        ok: true,
        message: `Withdrawal submitted (Processing): ₱${amount.toLocaleString('en-US')} (₱${netAmount.toLocaleString('en-US')} net) to ${acct.provider}.`,
      };
    },
    [currentUser, updateCurrentUser]
  );

  const isOwner = currentUser?.id === OWNER_ACCOUNT.id;

  const ownerWithdrawalQueue = useMemo(() => {
    if (!isOwner) return [];
    const items: {
      userId: string;
      userPhone: string;
      txId: string;
      timestamp: string;
      amount: number;
      feeAmount: number;
      netAmount: number;
      payoutTo: WithdrawalAccount | null;
      title: string;
      status: WalletTransaction['status'];
    }[] = [];

    for (const acc of store.accounts) {
      for (const tx of acc.transactions) {
        if (tx.type === 'Withdraw') {
          const fee = tx.feeAmount ?? Math.round((tx.amount * WITHDRAWAL_FEE_PCT) / 100);
          const net = tx.netAmount ?? Math.max(0, tx.amount - fee);
          items.push({
            userId: acc.id,
            userPhone: acc.phone,
            txId: tx.id,
            timestamp: tx.timestamp,
            amount: tx.amount,
            feeAmount: fee,
            netAmount: net,
            payoutTo: tx.payoutTo ?? acc.withdrawalAccount,
            title: tx.title,
            status: tx.status,
          });
        }
      }
    }

    return items.sort((a, b) => {
      if (a.status === 'Processing' && b.status !== 'Processing') return -1;
      if (a.status !== 'Processing' && b.status === 'Processing') return 1;
      return 0;
    });
  }, [isOwner, store.accounts]);

  const promoterAccounts = useMemo(() => {
    if (!isOwner) return [];
    return store.accounts
      .filter((acc) => acc.id !== OWNER_ACCOUNT.id)
      .map((acc) => ({
        id: acc.id,
        phone: acc.phone,
        inviteCode: acc.inviteCode,
        referredByCode: acc.referredByCode ?? '—',
        balance: acc.balance,
        activePlans: acc.ownedProducts.length,
        teamCount: acc.teamMembers.length,
        totalWithdrawn: acc.transactions
          .filter((t) => t.type === 'Withdraw' && t.status === 'Completed')
          .reduce((s, t) => s + t.amount, 0),
      }));
  }, [isOwner, store.accounts]);

  const reviewWithdrawal = useCallback(
    (userId: string, txId: string, decision: 'approve' | 'reject'): { ok: boolean; message: string } => {
      if (!isOwner) {
        return { ok: false, message: 'Owner access required.' };
      }

      let found = false;
      setStore((prev) => ({
        ...prev,
        accounts: prev.accounts.map((acc) => {
          if (acc.id !== userId) return acc;
          const targetTx = acc.transactions.find(
            (t) => t.id === txId && t.type === 'Withdraw' && t.status === 'Processing'
          );
          if (!targetTx) return acc;
          found = true;
          const updatedTxs = acc.transactions.map((t) =>
            t.id === txId
              ? { ...t, status: (decision === 'approve' ? 'Completed' : 'Rejected') as WalletTransaction['status'] }
              : t
          );
          if (decision === 'reject') {
            return {
              ...acc,
              balance: acc.balance + targetTx.amount,
              lastWithdrawDate: undefined,
              transactions: updatedTxs,
            };
          }
          return {
            ...acc,
            transactions: updatedTxs,
          };
        }),
      }));

      if (!found) {
        return { ok: false, message: 'Withdrawal request not found or already reviewed.' };
      }
      return {
        ok: true,
        message:
          decision === 'approve'
            ? 'Withdrawal marked as Completed.'
            : 'Withdrawal rejected and funds refunded to user wallet.',
      };
    },
    [isOwner]
  );

  const claimCheckIn = useCallback((): { ok: boolean; message: string } => {
    if (!currentUser) return { ok: false, message: 'Please log in first.' };
    if (currentUser.checkedInToday) {
      return { ok: false, message: 'You already checked in today. Come back tomorrow!' };
    }
    const bonus = 2;
    updateCurrentUser((prev) => {
      const tx: WalletTransaction = {
        id: `TX-${Math.floor(4200 + Math.random() * 999)}`,
        timestamp: nowLabel(),
        type: 'Bonus',
        title: 'Daily Check-in Reward',
        method: 'Check-in',
        amount: bonus,
        status: 'Completed',
      };
      return {
        ...prev,
        balance: prev.balance + bonus,
        checkedInToday: true,
        transactions: [tx, ...prev.transactions],
      };
    });
    return { ok: true, message: 'Daily check-in claimed: +₱2 added to your balance!' };
  }, [currentUser, updateCurrentUser]);

  const redeemGiftCode = useCallback(
    (rawCode: string): { ok: boolean; message: string } => {
      if (!currentUser) return { ok: false, message: 'Please log in first.' };
      const code = rawCode.trim().toUpperCase();
      if (!code) return { ok: false, message: 'Enter a gift code.' };
      if (currentUser.redeemedCodes.includes(code)) {
        return { ok: false, message: `Code ${code} has already been redeemed.` };
      }
      const reward = VALID_GIFT_CODES[code];
      if (!reward) {
        return { ok: false, message: 'Invalid or expired gift code.' };
      }
      updateCurrentUser((prev) => {
        const tx: WalletTransaction = {
          id: `TX-${Math.floor(4200 + Math.random() * 999)}`,
          timestamp: nowLabel(),
          type: 'Bonus',
          title: `Gift Code Redeemed (${code})`,
          method: 'Gift Code',
          amount: reward,
          status: 'Completed',
        };
        return {
          ...prev,
          balance: prev.balance + reward,
          redeemedCodes: [...prev.redeemedCodes, code],
          transactions: [tx, ...prev.transactions],
        };
      });
      return { ok: true, message: `Code ${code} redeemed: +₱${reward} added!` };
    },
    [currentUser, updateCurrentUser]
  );

  const simulateFriendInvite = useCallback(
    (friendName: string, tierPrice: number): { ok: boolean; message: string } => {
      if (!currentUser) return { ok: false, message: 'Please log in first.' };
      const clean = friendName.trim() || 'New Friend';
      const commission = Math.round(tierPrice * 0.05);
      updateCurrentUser((prev) => {
        const tx: WalletTransaction = {
          id: `TX-${Math.floor(4200 + Math.random() * 999)}`,
          timestamp: nowLabel(),
          type: 'Bonus',
          title: `Level 1 Commission (${clean} joined)`,
          method: 'Invite 5%',
          amount: commission,
          status: 'Completed',
        };
        return {
          ...prev,
          balance: prev.balance + commission,
          teamMembers: [
            {
              id: `TM-${Math.floor(200 + Math.random() * 799)}`,
              name: clean,
              level: 1,
              joinedAt: 'Today',
              investedAmount: tierPrice,
              commissionEarned: commission,
            },
            ...prev.teamMembers,
          ],
          transactions: [tx, ...prev.transactions],
        };
      });
      return { ok: true, message: `${clean} joined! You earned +₱${commission} (5% Level 1 reward).` };
    },
    [currentUser, updateCurrentUser]
  );

  const updateWithdrawalAccount = useCallback(
    (acct: WithdrawalAccount) => {
      updateCurrentUser((prev) => ({ ...prev, withdrawalAccount: acct }));
    },
    [updateCurrentUser]
  );

  const toggleTheme = useCallback(() => {
    setStore((prev) => ({ ...prev, theme: prev.theme === 'dark' ? 'light' : 'dark' }));
  }, []);

  return {
    theme: store.theme,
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
  };
}
