import type {
  ActiveUnit,
  DepositRequest,
  OwnerDashboardData,
  PayoutChannel,
  SupportTicket,
  TransactionApprovalStatus,
  UserAccount,
  WithdrawalRequest,
} from '../types.ts';

let memoryToken: string | null = null;

export function setAuthToken(token: string | null): void {
  memoryToken = token;
}

export function getAuthToken(): string | null {
  return memoryToken;
}

async function apiRequest<T>(url: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  headers.set('X-Requested-With', 'XMLHttpRequest');
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (memoryToken) {
    headers.set('Authorization', `Bearer ${memoryToken}`);
  }

  const res = await fetch(url, {
    ...options,
    headers,
    credentials: 'include',
  });

  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export async function fetchSession(): Promise<{ user: UserAccount }> {
  return apiRequest<{ user: UserAccount }>('/api/me');
}

export async function loginAccount(payload: {
  mobile: string;
  password: string;
  rememberMe: boolean;
}): Promise<{ token: string; user: UserAccount }> {
  const res = await apiRequest<{ token: string; user: UserAccount }>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  setAuthToken(res.token);
  return res;
}

export async function registerAccount(payload: {
  mobile: string;
  password: string;
  inviteCode: string;
}): Promise<{ token: string; user: UserAccount }> {
  const res = await apiRequest<{ token: string; user: UserAccount }>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  setAuthToken(res.token);
  return res;
}

export async function loginDemoPartner(): Promise<{ token: string; user: UserAccount }> {
  const res = await apiRequest<{ token: string; user: UserAccount }>('/api/auth/demo', {
    method: 'POST',
  });
  setAuthToken(res.token);
  return res;
}

export async function logoutAccount(): Promise<void> {
  try {
    await apiRequest<{ ok: boolean }>('/api/auth/logout', { method: 'POST' });
  } finally {
    setAuthToken(null);
  }
}

export async function depositFunds(
  amount: number,
  channel: PayoutChannel,
  referenceNumber?: string
): Promise<{ request: DepositRequest; user: UserAccount }> {
  return apiRequest<{ request: DepositRequest; user: UserAccount }>('/api/wallet/deposit', {
    method: 'POST',
    body: JSON.stringify({ amount, channel, referenceNumber }),
  });
}

export async function withdrawFunds(
  amount: number
): Promise<{ request: WithdrawalRequest; user: UserAccount }> {
  return apiRequest<{ request: WithdrawalRequest; user: UserAccount }>('/api/wallet/withdraw', {
    method: 'POST',
    body: JSON.stringify({ amount }),
  });
}

export async function performCheckIn(): Promise<{ reward: number; user: UserAccount }> {
  return apiRequest<{ reward: number; user: UserAccount }>('/api/wallet/checkin', {
    method: 'POST',
  });
}

export async function purchaseEnergyUnit(unitId: string): Promise<{ unit: ActiveUnit; user: UserAccount }> {
  return apiRequest<{ unit: ActiveUnit; user: UserAccount }>('/api/units/purchase', {
    method: 'POST',
    body: JSON.stringify({ unitId }),
  });
}

export async function claimDailyYield(): Promise<{ claimed: number; user: UserAccount }> {
  return apiRequest<{ claimed: number; user: UserAccount }>('/api/units/claim', {
    method: 'POST',
  });
}

export async function spinEnergyWheel(): Promise<{ prizeIndex: number; amount: number; user: UserAccount }> {
  return apiRequest<{ prizeIndex: number; amount: number; user: UserAccount }>('/api/wheel/spin', {
    method: 'POST',
  });
}

export async function claimTeamNode(node: number): Promise<{ reward: number; user: UserAccount }> {
  return apiRequest<{ reward: number; user: UserAccount }>('/api/team/claim-node', {
    method: 'POST',
    body: JSON.stringify({ node }),
  });
}

export async function updateUserProfile(payload: {
  displayName?: string;
  payoutChannel?: PayoutChannel;
  payoutAccountNumber?: string;
  payoutAccountName?: string;
}): Promise<{ user: UserAccount }> {
  return apiRequest<{ user: UserAccount }>('/api/profile/update', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function redeemGiftCode(code: string): Promise<{ amount: number; user: UserAccount }> {
  return apiRequest<{ amount: number; user: UserAccount }>('/api/profile/gift-code', {
    method: 'POST',
    body: JSON.stringify({ code }),
  });
}

export async function markNotificationsRead(): Promise<{ user: UserAccount }> {
  return apiRequest<{ user: UserAccount }>('/api/profile/notifications/read', {
    method: 'POST',
  });
}

export async function fetchSupportTickets(): Promise<{ tickets: SupportTicket[] }> {
  return apiRequest<{ tickets: SupportTicket[] }>('/api/support/tickets');
}

export async function createSupportTicket(
  subject: string,
  message: string
): Promise<{ ticket: SupportTicket }> {
  return apiRequest<{ ticket: SupportTicket }>('/api/support/tickets', {
    method: 'POST',
    body: JSON.stringify({ subject, message }),
  });
}

// Restricted Admin Operations API (verified on server via authenticated owner mobile)
export async function fetchOwnerDashboard(): Promise<OwnerDashboardData> {
  return apiRequest<OwnerDashboardData>('/api/ops/dashboard');
}

export async function updateOwnerPromoterCode(inviteCode: string): Promise<{
  ownerInviteCode: string;
  dashboard: OwnerDashboardData;
}> {
  return apiRequest<{ ownerInviteCode: string; dashboard: OwnerDashboardData }>(
    '/api/ops/promoter-code',
    {
      method: 'POST',
      body: JSON.stringify({ inviteCode }),
    }
  );
}

export async function decideDepositRequest(
  id: string,
  decision: Exclude<TransactionApprovalStatus, 'pending'>,
  note?: string
): Promise<{ dashboard: OwnerDashboardData }> {
  return apiRequest<{ dashboard: OwnerDashboardData }>(
    `/api/ops/deposits/${encodeURIComponent(id)}/decision`,
    {
      method: 'POST',
      body: JSON.stringify({ decision, note }),
    }
  );
}

export async function decideWithdrawalRequest(
  id: string,
  decision: Exclude<TransactionApprovalStatus, 'pending'>,
  note?: string
): Promise<{ dashboard: OwnerDashboardData }> {
  return apiRequest<{ dashboard: OwnerDashboardData }>(
    `/api/ops/withdrawals/${encodeURIComponent(id)}/decision`,
    {
      method: 'POST',
      body: JSON.stringify({ decision, note }),
    }
  );
}

export async function saveOwnerVoucherCode(
  code: string,
  amount: number
): Promise<{ dashboard: OwnerDashboardData }> {
  return apiRequest<{ dashboard: OwnerDashboardData }>('/api/ops/vouchers', {
    method: 'POST',
    body: JSON.stringify({ code, amount }),
  });
}

export async function deleteOwnerVoucherCode(code: string): Promise<{ dashboard: OwnerDashboardData }> {
  return apiRequest<{ dashboard: OwnerDashboardData }>(
    `/api/ops/vouchers/${encodeURIComponent(code)}`,
    {
      method: 'DELETE',
    }
  );
}

export async function replySupportTicket(
  id: string,
  reply: string,
  resolve = true
): Promise<{ dashboard: OwnerDashboardData }> {
  return apiRequest<{ dashboard: OwnerDashboardData }>(
    `/api/ops/support/${encodeURIComponent(id)}/reply`,
    {
      method: 'POST',
      body: JSON.stringify({ reply, resolve }),
    }
  );
}
