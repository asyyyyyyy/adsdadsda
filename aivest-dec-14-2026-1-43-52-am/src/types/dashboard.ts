export type DashboardRoute = 'home' | 'products' | 'invites' | 'wallet';
export type AuthRoute = 'login' | 'register';

export type CurrencyCode = 'PHP';

export interface PlanProduct {
  id: string;
  tierLabel: string;
  name: string;
  price: number;
  dailyIncome: number;
  durationDays: number;
  incomeCap: number;
  accentColor: string;
  summary: string;
}

export interface OwnedProduct {
  instanceId: string;
  productId: string;
  purchasedAt: string;
  purchasedAtMs: number;
  nextPayoutAtMs: number;
  daysElapsed: number;
  totalDays: number;
  dailyIncome: number;
  earnedSoFar: number;
}

export interface CommissionTier {
  level: string;
  rateLabel: string;
  ratePct: number;
  invitedUsers: number;
  commissionEarned: number;
}

export interface TeamMember {
  id: string;
  name: string;
  level: 1 | 2 | 3;
  joinedAt: string;
  investedAmount: number;
  commissionEarned: number;
}

export type WalletTxType = 'Deposit' | 'Withdraw' | 'Purchase' | 'Income' | 'Bonus';

export interface WalletTransaction {
  id: string;
  timestamp: string;
  type: WalletTxType;
  title: string;
  method: string;
  amount: number;
  feeAmount?: number;
  netAmount?: number;
  payoutTo?: WithdrawalAccount;
  status: 'Completed' | 'Processing' | 'Rejected';
}

export type WithdrawalProvider = 'GCash' | 'Maya';

export interface WithdrawalAccount {
  provider: WithdrawalProvider;
  accountName: string;
  accountNumber: string;
}

export interface UserAccount {
  id: string;
  phone: string;
  password: string;
  inviteCode: string;
  referredByCode?: string;
  balance: number;
  checkedInToday: boolean;
  lastWithdrawDate?: string;
  redeemedCodes: string[];
  ownedProducts: OwnedProduct[];
  teamMembers: TeamMember[];
  transactions: WalletTransaction[];
  withdrawalAccount: WithdrawalAccount | null;
}

export interface AppStoreState {
  theme: 'light' | 'dark';
  currentUserId: string | null;
  accounts: UserAccount[];
}
