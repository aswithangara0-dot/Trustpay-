import { useState } from 'react';
import {
  ArrowLeftRight,
  Building2,
  Check,
  Copy,
  Landmark,
  Search,
  Send,
  Smartphone,
  Wallet,
  X,
} from 'lucide-react';
import { formatINR, QUICK_CONTACTS } from '../data';
import { BankAccount, QuickContact, TxCategory } from '../types';
import { QrMatrixSvg } from './QrMatrixSvg';

export type ActiveModalType =
  | null
  | 'mobile'
  | 'bank'
  | 'self'
  | 'balance'
  | 'myqr'
  | 'topup';

interface TransferModalProps {
  modalType: ActiveModalType;
  userName: string;
  userUpiId: string;
  accounts: BankAccount[];
  verifiedBalanceAccountId: string | null;
  onClose: () => void;
  onRequestBalanceCheck: (accountId: string) => void;
  onInitiateTransfer: (payload: {
    title: string;
    subtitle: string;
    recipientUpi: string;
    amount: number;
    accountId: string;
    toSelfAccountId?: string;
    note?: string;
    category: TxCategory;
  }) => void;
}

export function TransferModal({
  modalType,
  userName,
  userUpiId,
  accounts,
  verifiedBalanceAccountId,
  onClose,
  onRequestBalanceCheck,
  onInitiateTransfer,
}: TransferModalProps) {
  const [search, setSearch] = useState('');
  const [selectedContact, setSelectedContact] = useState<QuickContact | null>(null);
  const [manualPhoneOrUpi, setManualPhoneOrUpi] = useState('');
  const [bankRecipientName, setBankRecipientName] = useState('');
  const [amount, setAmount] = useState('500');
  const [note, setNote] = useState('');
  const [fromAccountId, setFromAccountId] = useState<string>(
    accounts.find((a) => a.isPrimary)?.id ?? accounts[0]?.id ?? 'acc-hdfc'
  );
  const [toAccountId, setToAccountId] = useState<string>(
    accounts.find((a) => !a.isPrimary)?.id ?? accounts[1]?.id ?? 'acc-sbi'
  );
  const [copiedQr, setCopiedQr] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!modalType) return null;

  const filteredContacts = QUICK_CONTACTS.filter(
    (c) =>
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.phone.includes(search) ||
      c.upiId.toLowerCase().includes(search.toLowerCase())
  );

  const handleCopyUpi = () => {
    void navigator.clipboard?.writeText(userUpiId);
    setCopiedQr(true);
    setTimeout(() => setCopiedQr(false), 2000);
  };

  const handleSubmitTransfer = () => {
    const amt = Number(amount);
    if (!Number.isFinite(amt) || amt <= 0) {
      setError('Enter an amount greater than ₹0');
      return;
    }

    if (modalType === 'mobile') {
      const targetName =
        selectedContact?.name ?? (manualPhoneOrUpi.trim() ? `+91 ${manualPhoneOrUpi.trim()}` : '');
      const targetUpi =
        selectedContact?.upiId ??
        (manualPhoneOrUpi.trim() ? `${manualPhoneOrUpi.trim()}@trustpay` : '');
      if (!selectedContact && !/^\d{10}$/.test(manualPhoneOrUpi.trim())) {
        setError('Pick a contact or enter a 10-digit mobile number');
        return;
      }
      onInitiateTransfer({
        title: targetName,
        subtitle: 'Mobile Number Transfer',
        recipientUpi: targetUpi,
        amount: amt,
        accountId: fromAccountId,
        note: note.trim() || undefined,
        category: 'transfer',
      });
      return;
    }

    if (modalType === 'bank') {
      const cleanUpi = manualPhoneOrUpi.trim();
      if (!cleanUpi || (!cleanUpi.includes('@') && cleanUpi.length < 8)) {
        setError('Enter a valid UPI ID (e.g. name@okhdfc) or Bank Account Number');
        return;
      }
      onInitiateTransfer({
        title: bankRecipientName.trim() || cleanUpi.split('@')[0].toUpperCase(),
        subtitle: cleanUpi.includes('@') ? 'UPI ID Transfer' : 'Bank Account IMPS/UPI',
        recipientUpi: cleanUpi,
        amount: amt,
        accountId: fromAccountId,
        note: note.trim() || undefined,
        category: 'transfer',
      });
      return;
    }

    if (modalType === 'self') {
      if (fromAccountId === toAccountId) {
        setError('Choose two different linked accounts for Self Transfer');
        return;
      }
      const dest = accounts.find((a) => a.id === toAccountId);
      onInitiateTransfer({
        title: `Self Transfer → ${dest?.shortName ?? 'Account'}`,
        subtitle: `${dest?.bankName} (${dest?.maskedNumber})`,
        recipientUpi: dest?.upiId ?? userUpiId,
        amount: amt,
        accountId: fromAccountId,
        toSelfAccountId: toAccountId,
        category: 'self',
      });
      return;
    }

    if (modalType === 'topup') {
      const walletAcc = accounts.find((a) => a.accountType === 'Wallet');
      if (!walletAcc || fromAccountId === walletAcc.id) {
        setError('Select a bank account (HDFC, SBI, or ICICI) to top up Wallet');
        return;
      }
      onInitiateTransfer({
        title: 'TrustPay Wallet Top-Up',
        subtitle: 'Added to UPI Lite Wallet',
        recipientUpi: walletAcc.upiId,
        amount: amt,
        accountId: fromAccountId,
        toSelfAccountId: walletAcc.id,
        category: 'self',
      });
    }
  };

  const titles: Record<Exclude<ActiveModalType, null>, string> = {
    mobile: 'Send Money to Mobile Number',
    bank: 'Transfer to Bank / UPI ID',
    self: 'Transfer Between Self Accounts',
    balance: 'Check Linked Bank Balances',
    myqr: 'My TrustPay Receive QR',
    topup: 'Add Money to TrustPay Wallet',
  };

  return (
    <div
      className="fixed inset-0 z-40 bg-slate-950/65 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg bg-white rounded-t-3xl sm:rounded-3xl overflow-hidden shadow-2xl border border-slate-200 max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-[#5F259F] text-white px-5 py-4 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            {modalType === 'mobile' && <Smartphone className="w-5 h-5" />}
            {modalType === 'bank' && <Building2 className="w-5 h-5" />}
            {modalType === 'self' && <ArrowLeftRight className="w-5 h-5" />}
            {modalType === 'balance' && <Landmark className="w-5 h-5" />}
            {modalType === 'topup' && <Wallet className="w-5 h-5" />}
            <h3 className="text-base font-bold">{titles[modalType]}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4">
          {/* MY QR VIEW */}
          {modalType === 'myqr' && (
            <div className="text-center space-y-4 py-2">
              <div>
                <p className="text-lg font-extrabold text-slate-900">{userName}</p>
                <p className="text-xs text-slate-500">
                  Scan with TrustPay, PhonePe, Google Pay or BHIM UPI
                </p>
              </div>
              <div className="inline-block p-3 rounded-2xl bg-[#F3ECFA] border border-purple-200">
                <QrMatrixSvg value={`upi://pay?pa=${userUpiId}&pn=${userName}`} size={200} />
              </div>
              <div className="flex items-center justify-center gap-2">
                <span className="font-mono text-xs font-bold text-slate-700">{userUpiId}</span>
                <button
                  type="button"
                  onClick={handleCopyUpi}
                  className="px-3 py-1.5 rounded-lg bg-[#F3ECFA] text-[#5F259F] text-xs font-bold inline-flex items-center gap-1"
                >
                  {copiedQr ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedQr ? 'Copied' : 'Copy UPI ID'}</span>
                </button>
              </div>
            </div>
          )}

          {/* CHECK BALANCE VIEW */}
          {modalType === 'balance' && (
            <div className="space-y-3">
              <p className="text-xs text-slate-500">
                Tap any bank account below and verify your 4-digit UPI PIN to view live balance.
              </p>
              {accounts.map((acc) => {
                const isRevealed = verifiedBalanceAccountId === acc.id;
                return (
                  <div
                    key={acc.id}
                    className="p-4 rounded-2xl border border-slate-200 bg-slate-50 flex items-center justify-between gap-3"
                  >
                    <div>
                      <p className="text-sm font-bold text-slate-900">
                        {acc.bankName} · {acc.maskedNumber}
                      </p>
                      <p className="text-xs text-slate-500 font-mono">
                        {acc.accountType} · {acc.upiId}
                      </p>
                    </div>
                    {isRevealed ? (
                      <div className="text-right">
                        <p className="text-[11px] font-semibold text-emerald-700">Available</p>
                        <p className="text-lg font-extrabold text-slate-900 font-mono tabular-nums">
                          {formatINR(acc.balance)}
                        </p>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onRequestBalanceCheck(acc.id)}
                        className="px-3.5 py-2 rounded-xl bg-[#5F259F] hover:bg-[#451878] text-white text-xs font-bold whitespace-nowrap shrink-0"
                      >
                        Check Balance
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* MOBILE TRANSFER VIEW */}
          {modalType === 'mobile' && (
            <>
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search saved contact or enter 10-digit mobile"
                  className="w-full h-11 pl-10 pr-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#5F259F]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2 max-h-40 overflow-y-auto">
                {filteredContacts.map((c) => {
                  const active = selectedContact?.id === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        setSelectedContact(c);
                        setManualPhoneOrUpi('');
                        setError(null);
                      }}
                      className={`p-2.5 rounded-xl border text-left flex items-center gap-2.5 transition-all ${
                        active
                          ? 'border-[#5F259F] bg-[#F3ECFA]'
                          : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <span className="w-8 h-8 rounded-full bg-[#5F259F] text-white text-xs font-bold flex items-center justify-center shrink-0">
                        {c.initials}
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 truncate">{c.name}</p>
                        <p className="text-[11px] font-mono text-slate-500 truncate">{c.phone}</p>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Or Enter New 10-Digit Mobile Number
                </label>
                <input
                  type="tel"
                  maxLength={10}
                  value={manualPhoneOrUpi}
                  onChange={(e) => {
                    setManualPhoneOrUpi(e.target.value.replace(/\D/g, ''));
                    setSelectedContact(null);
                  }}
                  placeholder="e.g. 9845012345"
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-200 font-mono text-sm focus:outline-none focus:border-[#5F259F]"
                />
              </div>
            </>
          )}

          {/* BANK / UPI ID TRANSFER VIEW */}
          {modalType === 'bank' && (
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Recipient UPI ID or Bank Account No.
                </label>
                <input
                  type="text"
                  value={manualPhoneOrUpi}
                  onChange={(e) => setManualPhoneOrUpi(e.target.value)}
                  placeholder="e.g. ananya.verma@okhdfc"
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-200 font-mono text-sm focus:outline-none focus:border-[#5F259F]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Beneficiary Name (Optional)
                </label>
                <input
                  type="text"
                  value={bankRecipientName}
                  onChange={(e) => setBankRecipientName(e.target.value)}
                  placeholder="Auto-verified from UPI handle"
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#5F259F]"
                />
              </div>
            </div>
          )}

          {/* SELF ACCOUNT OR WALLET TOPUP */}
          {(modalType === 'self' || modalType === 'topup') && (
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  From Account
                </label>
                <select
                  value={fromAccountId}
                  onChange={(e) => setFromAccountId(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl border border-slate-200 text-xs font-semibold bg-white"
                >
                  {accounts.map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      {acc.bankName} ({acc.maskedNumber}) — {formatINR(acc.balance)}
                    </option>
                  ))}
                </select>
              </div>
              {modalType === 'self' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    To Destination Account
                  </label>
                  <select
                    value={toAccountId}
                    onChange={(e) => setToAccountId(e.target.value)}
                    className="w-full h-11 px-3 rounded-xl border border-slate-200 text-xs font-semibold bg-white"
                  >
                    {accounts.map((acc) => (
                      <option key={acc.id} value={acc.id}>
                        {acc.bankName} ({acc.maskedNumber}) — {formatINR(acc.balance)}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          )}

          {/* Shared Amount & Submit for transfer modals */}
          {modalType !== 'balance' && modalType !== 'myqr' && (
            <div className="space-y-3 pt-2 border-t border-slate-100">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Amount (INR)
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={amount}
                    onChange={(e) => {
                      setAmount(e.target.value);
                      setError(null);
                    }}
                    className="w-full h-11 px-3.5 rounded-xl border border-slate-200 font-mono text-base font-extrabold focus:outline-none focus:border-[#5F259F]"
                  />
                </div>
                {(modalType === 'mobile' || modalType === 'bank') && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Debit Bank / Wallet
                    </label>
                    <select
                      value={fromAccountId}
                      onChange={(e) => setFromAccountId(e.target.value)}
                      className="w-full h-11 px-3 rounded-xl border border-slate-200 text-xs font-semibold bg-white"
                    >
                      {accounts.map((acc) => (
                        <option key={acc.id} value={acc.id}>
                          {acc.shortName} ({acc.maskedNumber}) — {formatINR(acc.balance)}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {(modalType === 'mobile' || modalType === 'bank') && (
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Optional payment note"
                  className="w-full h-10 px-3.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-[#5F259F]"
                />
              )}

              {error && <p className="text-xs font-semibold text-rose-600">{error}</p>}

              <button
                type="button"
                onClick={handleSubmitTransfer}
                className="w-full h-12 rounded-2xl bg-[#5F259F] hover:bg-[#451878] text-white font-bold text-sm uppercase tracking-wide flex items-center justify-center gap-2 transition-colors"
              >
                <Send className="w-4 h-4" />
                <span>Pay {amount ? formatINR(Number(amount) || 0) : ''}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
