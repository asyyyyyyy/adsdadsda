export type PayoutChannel = 'GCash' | 'Maya';

export interface MachineryUnitSpec {
  id: string;
  index: string;
  code: string;
  category: string;
  name: string;
  price: number;
  dailyYield: number;
  durationDays: number;
  capacityLabel: string;
  description: string;
  imageKey: 'excavator' | 'hauler' | 'crane' | 'tunnel';
}

export interface ActiveUnit {
  id: string;
  unitId: string;
  code: string;
  category: string;
  price: number;
  dailyYield: number;
  durationDays: number;
  daysElapsed: number;
  totalEarned: number;
  purchasedAt: string;
  imageKey: 'excavator' | 'hauler' | 'crane' | 'tunnel';
}

export type TransactionApprovalStatus = 'pending' | 'approved' | 'rejected';

export const WELCOME_BONUS_PHP = 100;
export const MIN_DEPOSIT_PHP = 350;
export const MIN_WITHDRAWAL_PHP = 150;
export const MAX_VOUCHER_CLAIMS = 10;

export interface DepositRequest {
  id: string;
  userId: string;
  userName: string;
  userMobile: string;
  channel: PayoutChannel;
  amount: number;
  referenceNumber: string;
  status: TransactionApprovalStatus;
  createdAt: string;
  reviewedAt?: string;
  note?: string;
}

export interface WithdrawalRequest {
  id: string;
  userId: string;
  userName: string;
  userMobile: string;
  channel: PayoutChannel;
  accountNumber: string;
  accountName: string;
  amount: number;
  activePlansCount: number;
  status: TransactionApprovalStatus;
  createdAt: string;
  reviewedAt?: string;
  note?: string;
}

export interface SupportTicket {
  id: string;
  userId: string;
  userName: string;
  userMobile: string;
  subject: string;
  message: string;
  status: 'open' | 'resolved';
  ownerReply?: string;
  createdAt: string;
  updatedAt: string;
}

export interface OwnerVoucherCode {
  code: string;
  amount: number;
  claimsCount: number;
  maxClaims: number;
  createdAt: string;
}

export interface OwnerPromoterSummary {
  id: string;
  displayName: string;
  mobile: string;
  inviteCode: string;
  invitedByCode?: string;
  recruitsCount: number;
  activeUnitsCount: number;
  teamVolume: number;
  totalEarned: number;
  availableBalance: number;
  createdAt: string;
}

export interface OwnerDashboardData {
  ownerInviteCode: string;
  deposits: DepositRequest[];
  withdrawals: WithdrawalRequest[];
  supportTickets: SupportTicket[];
  voucherCodes: OwnerVoucherCode[];
  promoters: OwnerPromoterSummary[];
  stats: {
    totalContractors: number;
    pendingDepositsCount: number;
    pendingWithdrawalsCount: number;
    openTicketsCount: number;
    approvedDepositVolume: number;
    approvedWithdrawalVolume: number;
    totalFleetCapital: number;
  };
}

export interface LedgerEntry {
  id: string;
  type: 'deposit' | 'withdraw' | 'yield' | 'purchase' | 'checkin' | 'spin' | 'bonus' | 'commission' | 'gift';
  title: string;
  subtitle: string;
  amount: number;
  createdAt: string;
  status: 'Completed' | 'Processing' | 'Pending' | 'Rejected';
  requestId?: string;
}

export interface TeamMember {
  id: string;
  label: string;
  mobileMasked: string;
  tier: 'L1' | 'L2' | 'L3';
  invested: number;
  commissionEarned: number;
  activeUnits: number;
  joinedAt: string;
}

export interface SiteCapacityTier {
  node: number;
  title: string;
  target: number;
  reward: number;
}

export interface AppNotification {
  id: string;
  title: string;
  body: string;
  time: string;
  read: boolean;
}

export interface UserAccount {
  id: string;
  isDemo?: boolean;
  isOwner?: boolean;
  displayName: string;
  badgeNumber: string;
  mobile: string;
  inviteCode: string;
  invitedByCode?: string;
  sinceYear: number;
  verified: boolean;
  availableBalance: number;
  todayYield: number;
  totalEarned: number;
  spinsRemaining: number;
  lastCheckInDate: string | null;
  lastCheckInAmount: number | null;
  payoutChannel: PayoutChannel;
  payoutAccountNumber: string;
  payoutAccountName: string;
  activeUnits: ActiveUnit[];
  ledger: LedgerEntry[];
  teamMembers: TeamMember[];
  claimedNodes: number[];
  redeemedGiftCodes: string[];
  notifications: AppNotification[];
}

