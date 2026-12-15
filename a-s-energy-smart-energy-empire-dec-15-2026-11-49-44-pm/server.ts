import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';
import {
  MACHINERY_UNITS,
  MAX_VOUCHER_CLAIMS,
  MIN_DEPOSIT_PHP,
  MIN_WITHDRAWAL_PHP,
  SITE_CAPACITY_TIERS,
  WELCOME_BONUS_PHP,
  WHEEL_PRIZES,
} from './src/types.ts';
import type {
  ActiveUnit,
  DepositRequest,
  LedgerEntry,
  OwnerDashboardData,
  OwnerPromoterSummary,
  OwnerVoucherCode,
  PayoutChannel,
  SupportTicket,
  UserAccount,
  WithdrawalRequest,
} from './src/types.ts';

dotenv.config();

interface StoredUser extends UserAccount {
  passwordHash: string;
  passwordSalt: string;
  createdAt?: string;
}

interface StoredVoucherCode {
  amount: number;
  createdAt: string;
}

interface OwnerConfig {
  inviteCode: string;
}

interface DatabaseSchema {
  users: Record<string, StoredUser>;
  mobileToUserId: Record<string, string>;
  inviteToUserId: Record<string, string>;
  voucherRedemptions?: Record<string, string[]>;
  voucherCodes?: Record<string, StoredVoucherCode>;
  depositRequests?: DepositRequest[];
  withdrawalRequests?: WithdrawalRequest[];
  supportTickets?: SupportTicket[];
  ownerAuth?: OwnerConfig;
}

function normalizeMobile(raw: string): string | null {
  const digits = raw.replace(/\D/g, '');
  let local = digits;
  if (local.startsWith('63') && local.length === 12) {
    local = local.slice(2);
  } else if (local.startsWith('0') && local.length === 11) {
    local = local.slice(1);
  }
  if (!/^9\d{9}$/.test(local)) {
    return null;
  }
  return local;
}

const PORT = 3000;
const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'ironline_store.json');
const SESSION_COOKIE = 'ironline_session';
const OWNER_MOBILE = normalizeMobile(process.env.OWNER_MOBILE || '09166855411') || '9166855411';
const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim().length >= 16
    ? process.env.SESSION_SECRET.trim()
    : crypto.randomBytes(32).toString('hex');

const DEFAULT_VOUCHER_REWARDS: Record<string, number> = {
  IRON50: 50,
  HEAVY100: 100,
  CIVIL150: 150,
  CRANE250: 250,
};

function getEnvVoucherOverrides(): Record<string, number> {
  const raw = process.env.OWNER_VOUCHER_CODES;
  if (!raw || !raw.trim()) {
    return {};
  }
  const parsed: Record<string, number> = {};
  for (const pair of raw.split(',')) {
    const [codePart, amountPart] = pair.split(':');
    const code = codePart?.trim().toUpperCase();
    const amount = Number(amountPart?.trim());
    if (code && Number.isFinite(amount) && amount > 0) {
      parsed[code] = Math.round(amount);
    }
  }
  return parsed;
}

function getEffectiveVoucherRewards(): Record<string, StoredVoucherCode> {
  const stored = db.voucherCodes ?? {};
  const overrides = getEnvVoucherOverrides();
  const merged: Record<string, StoredVoucherCode> = Object.assign(Object.create(null), stored);
  for (const [code, amount] of Object.entries(overrides)) {
    merged[code] = {
      amount,
      createdAt: Object.hasOwn(merged, code) ? merged[code].createdAt : new Date().toISOString(),
    };
  }
  return merged;
}

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function hashPassword(password: string, saltHex?: string): { hash: string; salt: string } {
  const salt = saltHex ?? crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return { hash: derived, salt };
}

function verifyPassword(password: string, salt: string, expectedHash: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const expectedBuf = Buffer.from(expectedHash, 'hex');
  if (derived.length !== expectedBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(derived, expectedBuf);
}

function signSessionToken(userId: string): string {
  const payloadObj = {
    uid: userId,
    iat: Date.now(),
    exp: Date.now() + 1000 * 60 * 60 * 24 * 7,
  };
  const payload = Buffer.from(JSON.stringify(payloadObj)).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifySessionToken(token: string): string | null {
  const parts = token.split('.');
  if (parts.length !== 2) {
    return null;
  }
  const [payload, sig] = parts;
  if (!payload || !sig) {
    return null;
  }
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      uid?: string;
      exp?: number;
    };
    if (!parsed.uid || typeof parsed.exp !== 'number' || parsed.exp < Date.now()) {
      return null;
    }
    return parsed.uid;
  } catch {
    return null;
  }
}

function generateInviteCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i++) {
    out += chars[crypto.randomInt(0, chars.length)];
  }
  return out;
}

