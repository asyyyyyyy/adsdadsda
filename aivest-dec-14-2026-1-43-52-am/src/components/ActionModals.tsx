import React, { useEffect, useState } from 'react';
import { Pencil, X } from 'lucide-react';
import {
  TeamMember,
  WalletTransaction,
  WithdrawalAccount,
  WithdrawalProvider,
} from '../types/dashboard';
import { formatCurrency } from '../utils/formatters';
import { WITHDRAWAL_FEE_PCT } from '../hooks/usePortfolioStore';

export type ActiveModal =
  | null
  | 'deposit'
  | 'withdraw'
  | 'gift'
  | 'account'
  | 'deposit-history'
  | 'withdraw-history'
  | 'team'
  | 'support'
  | 'about'
  | 'rules';

export interface OwnerWithdrawalItem {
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
}

interface ActionModalsProps {
  modal: ActiveModal;
  onClose: () => void;
  balance: number;
  hasPurchasedPlan: boolean;
  transactions: WalletTransaction[];
  teamMembers: TeamMember[];
  withdrawalAccount: WithdrawalAccount | null;
  onDeposit: (amount: number, method: string) => { ok: boolean; message: string };
  onWithdraw: (amount: number) => { ok: boolean; message: string };
  onRedeemGift: (code: string) => { ok: boolean; message: string };
  onUpdateAccount: (acct: WithdrawalAccount) => void;
  onSimulateInvite: (name: string, tierPrice: number) => { ok: boolean; message: string };
  onGoToPlans: () => void;
  onNotify: (msg: string, isError?: boolean) => void;
}