export const MACHINERY_UNITS: MachineryUnitSpec[] = [
  {
    id: 'm1',
    index: '01',
    code: 'M1',
    category: 'CRAWLER EXCAVATOR',
    name: '20-Ton Trench Excavator',
    price: 350,
    dailyYield: 95,
    durationDays: 30,
    capacityLabel: '162 HP · 20t',
    description: 'Hydraulic tracked excavator deployed on urban drainage, foundation trenching, and roadbed grading.',
    imageKey: 'excavator',
  },
  {
    id: 'm2',
    index: '02',
    code: 'M2',
    category: 'ARTICULATED HAULER',
    name: '30-Ton Quarry Dump Rig',
    price: 900,
    dailyYield: 260,
    durationDays: 30,
    capacityLabel: '375 HP · 30t',
    description: 'All-terrain 6x6 articulated dump hauler moving aggregate and earthwork loads across highway sites.',
    imageKey: 'hauler',
  },
  {
    id: 'm3',
    index: '03',
    code: 'M3',
    category: 'TOWER CRANE',
    name: 'Luffing Jib Structural Crane',
    price: 2000,
    dailyYield: 610,
    durationDays: 30,
    capacityLabel: '24t Lift · 70m',
    description: 'High-capacity structural tower crane hoisting precast bridge segments and commercial steel frames.',
    imageKey: 'crane',
  },
  {
    id: 'm4',
    index: '04',
    code: 'M4',
    category: 'TUNNEL BORING UNIT',
    name: 'Micro-TBM Cutter Assembly',
    price: 3800,
    dailyYield: 1240,
    durationDays: 35,
    capacityLabel: '1,200 kW · 4.2m',
    description: 'Precision steel cutterhead assembly excavating subterranean utility and metro rail corridors.',
    imageKey: 'tunnel',
  },
  {
    id: 'm5',
    index: '05',
    code: 'M5',
    category: 'HEAVY EARTHMOVER',
    name: '38-Ton Crawler Dozer M5',
    price: 7000,
    dailyYield: 2350,
    durationDays: 35,
    capacityLabel: '350 HP · 38t',
    description: 'High-drawbar tracked bulldozer engineered for bulk quarry stripping and airport runway clearing.',
    imageKey: 'excavator',
  },
  {
    id: 'm6',
    index: '06',
    code: 'M6',
    category: 'HIGHWAY PAVER FLEET',
    name: 'Motor Grader & Hauler Pair',
    price: 14000,
    dailyYield: 4900,
    durationDays: 40,
    capacityLabel: '590 HP · Dual',
    description: 'Synchronized laser-guided motor grader and dump fleet serving expressway paving contracts.',
    imageKey: 'hauler',
  },
  {
    id: 'm7',
    index: '07',
    code: 'M7',
    category: 'PILING & CRANE BAY',
    name: 'Deep Foundation Rig M7',
    price: 28000,
    dailyYield: 10400,
    durationDays: 45,
    capacityLabel: '480 HP · 60m',
    description: 'Rotary bored piling rig and bridge crane suite driving reinforced piers for river crossings.',
    imageKey: 'crane',
  },
  {
    id: 'm8',
    index: '08',
    code: 'M8',
    category: 'METRO TBM CORE',
    name: 'Mainline Tunnel Boring Rig',
    price: 55000,
    dailyYield: 21500,
    durationDays: 45,
    capacityLabel: '2,400 kW · 8.5m',
    description: 'Flagship earth-pressure-balance tunnel boring machine executing heavy subway infrastructure.',
    imageKey: 'tunnel',
  },
];

export const SITE_CAPACITY_TIERS: SiteCapacityTier[] = [
  { node: 1, title: 'TRENCHING', target: 5000, reward: 350 },
  { node: 2, title: 'EXCAVATION', target: 15000, reward: 900 },
  { node: 3, title: 'HAULAGE', target: 35000, reward: 2000 },
  { node: 4, title: 'GRADING', target: 70000, reward: 3800 },
  { node: 5, title: 'EARTHWORKS', target: 120000, reward: 7000 },
  { node: 6, title: 'PILING RIG', target: 200000, reward: 13500 },
  { node: 7, title: 'STEEL ERECTION', target: 350000, reward: 22000 },
  { node: 8, title: 'BRIDGE SPAN', target: 600000, reward: 38000 },
  { node: 9, title: 'METRO TUNNEL', target: 900000, reward: 45000 },
  { node: 10, title: 'CIVIL EMPIRE', target: 1400000, reward: 52450 },
];

export const WHEEL_PRIZES = [5000, 40, 250, 60, 1200, 90, 600, 2500, 350];