function getManilaDateKey(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Manila',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

function buildDemoUser(): StoredUser {
  const todayKey = getManilaDateKey();
  const { hash, salt } = hashPassword(crypto.randomBytes(24).toString('hex'));
  return {
    id: 'iron-demo-88',
    isDemo: true,
    displayName: 'Lead Engineer',
    badgeNumber: '88',
    mobile: '9175083321',
    inviteCode: 'IR884M',
    invitedByCode: 'DMCOWN',
    sinceYear: 2026,
    createdAt: new Date(Date.now() - 5 * 86400000).toISOString(),
    verified: true,
    availableBalance: 250,
    todayYield: 355,
    totalEarned: 1680,
    spinsRemaining: 2,
    lastCheckInDate: todayKey,
    lastCheckInAmount: 8,
    payoutChannel: 'GCash',
    payoutAccountNumber: '09175083321',
    payoutAccountName: 'Lead Engineer',
    activeUnits: [
      {
        id: 'au-iron-1',
        unitId: 'm1',
        code: 'M1',
        category: 'CRAWLER EXCAVATOR',
        price: 350,
        dailyYield: 95,
        durationDays: 30,
        daysElapsed: 5,
        totalEarned: 475,
        purchasedAt: new Date(Date.now() - 5 * 86400000).toISOString(),
        imageKey: 'excavator',
      },
      {
        id: 'au-iron-2',
        unitId: 'm2',
        code: 'M2',
        category: 'ARTICULATED HAULER',
        price: 900,
        dailyYield: 260,
        durationDays: 30,
        daysElapsed: 3,
        totalEarned: 780,
        purchasedAt: new Date(Date.now() - 3 * 86400000).toISOString(),
        imageKey: 'hauler',
      },
    ],
    ledger: [
      {
        id: 'led-m1',
        type: 'yield',
        title: 'Site Lease Settlement',
        subtitle: '24H Equipment Runtime · M1 + M2',
        amount: 355,
        createdAt: new Date(Date.now() - 3600000 * 3).toISOString(),
        status: 'Completed',
      },
      {
        id: 'led-m2',
        type: 'checkin',
        title: 'Site Shift Check-in',
        subtitle: 'Daily Engineering Attendance',
        amount: 8,
        createdAt: new Date(Date.now() - 3600000 * 6).toISOString(),
        status: 'Completed',
      },
      {
        id: 'led-m3',
        type: 'commission',
        title: 'L1 Contractor Commission (30%)',
        subtitle: 'Partner +63 917•••9410 leased M2',
        amount: 270,
        createdAt: new Date(Date.now() - 86400000).toISOString(),
        status: 'Completed',
      },
      {
        id: 'led-m4',
        type: 'purchase',
        title: 'Leased Equipment M2',
        subtitle: 'Articulated Hauler · 30d Contract',
        amount: -900,
        createdAt: new Date(Date.now() - 3 * 86400000).toISOString(),
        status: 'Completed',
      },
      {
        id: 'led-m5',
        type: 'deposit',
        title: 'GCash Site Deposit',
        subtitle: 'Verified Equipment Credit',
        amount: 1200,
        createdAt: new Date(Date.now() - 5 * 86400000).toISOString(),
        status: 'Completed',
      },
    ],
    teamMembers: [
      {
        id: 'tm-m1',
        label: 'Engr. R. Soriano',
        mobileMasked: '+63 917•••9410',
        tier: 'L1',
        invested: 900,
        commissionEarned: 270,
        activeUnits: 1,
        joinedAt: new Date(Date.now() - 2 * 86400000).toISOString(),
      },
      {
        id: 'tm-m2',
        label: 'Engr. D. Reyes',
        mobileMasked: '+63 995•••4120',
        tier: 'L1',
        invested: 350,
        commissionEarned: 105,
        activeUnits: 1,
        joinedAt: new Date(Date.now() - 4 * 86400000).toISOString(),
      },
      {
        id: 'tm-m3',
        label: 'T. Castillo',
        mobileMasked: '+63 928•••5502',
        tier: 'L2',
        invested: 350,
        commissionEarned: 7,
        activeUnits: 1,
        joinedAt: new Date(Date.now() - 5 * 86400000).toISOString(),
      },
    ],
    claimedNodes: [],
    redeemedGiftCodes: [],
    notifications: [
      {
        id: 'notif-m1',
        title: 'Site Machinery Online',
        body: 'M1 Crawler Excavator and M2 Articulated Hauler are generating ₱355/day.',
        time: '1h ago',
        read: false,
      },
      {
        id: 'notif-m2',
        title: 'Works Vault Peso Spins Ready',
        body: '2 Peso Vault spins are ready from your active machinery & crew leases.',
        time: '4h ago',
        read: false,
      },
    ],
    passwordHash: hash,
    passwordSalt: salt,
  };
}

function buildDefaultVoucherMap(): Record<string, StoredVoucherCode> {
  const now = new Date().toISOString();
  const out: Record<string, StoredVoucherCode> = {};
  for (const [code, amount] of Object.entries(DEFAULT_VOUCHER_REWARDS)) {
    out[code] = { amount, createdAt: now };
  }
  return out;
}

function buildSeedSupportTicket(): SupportTicket {
  return {
    id: 'tkt-demo-1',
    userId: 'iron-demo-88',
    userName: 'Lead Engineer',
    userMobile: '9175083321',
    subject: 'Site M2 Hauler Settlement Timing',
    message: 'Confirming if 24-hour Manila settlement clears automatically after shift rollover.',
    status: 'open',
    createdAt: new Date(Date.now() - 3600000 * 2).toISOString(),
    updatedAt: new Date(Date.now() - 3600000 * 2).toISOString(),
  };
}

function loadDatabase(): DatabaseSchema {
  ensureDataDir();
  if (fs.existsSync(STORE_PATH)) {
    try {
      const raw = fs.readFileSync(STORE_PATH, 'utf8');
      const parsed = JSON.parse(raw) as DatabaseSchema;
      if (parsed && parsed.users && parsed.mobileToUserId && parsed.inviteToUserId) {
        parsed.voucherRedemptions ??= {};
        parsed.voucherCodes ??= buildDefaultVoucherMap();
        parsed.depositRequests ??= [];
        parsed.withdrawalRequests ??= [];
        parsed.supportTickets ??= [buildSeedSupportTicket()];
        parsed.ownerAuth = {
          inviteCode: parsed.ownerAuth?.inviteCode || 'DMCOWN',
        };
        if (!Object.hasOwn(parsed.users, 'iron-demo-88')) {
          const demo = buildDemoUser();
          parsed.users[demo.id] = demo;
          parsed.inviteToUserId[demo.inviteCode] = demo.id;
        }
        return parsed;
      }
    } catch {
      // fall through
    }
  }
  const demo = buildDemoUser();
  const initial: DatabaseSchema = {
    users: { [demo.id]: demo },
    mobileToUserId: {},
    inviteToUserId: { [demo.inviteCode]: demo.id },
    voucherRedemptions: {},
    voucherCodes: buildDefaultVoucherMap(),
    depositRequests: [
      {
        id: 'dep-demo-1',
        userId: demo.id,
        userName: demo.displayName,
        userMobile: demo.mobile,
        channel: 'GCash',
        amount: 900,
        referenceNumber: 'GC-84920144',
        status: 'pending',
        createdAt: new Date(Date.now() - 1800000).toISOString(),
      },
    ],
    withdrawalRequests: [
      {
        id: 'wd-demo-1',
        userId: demo.id,
        userName: demo.displayName,
        userMobile: demo.mobile,
        channel: demo.payoutChannel,
        accountNumber: demo.payoutAccountNumber,
        accountName: demo.payoutAccountName,
        amount: 150,
        activePlansCount: demo.activeUnits.length,
        status: 'pending',
        createdAt: new Date(Date.now() - 900000).toISOString(),
      },
    ],
    supportTickets: [buildSeedSupportTicket()],
    ownerAuth: { inviteCode: 'DMCOWN' },
  };
  saveDatabase(initial);
  return initial;
}

function saveDatabase(db: DatabaseSchema): void {
  ensureDataDir();
  const tmpPath = `${STORE_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmpPath, STORE_PATH);
}

const db = loadDatabase();

function toPublicUser(user: StoredUser): UserAccount {
  const { passwordHash: _h, passwordSalt: _s, ...publicUser } = user;
  if (user.mobile === OWNER_MOBILE) {
    return { ...publicUser, isOwner: true };
  }
  return publicUser;
}

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) {
    return out;
  }
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) {
      continue;
    }
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) {
      try {
        out[key] = decodeURIComponent(val);
      } catch {
        // ignore malformed cookies
      }
    }
  }
  return out;
}

function isHttpsRequest(req: Request): boolean {
  const proto =
    typeof req.headers['x-forwarded-proto'] === 'string'
      ? req.headers['x-forwarded-proto'].toLowerCase()
      : '';
  const origin = typeof req.headers.origin === 'string' ? req.headers.origin.toLowerCase() : '';
  const referer = typeof req.headers.referer === 'string' ? req.headers.referer.toLowerCase() : '';
  return (
    req.secure ||
    proto.includes('https') ||
    origin.startsWith('https://') ||
    referer.startsWith('https://')
  );
}

function setSessionCookie(req: Request, res: Response, token: string, rememberMe: boolean): void {
  const isHttps = isHttpsRequest(req);
  const maxAge = rememberMe ? 1000 * 60 * 60 * 24 * 7 : undefined;
  res.cookie(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: isHttps,
    sameSite: isHttps ? 'none' : 'lax',
    partitioned: isHttps,
    path: '/',
    ...(maxAge ? { maxAge } : {}),
  });
}

function clearSessionCookie(req: Request, res: Response): void {
  const isHttps = isHttpsRequest(req);
  res.clearCookie(SESSION_COOKIE, {
    httpOnly: true,
    secure: isHttps,
    sameSite: isHttps ? 'none' : 'lax',
    partitioned: isHttps,
    path: '/',
  });
}

interface AuthedRequest extends Request {
  authUser?: StoredUser;
}

function getTrustedHosts(req: Request): Set<string> {
  const hosts = new Set<string>();
  const rawForwarded = req.headers['x-forwarded-host'];
  if (typeof rawForwarded === 'string') {
    for (const part of rawForwarded.split(',')) {
      const cleaned = part.trim().toLowerCase();
      if (cleaned) {
        hosts.add(cleaned);
      }
    }
  }
  if (typeof req.headers.host === 'string' && req.headers.host.trim()) {
    hosts.add(req.headers.host.trim().toLowerCase());
  }
  if (process.env.APP_URL) {
    try {
      hosts.add(new URL(process.env.APP_URL).host.toLowerCase());
    } catch {
      // ignore invalid APP_URL
    }
  }
  return hosts;
}

function isTrustedOriginHost(originHost: string, trustedHosts: Set<string>, req: Request): boolean {
  if (trustedHosts.has(originHost)) {
    return true;
  }
  if (req.headers['sec-fetch-site'] === 'same-origin') {
    return true;
  }
  if (process.env.APP_URL) {
    try {
      const appHost = new URL(process.env.APP_URL).host.toLowerCase();
      if (appHost.startsWith('ais-dev-') && originHost === appHost.replace(/^ais-dev-/, 'ais-pre-')) {
        return true;
      }
    } catch {
      // ignore invalid APP_URL
    }
  }
  return false;
}

function verifyMutationCsrf(req: Request): boolean {
  if (req.headers['sec-fetch-site'] === 'cross-site') {
    return false;
  }

  const origin = req.headers.origin;
  const trustedHosts = getTrustedHosts(req);
  if (origin) {
    try {
      const parsedOrigin = new URL(origin);
      if (parsedOrigin.protocol !== 'http:' && parsedOrigin.protocol !== 'https:') {
        return false;
      }
      if (!isTrustedOriginHost(parsedOrigin.host.toLowerCase(), trustedHosts, req)) {
        return false;
      }
    } catch {
      return false;
    }
  }

  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    return true;
  }
  if (req.headers['x-requested-with'] === 'XMLHttpRequest') {
    return true;
  }
  return Boolean(origin && trustedHosts.size > 0);
}

function extractBearerOrCookie(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  const cookies = parseCookies(req.headers.cookie);
  return cookies[SESSION_COOKIE] ?? null;
}

function createRateLimiter(maxRequests: number, windowMs: number) {
  const buckets = new Map<string, number[]>();
  return (req: Request, res: Response, next: NextFunction): void => {
    const key = `${req.ip || 'unknown'}:${req.path}`;
    const now = Date.now();
    const recent = (buckets.get(key) ?? []).filter((ts) => now - ts < windowMs);
    if (recent.length >= maxRequests) {
      res.status(429).json({ error: 'Too many requests. Please wait a moment and try again.' });
      return;
    }
    recent.push(now);
    buckets.set(key, recent);
    if (buckets.size > 5000) {
      buckets.clear();
    }
    next();
  };
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const token = extractBearerOrCookie(req);
  if (!token) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }

  const userId = verifySessionToken(token);
  if (!userId || !Object.hasOwn(db.users, userId)) {
    res.status(401).json({ error: 'Session expired or invalid' });
    return;
  }

  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method) && !verifyMutationCsrf(req)) {
    res.status(403).json({ error: 'Invalid request origin' });
    return;
  }

  req.authUser = db.users[userId];
  next();
}

function requireOwner(req: AuthedRequest, res: Response, next: NextFunction): void {
  requireAuth(req, res, () => {
    if (!req.authUser || req.authUser.mobile !== OWNER_MOBILE) {
      res.status(403).json({ error: 'Access denied' });
      return;
    }
    next();
  });
}

function createLedgerEntry(
  type: LedgerEntry['type'],
  title: string,
  subtitle: string,
  amount: number,
  status: LedgerEntry['status'] = 'Completed',
  requestId?: string
): LedgerEntry {
  return {
    id: `led-${crypto.randomUUID().slice(0, 8)}`,
    type,
    title,
    subtitle,
    amount,
    createdAt: new Date().toISOString(),
    status,
    ...(requestId ? { requestId } : {}),
  };
}

function buildOwnerDashboard(): OwnerDashboardData {
  const deposits = [...(db.depositRequests ?? [])].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
  const withdrawals = [...(db.withdrawalRequests ?? [])].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
  const supportTickets = [...(db.supportTickets ?? [])].sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
  );

  const effectiveVouchers = getEffectiveVoucherRewards();
  const redemptions = db.voucherRedemptions ?? {};
  const voucherCodes: OwnerVoucherCode[] = Object.entries(effectiveVouchers)
    .map(([code, meta]) => ({
      code,
      amount: meta.amount,
      claimsCount: Object.hasOwn(redemptions, code) ? redemptions[code].length : 0,
      maxClaims: MAX_VOUCHER_CLAIMS,
      createdAt: meta.createdAt,
    }))
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const contractorUsers = Object.values(db.users).filter((u) => u.mobile !== OWNER_MOBILE);
  const promoters: OwnerPromoterSummary[] = contractorUsers
    .map((u) => {
      const teamVolume = u.teamMembers.reduce((sum, m) => sum + m.invested, 0);
      return {
        id: u.id,
        displayName: u.displayName,
        mobile: `+63 ${u.mobile}`,
        inviteCode: u.inviteCode,
        invitedByCode: u.invitedByCode,
        recruitsCount: u.teamMembers.length,
        activeUnitsCount: u.activeUnits.length,
        teamVolume,
        totalEarned: u.totalEarned,
        availableBalance: u.availableBalance,
        createdAt: u.createdAt ?? new Date(u.sinceYear, 0, 1).toISOString(),
      };
    })
    .sort((a, b) => b.teamVolume - a.teamVolume || b.recruitsCount - a.recruitsCount);

  const totalFleetCapital = contractorUsers.reduce(
    (sum, u) => sum + u.activeUnits.reduce((uSum, unit) => uSum + unit.price, 0),
    0
  );

  return {
    ownerInviteCode: db.ownerAuth?.inviteCode || 'DMCOWN',
    deposits,
    withdrawals,
    supportTickets,
    voucherCodes,
    promoters,
    stats: {
      totalContractors: contractorUsers.length,
      pendingDepositsCount: deposits.filter((d) => d.status === 'pending').length,
      pendingWithdrawalsCount: withdrawals.filter((w) => w.status === 'pending').length,
      openTicketsCount: supportTickets.filter((t) => t.status === 'open').length,
      approvedDepositVolume: deposits
        .filter((d) => d.status === 'approved')
        .reduce((sum, d) => sum + d.amount, 0),
      approvedWithdrawalVolume: withdrawals
        .filter((w) => w.status === 'approved')
        .reduce((sum, w) => sum + w.amount, 0),
      totalFleetCapital,
    },
  };
}

async function startServer(): Promise<void> {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
  });
  app.use(express.json({ limit: '64kb' }));

  const loginLimiter = createRateLimiter(12, 15 * 60 * 1000);
  const registerLimiter = createRateLimiter(8, 15 * 60 * 1000);
  const voucherLimiter = createRateLimiter(15, 15 * 60 * 1000);
  const supportLimiter = createRateLimiter(10, 15 * 60 * 1000);

  app.post('/api/auth/register', registerLimiter, (req: Request, res: Response) => {
    if (!verifyMutationCsrf(req)) {
      res.status(403).json({ error: 'Invalid request origin' });
      return;
    }

    const body = req.body as {
      mobile?: unknown;
      password?: unknown;
      inviteCode?: unknown;
    };

    if (typeof body.mobile !== 'string' || typeof body.password !== 'string') {
      res.status(400).json({ error: 'Mobile number and password are required.' });
      return;
    }

    const mobile = normalizeMobile(body.mobile);
    if (!mobile) {
      res.status(400).json({ error: 'Enter a valid 10-digit Philippine mobile number (9XXXXXXXXX).' });
      return;
    }

    if (body.password.length < 6 || body.password.length > 72) {
      res.status(400).json({ error: 'Password must be between 6 and 72 characters.' });
      return;
    }

    if (Object.hasOwn(db.mobileToUserId, mobile)) {
      res.status(409).json({ error: 'This mobile number is already registered.' });
      return;
    }

    const rawInvite =
      typeof body.inviteCode === 'string' ? body.inviteCode.trim().toUpperCase().slice(0, 12) : '';
    if (!rawInvite) {
      res.status(400).json({ error: 'Invite code is required to create an account.' });
      return;
    }

    const ownerInvite = (db.ownerAuth?.inviteCode || 'DMCOWN').toUpperCase();
    const isOwnerInvited = rawInvite === ownerInvite;
    const referrerId =
      !isOwnerInvited && Object.hasOwn(db.inviteToUserId, rawInvite)
        ? db.inviteToUserId[rawInvite]
        : undefined;

    if (!isOwnerInvited && !referrerId && mobile !== OWNER_MOBILE) {
      res.status(400).json({ error: 'Invalid invite code. Enter a valid partner or promoter code.' });
      return;
    }

    let code = generateInviteCode();
    while (Object.hasOwn(db.inviteToUserId, code) || code === ownerInvite) {
      code = generateInviteCode();
    }

    const userId = `usr-${crypto.randomUUID()}`;
    const { hash, salt } = hashPassword(body.password);
    const nowIso = new Date().toISOString();
    const newUser: StoredUser = {
      id: userId,
      displayName: `Engineer ${mobile.slice(-4)}`,
      badgeNumber: mobile.slice(-2),
      mobile,
      inviteCode: code,
      invitedByCode: referrerId || isOwnerInvited ? rawInvite : undefined,
      sinceYear: 2026,
      createdAt: nowIso,
      verified: true,
      availableBalance: WELCOME_BONUS_PHP,
      todayYield: 0,
      totalEarned: WELCOME_BONUS_PHP,
      spinsRemaining: 0,
      lastCheckInDate: null,
      lastCheckInAmount: null,
      payoutChannel: 'GCash',
      payoutAccountNumber: `0${mobile}`,
      payoutAccountName: `Engineer ${mobile.slice(-4)}`,
      activeUnits: [],
      ledger: [
        createLedgerEntry(
          'bonus',
          'Welcome Bonus Credited',
          'New DM Consunji, Inc. Contractor Account',
          WELCOME_BONUS_PHP
        ),
      ],
      teamMembers: [],
      claimedNodes: [],
      redeemedGiftCodes: [],
      notifications: [
        {
          id: `notif-${crypto.randomUUID().slice(0, 6)}`,
          title: 'Welcome to DM Consunji, Inc.',
          body: `₱${WELCOME_BONUS_PHP} welcome bonus credited. Buy a machinery unit or invite a friend to buy machinery to unlock Works Vault Peso spins.`,
          time: 'Just now',
          read: false,
        },
      ],
      passwordHash: hash,
      passwordSalt: salt,
    };

    if (referrerId && Object.hasOwn(db.users, referrerId)) {
      db.users[referrerId].teamMembers.unshift({
        id: userId,
        label: `Engineer ${mobile.slice(-4)}`,
        mobileMasked: `+63 ${mobile.slice(0, 3)}•••${mobile.slice(-4)}`,
        tier: 'L1',
        invested: 0,
        commissionEarned: 0,
        activeUnits: 0,
        joinedAt: nowIso,
      });
    }

    db.users[userId] = newUser;
    db.mobileToUserId[mobile] = userId;
    db.inviteToUserId[code] = userId;
    saveDatabase(db);

    const token = signSessionToken(userId);
    setSessionCookie(req, res, token, true);
    res.status(201).json({ token, user: toPublicUser(newUser) });
  });

  app.post('/api/auth/login', loginLimiter, (req: Request, res: Response) => {
    if (!verifyMutationCsrf(req)) {
      res.status(403).json({ error: 'Invalid request origin' });
      return;
    }

    const body = req.body as {
      mobile?: unknown;
      password?: unknown;
      rememberMe?: unknown;
    };

    if (typeof body.mobile !== 'string' || typeof body.password !== 'string') {
      res.status(400).json({ error: 'Mobile number and password are required.' });
      return;
    }

    const mobile = normalizeMobile(body.mobile);
    if (!mobile) {
      res.status(400).json({ error: 'Enter a valid Philippine mobile number.' });
      return;
    }

    const userId = Object.hasOwn(db.mobileToUserId, mobile) ? db.mobileToUserId[mobile] : undefined;
    const user = userId && Object.hasOwn(db.users, userId) ? db.users[userId] : undefined;
    if (!user || !verifyPassword(body.password, user.passwordSalt, user.passwordHash)) {
      res.status(401).json({ error: 'Invalid mobile number or password.' });
      return;
    }

    const token = signSessionToken(user.id);
    setSessionCookie(req, res, token, Boolean(body.rememberMe));
    res.json({ token, user: toPublicUser(user) });
  });

  app.post('/api/auth/demo', (req: Request, res: Response) => {
    if (!verifyMutationCsrf(req)) {
      res.status(403).json({ error: 'Invalid request origin' });
      return;
    }
    const demoUser = db.users['iron-demo-88'];
    if (!demoUser) {
      res.status(500).json({ error: 'Demo profile unavailable.' });
      return;
    }
    const token = signSessionToken(demoUser.id);
    setSessionCookie(req, res, token, true);
    res.json({ token, user: toPublicUser(demoUser) });
  });

  app.post('/api/auth/logout', (req: Request, res: Response) => {
    if (!verifyMutationCsrf(req)) {
      res.status(403).json({ error: 'Invalid request origin' });
      return;
    }
    clearSessionCookie(req, res);
    res.json({ ok: true });
  });

  app.get('/api/me', requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.authUser!;
    res.json({ user: toPublicUser(user) });
  });

  app.post('/api/wallet/deposit', requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.authUser!;
    const body = req.body as { amount?: unknown; channel?: unknown; referenceNumber?: unknown };
    const amount =
      typeof body.amount === 'number' && Number.isFinite(body.amount) ? Math.round(body.amount) : NaN;
    const channel: PayoutChannel = body.channel === 'Maya' ? 'Maya' : 'GCash';

    if (!Number.isFinite(amount) || amount < MIN_DEPOSIT_PHP || amount > 500000) {
      res.status(400).json({
        error: `Deposit amount must be between ₱${MIN_DEPOSIT_PHP.toLocaleString()} and ₱500,000.`,
      });
      return;
    }

    const cleanedRef =
      typeof body.referenceNumber === 'string' && body.referenceNumber.trim().length >= 4
        ? body.referenceNumber.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 32)
        : `${channel === 'GCash' ? 'GC' : 'MY'}-${crypto.randomInt(10000000, 99999999)}`;

    const requestId = `dep-${crypto.randomUUID().slice(0, 8)}`;
    const depositReq: DepositRequest = {
      id: requestId,
      userId: user.id,
      userName: user.displayName,
      userMobile: user.mobile,
      channel,
      amount,
      referenceNumber: cleanedRef,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };

    db.depositRequests ??= [];
    db.depositRequests.unshift(depositReq);

    user.ledger.unshift(
      createLedgerEntry(
        'deposit',
        `${channel} Site Deposit`,
        `Ref ${cleanedRef} · Pending Verification`,
        amount,
        'Pending',
        requestId
      )
    );
    user.notifications.unshift({
      id: `notif-${crypto.randomUUID().slice(0, 6)}`,
      title: `${channel} Deposit Submitted`,
      body: `₱${amount.toLocaleString()} (Ref ${cleanedRef}) is queued for verification.`,
      time: 'Just now',
      read: false,
    });
    saveDatabase(db);
    res.json({ request: depositReq, user: toPublicUser(user) });
  });

  app.post('/api/wallet/withdraw', requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.authUser!;
    const body = req.body as { amount?: unknown };
    const amount =
      typeof body.amount === 'number' && Number.isFinite(body.amount) ? Math.round(body.amount) : NaN;

    if (user.activeUnits.length < 1) {
      res.status(400).json({
        error: 'You must buy at least one machinery plan before requesting a withdrawal.',
      });
      return;
    }

    if (!Number.isFinite(amount) || amount < MIN_WITHDRAWAL_PHP) {
      res.status(400).json({ error: `Minimum withdrawal amount is ₱${MIN_WITHDRAWAL_PHP}.` });
      return;
    }

    if (amount > user.availableBalance) {
      res.status(400).json({ error: 'Insufficient available balance for withdrawal.' });
      return;
    }

    user.availableBalance -= amount;
    const maskedAcc = `··${user.payoutAccountNumber.slice(-4)}`;
    const requestId = `wd-${crypto.randomUUID().slice(0, 8)}`;
    const withdrawalReq: WithdrawalRequest = {
      id: requestId,
      userId: user.id,
      userName: user.displayName,
      userMobile: user.mobile,
      channel: user.payoutChannel,
      accountNumber: user.payoutAccountNumber,
      accountName: user.payoutAccountName,
      amount,
      activePlansCount: user.activeUnits.length,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };

    db.withdrawalRequests ??= [];
    db.withdrawalRequests.unshift(withdrawalReq);

    user.ledger.unshift(
      createLedgerEntry(
        'withdraw',
        `${user.payoutChannel} Withdrawal`,
        `To ${user.payoutChannel} ${maskedAcc} · Pending Verification`,
        -amount,
        'Pending',
        requestId
      )
    );
    user.notifications.unshift({
      id: `notif-${crypto.randomUUID().slice(0, 6)}`,
      title: 'Withdrawal Submitted',
      body: `₱${amount.toLocaleString()} payout to ${user.payoutChannel} ${maskedAcc} is pending verification.`,
      time: 'Just now',
      read: false,
    });
    saveDatabase(db);
    res.json({ request: withdrawalReq, user: toPublicUser(user) });
  });

  app.post('/api/wallet/checkin', requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.authUser!;
    const todayKey = getManilaDateKey();
    if (user.lastCheckInDate === todayKey) {
      res.status(400).json({ error: 'Daily site shift check-in already completed today.' });
      return;
    }

    const reward = crypto.randomInt(2, 13);
    user.lastCheckInDate = todayKey;
    user.lastCheckInAmount = reward;
    user.availableBalance += reward;
    user.totalEarned += reward;
    user.ledger.unshift(
      createLedgerEntry('checkin', 'Daily Shift Check-in', 'Site Engineering Attendance', reward)
    );
    saveDatabase(db);
    res.json({ reward, user: toPublicUser(user) });
  });

  app.post('/api/units/purchase', requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.authUser!;
    const body = req.body as { unitId?: unknown };
    if (typeof body.unitId !== 'string') {
      res.status(400).json({ error: 'Equipment ID is required.' });
      return;
    }

    const spec = MACHINERY_UNITS.find((u) => u.id === body.unitId);
    if (!spec) {
      res.status(404).json({ error: 'Machinery unit not found.' });
      return;
    }

    if (user.availableBalance < spec.price) {
      res.status(400).json({
        error: `Insufficient balance. Need ₱${spec.price.toLocaleString()} (Available: ₱${user.availableBalance.toLocaleString()}).`,
      });
      return;
    }

    user.availableBalance -= spec.price;
    user.spinsRemaining += 1;

    const activeUnit: ActiveUnit = {
      id: `au-${crypto.randomUUID().slice(0, 8)}`,
      unitId: spec.id,
      code: spec.code,
      category: spec.category,
      price: spec.price,
      dailyYield: spec.dailyYield,
      durationDays: spec.durationDays,
      daysElapsed: 0,
      totalEarned: 0,
      purchasedAt: new Date().toISOString(),
      imageKey: spec.imageKey,
    };

    user.activeUnits.unshift(activeUnit);
    user.ledger.unshift(
      createLedgerEntry(
        'purchase',
        `Leased Equipment ${spec.code}`,
        `${spec.category} · ${spec.durationDays}d Contract`,
        -spec.price
      )
    );

    if (user.invitedByCode && Object.hasOwn(db.inviteToUserId, user.invitedByCode)) {
      const refUserId = db.inviteToUserId[user.invitedByCode];
      const refUser = Object.hasOwn(db.users, refUserId) ? db.users[refUserId] : undefined;
      if (refUser) {
        const comm = Math.round(spec.price * 0.3);
        refUser.availableBalance += comm;
        refUser.totalEarned += comm;
        refUser.spinsRemaining += 1;
        refUser.ledger.unshift(
          createLedgerEntry(
            'commission',
            'L1 Contractor Commission (30%)',
            `${user.displayName} leased ${spec.code} · +1 Works Vault Spin`,
            comm
          )
        );
        refUser.notifications.unshift({
          id: `notif-${crypto.randomUUID().slice(0, 6)}`,
          title: 'Crew Machinery Purchase Spin Earned',
          body: `${user.displayName} leased ${spec.code}. +₱${comm.toLocaleString()} commission and +1 Works Vault Peso spin credited.`,
          time: 'Just now',
          read: false,
        });
        const masked = `+63 ${user.mobile.slice(0, 3)}•••${user.mobile.slice(-4)}`;
        const member = refUser.teamMembers.find(
          (m) => m.id === user.id || m.mobileMasked === masked || m.label === user.displayName
        );
        if (member) {
          member.invested += spec.price;
          member.commissionEarned += comm;
          member.activeUnits += 1;
        }
      }
    }

    saveDatabase(db);
    res.json({ unit: activeUnit, user: toPublicUser(user) });
  });

  app.post('/api/units/claim', requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.authUser!;
    if (user.todayYield <= 0) {
      res.status(400).json({ error: 'No pending machinery lease yield to settle.' });
      return;
    }
    const amount = user.todayYield;
    user.availableBalance += amount;
    user.todayYield = 0;
    user.ledger.unshift(
      createLedgerEntry('yield', 'Site Lease Revenue Settled', 'Transferred to Available Balance', amount)
    );
    saveDatabase(db);
    res.json({ claimed: amount, user: toPublicUser(user) });
  });

  app.post('/api/wheel/spin', requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.authUser!;
    const hasBoughtMachinery = user.activeUnits.length > 0;
    const hasFriendBoughtMachinery = user.teamMembers.some(
      (m) => m.activeUnits > 0 || m.invested > 0
    );

    if (!hasBoughtMachinery && !hasFriendBoughtMachinery) {
      res.status(400).json({
        error:
          'Buy a machinery unit or invite a friend who buys a machinery unit to trigger a spin.',
      });
      return;
    }

    if (user.spinsRemaining <= 0) {
      res.status(400).json({
        error:
          'No spins remaining. Buy a machinery unit or invite a friend who buys machinery for +1 Peso spin.',
      });
      return;
    }

    user.spinsRemaining -= 1;
    const prizeIndex = 1;
    const amount = WHEEL_PRIZES[prizeIndex] ?? 40;
    user.availableBalance += amount;
    user.totalEarned += amount;
    user.ledger.unshift(
      createLedgerEntry('spin', 'Works Vault Peso Spin', `Cash Prize · ₱${amount.toLocaleString()}`, amount)
    );
    saveDatabase(db);
    res.json({ prizeIndex, amount, user: toPublicUser(user) });
  });

  app.post('/api/team/claim-node', requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.authUser!;
    const body = req.body as { node?: unknown };
    const nodeNum = typeof body.node === 'number' ? body.node : NaN;
    const tierSpec = SITE_CAPACITY_TIERS.find((n) => n.node === nodeNum);
    if (!tierSpec) {
      res.status(404).json({ error: 'Site capacity tier not found.' });
      return;
    }

    const teamInvested = user.teamMembers.reduce((sum, m) => sum + m.invested, 0);
    if (teamInvested < tierSpec.target) {
      res.status(400).json({ error: 'Contractor crew volume target not yet reached for this tier.' });
      return;
    }

    if (user.claimedNodes.includes(nodeNum)) {
      res.status(400).json({ error: 'Tier bonus already claimed.' });
      return;
    }

    user.claimedNodes.push(nodeNum);
    user.availableBalance += tierSpec.reward;
    user.totalEarned += tierSpec.reward;
    user.ledger.unshift(
      createLedgerEntry(
        'bonus',
        `Site Tier 0${nodeNum} Bonus`,
        `${tierSpec.title} Engineering Milestone`,
        tierSpec.reward
      )
    );
    saveDatabase(db);
    res.json({ reward: tierSpec.reward, user: toPublicUser(user) });
  });

  app.post('/api/profile/update', requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.authUser!;
    const body = req.body as {
      displayName?: unknown;
      payoutChannel?: unknown;
      payoutAccountNumber?: unknown;
      payoutAccountName?: unknown;
    };

    if (typeof body.displayName === 'string') {
      const cleaned = body.displayName.trim().slice(0, 40);
      if (cleaned.length < 2) {
        res.status(400).json({ error: 'Display name must be at least 2 characters.' });
        return;
      }
      user.displayName = cleaned;
    }

    if (body.payoutChannel === 'GCash' || body.payoutChannel === 'Maya') {
      user.payoutChannel = body.payoutChannel;
    }

    if (typeof body.payoutAccountNumber === 'string') {
      const digits = body.payoutAccountNumber.replace(/\D/g, '');
      if (digits.length < 10 || digits.length > 13) {
        res.status(400).json({ error: 'Enter a valid GCash or Maya mobile number.' });
        return;
      }
      user.payoutAccountNumber = digits;
    }

    if (typeof body.payoutAccountName === 'string') {
      const cleanedAccName = body.payoutAccountName.trim().slice(0, 50);
      if (cleanedAccName.length < 2) {
        res.status(400).json({ error: 'Account holder name is required.' });
        return;
      }
      user.payoutAccountName = cleanedAccName;
    }

    saveDatabase(db);
    res.json({ user: toPublicUser(user) });
  });

  app.post('/api/profile/gift-code', requireAuth, voucherLimiter, (req: AuthedRequest, res: Response) => {
    const user = req.authUser!;
    const body = req.body as { code?: unknown };
    if (typeof body.code !== 'string' || !body.code.trim()) {
      res.status(400).json({ error: 'Enter an official voucher code.' });
      return;
    }

    const code = body.code.trim().toUpperCase().slice(0, 24);
    const voucherRewards = getEffectiveVoucherRewards();
    const rewardMeta = Object.hasOwn(voucherRewards, code) ? voucherRewards[code] : undefined;
    if (!rewardMeta) {
      res.status(404).json({
        error: 'Invalid or expired voucher code.',
      });
      return;
    }

    db.voucherRedemptions ??= {};
    const claims = Object.hasOwn(db.voucherRedemptions, code) ? db.voucherRedemptions[code] : [];

    if (user.redeemedGiftCodes.includes(code) || claims.includes(user.id)) {
      res.status(400).json({ error: 'Voucher code already redeemed on this account.' });
      return;
    }

    if (claims.length >= MAX_VOUCHER_CLAIMS) {
      res.status(400).json({ error: 'This voucher code has reached its 10-person limit.' });
      return;
    }

    claims.push(user.id);
    db.voucherRedemptions[code] = claims;
    user.redeemedGiftCodes.push(code);
    user.availableBalance += rewardMeta.amount;
    user.totalEarned += rewardMeta.amount;
    user.ledger.unshift(
      createLedgerEntry('gift', `Voucher: ${code}`, 'Official Voucher Credit', rewardMeta.amount)
    );
    saveDatabase(db);
    res.json({
      amount: rewardMeta.amount,
      remainingSlots: MAX_VOUCHER_CLAIMS - claims.length,
      user: toPublicUser(user),
    });
  });

  app.post('/api/profile/notifications/read', requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.authUser!;
    user.notifications = user.notifications.map((n) => ({ ...n, read: true }));
    saveDatabase(db);
    res.json({ user: toPublicUser(user) });
  });

  // Contractor Customer Service Desk Routes
  app.get('/api/support/tickets', requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.authUser!;
    const tickets = (db.supportTickets ?? [])
      .filter((t) => t.userId === user.id)
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
    res.json({ tickets });
  });

  app.post('/api/support/tickets', requireAuth, supportLimiter, (req: AuthedRequest, res: Response) => {
    const user = req.authUser!;
    const body = req.body as { subject?: unknown; message?: unknown };
    const subject =
      typeof body.subject === 'string' && body.subject.trim().length >= 2
        ? body.subject.trim().slice(0, 80)
        : 'Site Engineering Inquiry';
    const message = typeof body.message === 'string' ? body.message.trim().slice(0, 1000) : '';

    if (message.length < 3) {
      res.status(400).json({ error: 'Please describe your inquiry (at least 3 characters).' });
      return;
    }

    const now = new Date().toISOString();
    const ticket: SupportTicket = {
      id: `tkt-${crypto.randomUUID().slice(0, 8)}`,
      userId: user.id,
      userName: user.displayName,
      userMobile: user.mobile,
      subject,
      message,
      status: 'open',
      createdAt: now,
      updatedAt: now,
    };

    db.supportTickets ??= [];
    db.supportTickets.unshift(ticket);
    saveDatabase(db);
    res.status(201).json({ ticket });
  });

  // Restricted Admin Operations Routes (Authenticated mobile === OWNER_MOBILE only)
  app.get('/api/ops/dashboard', requireOwner, (_req: AuthedRequest, res: Response) => {
    res.json(buildOwnerDashboard());
  });

  app.post('/api/ops/promoter-code', requireOwner, (req: AuthedRequest, res: Response) => {
    const body = req.body as { inviteCode?: unknown };
    if (typeof body.inviteCode !== 'string') {
      res.status(400).json({ error: 'Invite code is required.' });
      return;
    }
    const cleaned = body.inviteCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);
    if (cleaned.length < 4) {
      res.status(400).json({ error: 'Promoter code must be 4–12 alphanumeric characters.' });
      return;
    }
    if (Object.hasOwn(db.inviteToUserId, cleaned)) {
      res.status(409).json({ error: 'Code already in use by a contractor account.' });
      return;
    }
    db.ownerAuth = { inviteCode: cleaned };
    saveDatabase(db);
    res.json({ ownerInviteCode: cleaned, dashboard: buildOwnerDashboard() });
  });

  app.post('/api/ops/deposits/:id/decision', requireOwner, (req: AuthedRequest, res: Response) => {
    const id = req.params.id;
    const body = req.body as { decision?: unknown; note?: unknown };
    const decision = body.decision === 'approved' || body.decision === 'rejected' ? body.decision : null;
    if (!decision) {
      res.status(400).json({ error: 'Decision must be approved or rejected.' });
      return;
    }

    const reqItem = (db.depositRequests ?? []).find((d) => d.id === id);
    if (!reqItem) {
      res.status(404).json({ error: 'Deposit request not found.' });
      return;
    }
    if (reqItem.status !== 'pending') {
      res.status(400).json({ error: 'This deposit request has already been processed.' });
      return;
    }

    const note = typeof body.note === 'string' ? body.note.trim().slice(0, 160) : undefined;
    reqItem.status = decision;
    reqItem.reviewedAt = new Date().toISOString();
    if (note) {
      reqItem.note = note;
    }

    const user = Object.hasOwn(db.users, reqItem.userId) ? db.users[reqItem.userId] : undefined;
    if (user) {
      const ledgerEntry = user.ledger.find((l) => l.requestId === reqItem.id);
      if (decision === 'approved') {
        user.availableBalance += reqItem.amount;
        if (ledgerEntry) {
          ledgerEntry.status = 'Completed';
          ledgerEntry.subtitle = `Ref ${reqItem.referenceNumber} · Verified & Credited`;
        }
        user.notifications.unshift({
          id: `notif-${crypto.randomUUID().slice(0, 6)}`,
          title: `${reqItem.channel} Deposit Verified`,
          body: `₱${reqItem.amount.toLocaleString()} credited to your Available Balance.`,
          time: 'Just now',
          read: false,
        });
      } else {
        if (ledgerEntry) {
          ledgerEntry.status = 'Rejected';
          ledgerEntry.subtitle = note
            ? `Ref ${reqItem.referenceNumber} · Declined: ${note}`
            : `Ref ${reqItem.referenceNumber} · Verification Declined`;
        }
        user.notifications.unshift({
          id: `notif-${crypto.randomUUID().slice(0, 6)}`,
          title: `${reqItem.channel} Deposit Declined`,
          body: `Your ₱${reqItem.amount.toLocaleString()} deposit (${reqItem.referenceNumber}) was declined${note ? `: ${note}` : '.'}`,
          time: 'Just now',
          read: false,
        });
      }
    }

    saveDatabase(db);
    res.json({ dashboard: buildOwnerDashboard() });
  });

  app.post('/api/ops/withdrawals/:id/decision', requireOwner, (req: AuthedRequest, res: Response) => {
    const id = req.params.id;
    const body = req.body as { decision?: unknown; note?: unknown };
    const decision = body.decision === 'approved' || body.decision === 'rejected' ? body.decision : null;
    if (!decision) {
      res.status(400).json({ error: 'Decision must be approved or rejected.' });
      return;
    }

    const reqItem = (db.withdrawalRequests ?? []).find((w) => w.id === id);
    if (!reqItem) {
      res.status(404).json({ error: 'Withdrawal request not found.' });
      return;
    }
    if (reqItem.status !== 'pending') {
      res.status(400).json({ error: 'This withdrawal request has already been processed.' });
      return;
    }

    const note = typeof body.note === 'string' ? body.note.trim().slice(0, 160) : undefined;
    reqItem.status = decision;
    reqItem.reviewedAt = new Date().toISOString();
    if (note) {
      reqItem.note = note;
    }

    const user = Object.hasOwn(db.users, reqItem.userId) ? db.users[reqItem.userId] : undefined;
    if (user) {
      const ledgerEntry = user.ledger.find((l) => l.requestId === reqItem.id);
      const maskedAcc = `··${reqItem.accountNumber.slice(-4)}`;
      if (decision === 'approved') {
        if (ledgerEntry) {
          ledgerEntry.status = 'Completed';
          ledgerEntry.subtitle = `Sent to ${reqItem.channel} ${maskedAcc} · Completed`;
        }
        user.notifications.unshift({
          id: `notif-${crypto.randomUUID().slice(0, 6)}`,
          title: `${reqItem.channel} Withdrawal Sent`,
          body: `₱${reqItem.amount.toLocaleString()} payout has been released to ${reqItem.channel} ${maskedAcc}.`,
          time: 'Just now',
          read: false,
        });
      } else {
        user.availableBalance += reqItem.amount;
        if (ledgerEntry) {
          ledgerEntry.status = 'Rejected';
          ledgerEntry.subtitle = `Refunded to Balance · ${note || 'Request Declined'}`;
        }
        user.notifications.unshift({
          id: `notif-${crypto.randomUUID().slice(0, 6)}`,
          title: 'Withdrawal Declined & Refunded',
          body: `₱${reqItem.amount.toLocaleString()} was returned to your Available Balance${note ? `: ${note}` : '.'}`,
          time: 'Just now',
          read: false,
        });
      }
    }

    saveDatabase(db);
    res.json({ dashboard: buildOwnerDashboard() });
  });

  app.post('/api/ops/vouchers', requireOwner, (req: AuthedRequest, res: Response) => {
    const body = req.body as { code?: unknown; amount?: unknown };
    if (typeof body.code !== 'string') {
      res.status(400).json({ error: 'Voucher code is required.' });
      return;
    }
    const code = body.code.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 20);
    const amount =
      typeof body.amount === 'number' && Number.isFinite(body.amount) ? Math.round(body.amount) : NaN;
    if (code.length < 3) {
      res.status(400).json({ error: 'Voucher code must be 3–20 characters.' });
      return;
    }
    if (!Number.isFinite(amount) || amount < 10 || amount > 50000) {
      res.status(400).json({ error: 'Voucher reward must be between ₱10 and ₱50,000.' });
      return;
    }

    db.voucherCodes ??= buildDefaultVoucherMap();
    db.voucherCodes[code] = {
      amount,
      createdAt: Object.hasOwn(db.voucherCodes, code)
        ? db.voucherCodes[code].createdAt
        : new Date().toISOString(),
    };
    saveDatabase(db);
    res.status(201).json({ dashboard: buildOwnerDashboard() });
  });

  app.delete('/api/ops/vouchers/:code', requireOwner, (req: AuthedRequest, res: Response) => {
    const code = req.params.code.trim().toUpperCase();
    db.voucherCodes ??= {};
    if (!Object.hasOwn(db.voucherCodes, code)) {
      res.status(404).json({ error: 'Voucher code not found.' });
      return;
    }
    delete db.voucherCodes[code];
    saveDatabase(db);
    res.json({ dashboard: buildOwnerDashboard() });
  });

  app.post('/api/ops/support/:id/reply', requireOwner, (req: AuthedRequest, res: Response) => {
    const id = req.params.id;
    const body = req.body as { reply?: unknown; resolve?: unknown };
    const reply = typeof body.reply === 'string' ? body.reply.trim().slice(0, 1000) : '';
    if (reply.length < 2) {
      res.status(400).json({ error: 'Reply message is required.' });
      return;
    }

    const ticket = (db.supportTickets ?? []).find((t) => t.id === id);
    if (!ticket) {
      res.status(404).json({ error: 'Support ticket not found.' });
      return;
    }

    ticket.ownerReply = reply;
    ticket.status = body.resolve === false ? 'open' : 'resolved';
    ticket.updatedAt = new Date().toISOString();

    const user = Object.hasOwn(db.users, ticket.userId) ? db.users[ticket.userId] : undefined;
    if (user) {
      user.notifications.unshift({
        id: `notif-${crypto.randomUUID().slice(0, 6)}`,
        title: 'Engineering Desk Reply',
        body: `Reply on "${ticket.subject}": ${reply.slice(0, 100)}`,
        time: 'Just now',
        read: false,
      });
    }

    saveDatabase(db);
    res.json({ dashboard: buildOwnerDashboard() });
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`DM Consunji, Inc. server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
