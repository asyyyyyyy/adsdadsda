import { DashboardRoute, PlanProduct, UserAccount } from '../types/dashboard';

export const ROUTE_HASH_MAP: Record<DashboardRoute, string> = {
  home: '#home.html',
  products: '#products.html',
  invites: '#invites.html',
  wallet: '#wallet.html',
};

export const HASH_ROUTE_MAP: Record<string, DashboardRoute> = {
  '#home.html': 'home',
  '#products.html': 'products',
  '#invites.html': 'invites',
  '#wallet.html': 'wallet',
};

export const PLAN_PRODUCTS: PlanProduct[] = [
  {
    id: 'plan-tier-1',
    tierLabel: 'Plan 1',
    name: 'Seed Vault',
    price: 200,
    dailyIncome: 3,
    durationDays: 100,
    incomeCap: 300,
    accentColor: '#0B6B5C',
    summary: 'Entry-level daily payout plan with steady 100-day growth.',
  },
  {
    id: 'plan-tier-2',
    tierLabel: 'Plan 2',
    name: 'Grove Reserve',
    price: 500,
    dailyIncome: 7,
    durationDays: 100,
    incomeCap: 700,
    accentColor: '#0E7C6B',
    summary: 'Balanced daily earnings plan with automatic 24-hour payout credits.',
  },
  {
    id: 'plan-tier-3',
    tierLabel: 'Plan 3',
    name: 'Canopy Core',
    price: 1000,
    dailyIncome: 13,
    durationDays: 100,
    incomeCap: 1300,
    accentColor: '#B45309',
    summary: 'Mid-tier plan engineered for steady automatic daily income over 100 days.',
  },
  {
    id: 'plan-tier-4',
    tierLabel: 'Plan 4',
    name: 'Sovereign Crest',
    price: 1500,
    dailyIncome: 20,
    durationDays: 100,
    incomeCap: 2000,
    accentColor: '#084D42',
    summary: 'Structured daily plan with consistent 24-hour automatic payouts.',
  },
  {
    id: 'plan-tier-5',
    tierLabel: 'Plan 5',
    name: 'Timber Crown',
    price: 5000,
    dailyIncome: 65,
    durationDays: 100,
    incomeCap: 6500,
    accentColor: '#0B6B5C',
    summary: 'High-tier plan with steady daily payouts over 100 days.',
  },
  {
    id: 'plan-tier-6',
    tierLabel: 'Plan 6',
    name: 'Emerald Summit',
    price: 10000,
    dailyIncome: 135,
    durationDays: 100,
    incomeCap: 13500,
    accentColor: '#0E7C6B',
    summary: 'Premier Peso plan delivering automatic 24-hour credits.',
  },
  {
    id: 'plan-tier-7',
    tierLabel: 'Plan 7',
    name: 'Jade Horizon',
    price: 15000,
    dailyIncome: 205,
    durationDays: 100,
    incomeCap: 20500,
    accentColor: '#B45309',
    summary: 'Executive tier engineered for disciplined Peso returns.',
  },
  {
    id: 'plan-tier-8',
    tierLabel: 'Plan 8',
    name: 'Narra Apex',
    price: 20000,
    dailyIncome: 280,
    durationDays: 100,
    incomeCap: 28000,
    accentColor: '#084D42',
    summary: 'Flagship capacity plan with Narra’s highest daily payout rate.',
  },
];

export const VALID_GIFT_CODES: Record<string, number> = {
  NARRA20: 20,
  WELCOME25: 25,
  BONUS10: 10,
};

const INVITE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateRandomInviteCode(existingCodes: Set<string>): string {
  for (let attempt = 0; attempt < 50; attempt++) {
    let code = '';
    for (let i = 0; i < 6; i++) {
      code += INVITE_ALPHABET[Math.floor(Math.random() * INVITE_ALPHABET.length)];
    }
    if (!existingCodes.has(code)) {
      return code;
    }
  }
  return `N${Date.now().toString(36).toUpperCase().slice(-5)}`;
}

export function createNewUserAccount(
  phone: string,
  password: string,
  inviteCode: string,
  referredByCode?: string
): UserAccount {
  return {
    id: `USR-${Date.now().toString(36).toUpperCase()}-${Math.floor(100 + Math.random() * 899)}`,
    phone,
    password,
    inviteCode,
    referredByCode: referredByCode || undefined,
    balance: 20,
    checkedInToday: false,
    redeemedCodes: [],
    ownedProducts: [],
    teamMembers: [],
    transactions: [
      {
        id: 'TX-1001',
        timestamp: 'New Account',
        type: 'Bonus',
        title: 'New Account Welcome Bonus',
        method: 'Welcome Bonus',
        amount: 20,
        status: 'Completed',
      },
    ],
    withdrawalAccount: null,
  };
}

export const OWNER_ACCOUNT: UserAccount = {
  id: 'USR-OWNER',
  phone: '09166855411',
  password: 'Aihsy2005',
  inviteCode: 'NR8K4M',
  balance: 20,
  checkedInToday: false,
  redeemedCodes: [],
  ownedProducts: [],
  teamMembers: [],
  transactions: [
    {
      id: 'TX-1001',
      timestamp: 'Owner Account',
      type: 'Bonus',
      title: 'New Account Welcome Bonus',
      method: 'Welcome Bonus',
      amount: 20,
      status: 'Completed',
    },
  ],
  withdrawalAccount: null,
};