export const ActionModals: React.FC<ActionModalsProps> = ({
  modal,
  onClose,
  balance,
  hasPurchasedPlan,
  transactions,
  teamMembers,
  withdrawalAccount,
  onDeposit,
  onWithdraw,
  onRedeemGift,
  onUpdateAccount,
  onSimulateInvite,
  onGoToPlans,
  onNotify,
}) => {
  const [depositAmt, setDepositAmt] = useState('500');
  const [depositMethod, setDepositMethod] = useState('GCash');
  const [withdrawAmt, setWithdrawAmt] = useState('200');
  const [giftCode, setGiftCode] = useState('');
  const [acctForm, setAcctForm] = useState<WithdrawalAccount>({
    provider: withdrawalAccount?.provider ?? 'GCash',
    accountName: withdrawalAccount?.accountName ?? '',
    accountNumber: withdrawalAccount?.accountNumber ?? '',
  });
  const [isEditingInWithdraw, setIsEditingInWithdraw] = useState(false);
  const [friendName, setFriendName] = useState('Jamie Cruz');
  const [friendTier, setFriendTier] = useState(200);
  const [supportMsg, setSupportMsg] = useState('');

  useEffect(() => {
    setAcctForm({
      provider: withdrawalAccount?.provider ?? 'GCash',
      accountName: withdrawalAccount?.accountName ?? '',
      accountNumber: withdrawalAccount?.accountNumber ?? '',
    });
    if (modal === 'withdraw') {
      setIsEditingInWithdraw(!withdrawalAccount);
    } else {
      setIsEditingInWithdraw(false);
    }
    if (modal === 'gift') {
      setGiftCode('');
    }
  }, [modal, withdrawalAccount]);

  if (!modal) return null;

  const isFirstTimeWithdrawSetup = modal === 'withdraw' && !withdrawalAccount;

  const titles: Record<Exclude<ActiveModal, null>, string> = {
    deposit: 'Deposit Funds',
    withdraw: isFirstTimeWithdrawSetup
      ? 'Setup Withdrawal Info'
      : isEditingInWithdraw
      ? 'Edit Withdrawal Info'
      : 'Withdraw Funds',
    gift: 'Redeem Gift Code',
    account: 'Withdrawal Account',
    'deposit-history': 'Deposit History',
    'withdraw-history': 'Withdraw History',
    team: 'My Team',
    support: 'Customer Service',
    about: 'About Narra',
    rules: 'Platform Rules',
  };

  const handleSaveAccountForm = (e: React.FormEvent, closeAfter: boolean) => {
    e.preventDefault();
    const cleanName = acctForm.accountName.trim();
    const cleanNum = acctForm.accountNumber.trim();
    if (!cleanName || !cleanNum) {
      onNotify('Please enter both your full name and mobile number.', true);
      return;
    }
    onUpdateAccount({
      provider: acctForm.provider,
      accountName: cleanName,
      accountNumber: cleanNum,
    });
    onNotify('Withdrawal info saved.');
    setIsEditingInWithdraw(false);
    if (closeAfter) {
      onClose();
    }
  };

  const renderAccountForm = (closeAfter: boolean, allowCancel: boolean) => (
    <form onSubmit={(e) => handleSaveAccountForm(e, closeAfter)} className="space-y-4">
      <p className="text-xs text-slate-500 dark:text-slate-400">
        Choose GCash or Maya and enter your payout details. You can edit this anytime later.
      </p>

      <div>
        <label className="block text-xs font-medium text-slate-600 mb-1.5 dark:text-slate-400">
          Wallet Type
        </label>
        <div className="grid grid-cols-2 gap-2">
          {(['GCash', 'Maya'] as WithdrawalProvider[]).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setAcctForm((prev) => ({ ...prev, provider: mode }))}
              className={`rounded-xl border py-2.5 text-xs font-semibold transition-colors ${
                acctForm.provider === mode
                  ? 'border-[#0B6B5C] bg-[#E6F4F1] text-[#084D42] dark:border-emerald-500 dark:bg-emerald-950/50 dark:text-emerald-300'
                  : 'border-slate-200 text-slate-600 dark:border-emerald-900/50 dark:text-slate-300'
              }`}
            >
              {mode}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label htmlFor="wd-acct-num" className="block text-xs font-medium text-slate-600 mb-1 dark:text-slate-400">
          {acctForm.provider} Number
        </label>
        <input
          id="wd-acct-num"
          type="tel"
          value={acctForm.accountNumber}
          onChange={(e) => setAcctForm((prev) => ({ ...prev, accountNumber: e.target.value }))}
          placeholder="09XXXXXXXXX"
          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 font-mono text-sm text-[#0F1E1B] focus:border-[#0B6B5C] focus:outline-none dark:border-emerald-900/60 dark:bg-[#091210] dark:text-white"
          required
        />
      </div>

      <div>
        <label htmlFor="wd-acct-name" className="block text-xs font-medium text-slate-600 mb-1 dark:text-slate-400">
          Account Name
        </label>
        <input
          id="wd-acct-name"
          type="text"
          value={acctForm.accountName}
          onChange={(e) => setAcctForm((prev) => ({ ...prev, accountName: e.target.value }))}
          placeholder="Full name on account"
          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-[#0F1E1B] focus:border-[#0B6B5C] focus:outline-none dark:border-emerald-900/60 dark:bg-[#091210] dark:text-white"
          required
        />
      </div>

      <div className="flex gap-2">
        {allowCancel && (
          <button
            type="button"
            onClick={() => setIsEditingInWithdraw(false)}
            className="flex-1 rounded-xl border border-slate-200 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-emerald-900/60 dark:text-slate-300 dark:hover:bg-[#162722]"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          className="flex-1 rounded-xl bg-[#0B6B5C] py-3 text-sm font-semibold text-white hover:bg-[#084D42] transition-colors"
        >
          Okay
        </button>
      </div>
    </form>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="fixed inset-0 bg-[#071411]/55 backdrop-blur-xs" onClick={onClose} />

      <div className="relative z-10 w-full max-w-md rounded-t-3xl sm:rounded-2xl border border-emerald-950/10 bg-white p-6 shadow-xl dark:border-emerald-900/50 dark:bg-[#0E1A17] max-h-[85vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-base font-bold text-[#0F1E1B] dark:text-white">
            {titles[modal]}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-emerald-50 dark:text-slate-400 dark:hover:bg-[#162722]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {modal === 'deposit' && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const res = onDeposit(parseFloat(depositAmt), depositMethod);
              onNotify(res.message, !res.ok);
              if (res.ok) onClose();
            }}
            className="space-y-4"
          >
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5 dark:text-slate-400">
                Payment Channel
              </label>
              <div className="grid grid-cols-2 gap-2">
                {['GCash', 'Maya'].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setDepositMethod(m)}
                    className={`rounded-lg border py-2 text-xs font-semibold transition-colors ${
                      depositMethod === m
                        ? 'border-[#0B6B5C] bg-[#E6F4F1] text-[#084D42] dark:border-emerald-500 dark:bg-emerald-950/50 dark:text-emerald-300'
                        : 'border-slate-200 text-slate-600 dark:border-emerald-900/50 dark:text-slate-300'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="dep-amt" className="block text-xs font-medium text-slate-600 mb-1.5 dark:text-slate-400">
                Amount (PHP · Min ₱200)
              </label>
              <input
                id="dep-amt"
                type="number"
                min="200"
                step="any"
                value={depositAmt}
                onChange={(e) => setDepositAmt(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 font-mono text-sm font-semibold text-[#0F1E1B] tabular-nums focus:border-[#0B6B5C] focus:outline-none dark:border-emerald-900/60 dark:bg-[#091210] dark:text-white"
              />
              <div className="mt-2 grid grid-cols-4 gap-1.5">
                {[200, 500, 1000, 1500, 5000, 10000, 15000, 20000].map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setDepositAmt(String(v))}
                    className="rounded-lg border border-slate-200 py-1.5 font-mono text-xs font-medium text-slate-700 hover:bg-emerald-50/60 tabular-nums dark:border-emerald-900/50 dark:text-slate-300 dark:hover:bg-[#162722]"
                  >
                    ₱{v.toLocaleString()}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              className="w-full rounded-xl bg-[#0B6B5C] py-3 text-sm font-semibold text-white hover:bg-[#084D42] transition-colors"
            >
              Confirm Deposit
            </button>
          </form>
        )}

        {modal === 'withdraw' && (
          <>
            {!withdrawalAccount || isEditingInWithdraw ? (
              renderAccountForm(false, Boolean(withdrawalAccount))
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const res = onWithdraw(parseFloat(withdrawAmt));
                  onNotify(res.message, !res.ok);
                  if (res.ok) onClose();
                }}
                className="space-y-4"
              >
                <div className="rounded-xl border border-emerald-950/10 bg-[#F4F7F6] p-3.5 text-xs space-y-2 dark:border-emerald-900/50 dark:bg-[#091210]">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-slate-500 dark:text-slate-400">Receiving Account</span>
                      <p className="mt-0.5 font-semibold text-[#0F1E1B] dark:text-white">
                        {withdrawalAccount.provider} · {withdrawalAccount.accountName}
                      </p>
                      <p className="font-mono text-slate-600 dark:text-slate-300">
                        {withdrawalAccount.accountNumber}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsEditingInWithdraw(true)}
                      className="inline-flex items-center gap-1 rounded-lg border border-emerald-950/15 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#0B6B5C] hover:bg-emerald-50 dark:border-emerald-900/60 dark:bg-[#0E1A17] dark:text-emerald-400 dark:hover:bg-[#162722]"
                    >
                      <Pencil className="h-3 w-3" />
                      <span>Edit</span>
                    </button>
                  </div>
                  <div className="flex justify-between border-t border-emerald-950/10 pt-2 text-slate-500 dark:border-emerald-900/40 dark:text-slate-400">
                    <span>Available Balance</span>
                    <span className="font-mono font-semibold text-[#0F1E1B] tabular-nums dark:text-white">
                      {formatCurrency(balance, 'PHP')}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-500 dark:text-slate-400">
                    <span>Withdrawal Hours</span>
                    <span className="font-semibold text-[#0B6B5C] dark:text-emerald-400">
                      24 Hours Daily (Processing Review)
                    </span>
                  </div>
                </div>

                {!hasPurchasedPlan ? (
                  <div className="space-y-3">
                    <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
                      <p className="font-semibold">Plan Required Before Withdrawal</p>
                      <p className="mt-1 leading-relaxed">
                        You need to buy at least one plan on Home before you can withdraw funds.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={onGoToPlans}
                      className="w-full rounded-xl bg-[#0B6B5C] py-3 text-sm font-semibold text-white hover:bg-[#084D42] transition-colors"
                    >
                      Buy a Plan First
                    </button>
                  </div>
                ) : (
                  <>
                    <div>
                      <label htmlFor="wd-amt" className="block text-xs font-medium text-slate-600 mb-1.5 dark:text-slate-400">
                        Withdrawal Amount (PHP · Min ₱150 · {WITHDRAWAL_FEE_PCT}% Fee · 1/day)
                      </label>
                      <input
                        id="wd-amt"
                        type="number"
                        min="150"
                        step="any"
                        value={withdrawAmt}
                        onChange={(e) => setWithdrawAmt(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 font-mono text-sm font-semibold text-[#0F1E1B] tabular-nums focus:border-[#0B6B5C] focus:outline-none dark:border-emerald-900/60 dark:bg-[#091210] dark:text-white"
                      />
                      {Number.isFinite(parseFloat(withdrawAmt)) && parseFloat(withdrawAmt) >= 150 && (
                        <p className="mt-1.5 font-mono text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                          {WITHDRAWAL_FEE_PCT}% fee: ₱{Math.round((parseFloat(withdrawAmt) * WITHDRAWAL_FEE_PCT) / 100).toLocaleString()} · Net payout: ₱{Math.max(0, parseFloat(withdrawAmt) - Math.round((parseFloat(withdrawAmt) * WITHDRAWAL_FEE_PCT) / 100)).toLocaleString()}
                        </p>
                      )}
                    </div>

                    <button
                      type="submit"
                      className="w-full rounded-xl bg-[#0B6B5C] py-3 text-sm font-semibold text-white hover:bg-[#084D42] transition-colors"
                    >
                      Submit Withdrawal
                    </button>
                  </>
                )}
              </form>
            )}
          </>
        )}

        {modal === 'gift' && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const res = onRedeemGift(giftCode);
              onNotify(res.message, !res.ok);
              if (res.ok) {
                setGiftCode('');
                onClose();
              }
            }}
            className="space-y-4"
          >
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Enter the limited gift code announced in our official channel.
            </p>
            <input
              type="text"
              value={giftCode}
              onChange={(e) => setGiftCode(e.target.value)}
              placeholder="Enter gift code"
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 font-mono text-sm font-semibold uppercase text-[#0F1E1B] focus:border-[#0B6B5C] focus:outline-none dark:border-emerald-900/60 dark:bg-[#091210] dark:text-white"
            />
            <button
              type="submit"
              className="w-full rounded-xl bg-[#0B6B5C] py-3 text-sm font-semibold text-white hover:bg-[#084D42] transition-colors"
            >
              Claim Gift Code
            </button>
          </form>
        )}

        {modal === 'account' && renderAccountForm(true, false)}

        {(modal === 'deposit-history' || modal === 'withdraw-history') && (
          <div className="divide-y divide-slate-100 dark:divide-emerald-900/40">
            {transactions
              .filter((t) =>
                modal === 'deposit-history' ? t.type === 'Deposit' : t.type === 'Withdraw'
              )
              .map((tx) => (
                <div key={tx.id} className="flex items-center justify-between py-3 text-xs gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold text-[#0F1E1B] dark:text-white">{tx.title}</p>
                    <p className="text-slate-500 dark:text-slate-400">
                      {tx.timestamp} ·{' '}
                      <span
                        className={
                          tx.status === 'Processing'
                            ? 'font-semibold text-[#B45309] dark:text-amber-400'
                            : tx.status === 'Rejected'
                            ? 'font-semibold text-red-600 dark:text-red-400'
                            : 'font-semibold text-[#0B6B5C] dark:text-emerald-400'
                        }
                      >
                        {tx.status}
                      </span>
                    </p>
                  </div>
                  <span className="font-mono font-bold text-[#0B6B5C] tabular-nums shrink-0 dark:text-emerald-400">
                    {formatCurrency(tx.amount, 'PHP')}
                  </span>
                </div>
              ))}
            {transactions.filter((t) =>
              modal === 'deposit-history' ? t.type === 'Deposit' : t.type === 'Withdraw'
            ).length === 0 && (
              <p className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                No records yet.
              </p>
            )}
          </div>
        )}

        {modal === 'team' && (
          <div className="space-y-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const res = onSimulateInvite(friendName, friendTier);
                onNotify(res.message, !res.ok);
              }}
              className="rounded-xl border border-emerald-950/10 bg-[#F4F7F6] p-3 space-y-2.5 dark:border-emerald-900/50 dark:bg-[#091210]"
            >
              <p className="text-xs font-semibold text-[#0F1E1B] dark:text-emerald-100">
                Simulate Friend Joining (Level 1 · 5%)
              </p>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={friendName}
                  onChange={(e) => setFriendName(e.target.value)}
                  placeholder="Friend name"
                  className="flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-emerald-900/60 dark:bg-[#0E1A17] dark:text-white"
                />
                <select
                  value={friendTier}
                  onChange={(e) => setFriendTier(Number(e.target.value))}
                  className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs dark:border-emerald-900/60 dark:bg-[#0E1A17] dark:text-white"
                >
                  <option value={200}>₱200</option>
                  <option value={500}>₱500</option>
                  <option value={1000}>₱1,000</option>
                  <option value={1500}>₱1,500</option>
                  <option value={5000}>₱5,000</option>
                  <option value={10000}>₱10,000</option>
                  <option value={15000}>₱15,000</option>
                  <option value={20000}>₱20,000</option>
                </select>
                <button
                  type="submit"
                  className="rounded-lg bg-[#0B6B5C] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#084D42]"
                >
                  Add
                </button>
              </div>
            </form>

            <div className="divide-y divide-slate-100 dark:divide-emerald-900/40">
              {teamMembers.map((m) => (
                <div key={m.id} className="flex items-center justify-between py-2.5 text-xs">
                  <div>
                    <p className="font-semibold text-[#0F1E1B] dark:text-white">{m.name}</p>
                    <p className="text-slate-500 dark:text-slate-400">
                      Level {m.level} · Joined {m.joinedAt}
                    </p>
                  </div>
                  <span className="font-mono font-semibold text-[#0B6B5C] tabular-nums dark:text-emerald-400">
                    +{formatCurrency(m.commissionEarned, 'PHP')}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {modal === 'support' && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!supportMsg.trim()) return;
              onNotify('Support message received. Average reply time is under 15 minutes.');
              setSupportMsg('');
              onClose();
            }}
            className="space-y-4"
          >
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Need help with deposits, withdrawals, or plan payouts? Send a quick note below.
            </p>
            <textarea
              rows={3}
              value={supportMsg}
              onChange={(e) => setSupportMsg(e.target.value)}
              placeholder="Describe your question..."
              className="w-full rounded-xl border border-slate-200 bg-white p-3 text-xs text-[#0F1E1B] focus:border-[#0B6B5C] focus:outline-none dark:border-emerald-900/60 dark:bg-[#091210] dark:text-white"
              required
            />
            <button
              type="submit"
              className="w-full rounded-xl bg-[#0B6B5C] py-2.5 text-xs font-semibold text-white hover:bg-[#084D42]"
            >
              Send Message
            </button>
          </form>
        )}

        {modal === 'about' && (
          <div className="space-y-3 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            <p>
              <strong>Narra</strong> is an original Philippine Peso savings and daily-income plan platform built for transparent, mobile-first money management.
            </p>
            <p>
              Choose a plan on Home, track automatic 24-hour payouts in Products, view referrals in Invites, and manage Peso transfers in Wallet.
            </p>
          </div>
        )}

        {modal === 'rules' && (
          <div className="space-y-2.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            <p>01. New accounts receive a ₱20 welcome bonus. Minimum deposit is ₱200 and minimum withdrawal is ₱150.</p>
            <p>02. You must purchase at least one plan before withdrawing. Withdrawals are open 24 hours (1 request/day, 5% fee) and enter Processing until approved.</p>
            <p>03. Each active plan credits daily income automatically every 24 hours up to 100 days.</p>
            <p>04. Daily check-in awards ₱2 once per calendar day, and referral commissions (5% / 2% / 1%) credit on plan purchase.</p>
          </div>
        )}
      </div>
    </div>
  );
};
