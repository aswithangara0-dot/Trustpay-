import { useEffect, useState } from 'react';
import {
  ArrowLeftRight,
  Bike,
  Building2,
  Car,
  CarFront,
  CheckCircle2,
  Clock,
  CreditCard,
  Flame,
  Gift,
  HeartPulse,
  Home,
  Landmark,
  QrCode,
  ReceiptText,
  Shield,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Tv,
  Umbrella,
  Volume2,
  VolumeX,
  Wallet,
  Wifi,
  Zap,
} from 'lucide-react';
import { trustAudio } from './trustpay/audio';
import { BillsRechargeView } from './trustpay/components/BillsRechargeView';
import { HistoryRewardsView } from './trustpay/components/HistoryRewardsView';
import { InsuranceHub } from './trustpay/components/InsuranceHub';
import { ScanPayView } from './trustpay/components/ScanPayView';
import { ActiveModalType, TransferModal } from './trustpay/components/TransferModal';
import { UpiPinModal } from './trustpay/components/UpiPinModal';
import {
  WebsiteHero,
  WebsiteTrustAndMerchantSection,
} from './trustpay/components/WebsiteSections';
import {
  DEFAULT_TRUSTPAY_STATE,
  formatINR,
  generateUtr,
  QUICK_CONTACTS,
  TRUSTPAY_INSURANCE_BANNER,
} from './trustpay/data';
import {
  InsuranceCategory,
  InsurancePolicy,
  TransactionRecord,
  TrustPayState,
  TrustPayTab,
  TxCategory,
} from './trustpay/types';

const STORAGE_KEY = 'trustpay_state_v1';

function loadTrustPayState(): TrustPayState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_TRUSTPAY_STATE;
    const parsed = JSON.parse(raw) as Partial<TrustPayState>;
    return {
      ...DEFAULT_TRUSTPAY_STATE,
      ...parsed,
      accounts: Array.isArray(parsed.accounts) ? parsed.accounts : DEFAULT_TRUSTPAY_STATE.accounts,
      transactions: Array.isArray(parsed.transactions)
        ? parsed.transactions
        : DEFAULT_TRUSTPAY_STATE.transactions,
      policies: Array.isArray(parsed.policies) ? parsed.policies : DEFAULT_TRUSTPAY_STATE.policies,
      rewards: Array.isArray(parsed.rewards) ? parsed.rewards : DEFAULT_TRUSTPAY_STATE.rewards,
    };
  } catch {
    return DEFAULT_TRUSTPAY_STATE;
  }
}

type PendingAction =
  | {
      kind: 'payment';
      title: string;
      subtitle: string;
      recipientUpi: string;
      amount: number;
      accountId: string;
      toSelfAccountId?: string;
      note?: string;
      category: TxCategory;
    }
  | {
      kind: 'policy';
      category: InsuranceCategory;
      planName: string;
      insurer: string;
      sumInsured: string;
      premiumTotal: number;
      insuredTarget: string;
      accountId: string;
    }
  | {
      kind: 'balance';
      accountId: string;
    };

export default function App() {
  const [state, setState] = useState<TrustPayState>(loadTrustPayState);
  const [activeTab, setActiveTab] = useState<TrustPayTab>('home');
  const [billSection, setBillSection] = useState<
    'mobile' | 'dth' | 'electricity' | 'creditcard' | 'fastag' | 'broadband' | 'cylinder'
  >('mobile');
  const [activeModal, setActiveModal] = useState<ActiveModalType>(null);
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);
  const [verifiedBalanceAccountId, setVerifiedBalanceAccountId] = useState<string | null>(null);
  const [receiptPopup, setReceiptPopup] = useState<{
    title: string;
    amount: number;
    utr: string;
    cashbackEarned?: number;
    extraLine?: string;
  } | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [muted, setMuted] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota warnings
    }
  }, [state]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2800);
  };

  const handleToggleMute = () => {
    setMuted((prev) => {
      const next = !prev;
      trustAudio.muted = next;
      return next;
    });
  };

  const walletAccount =
    state.accounts.find((a) => a.accountType === 'Wallet') ?? state.accounts[state.accounts.length - 1];
  const primaryAccount = state.accounts.find((a) => a.isPrimary) ?? state.accounts[0];
  const unscratchedCount = state.rewards.filter((r) => !r.scratched).length;

  const executePendingAction = () => {
    if (!pendingAction) return;

    if (pendingAction.kind === 'balance') {
      setVerifiedBalanceAccountId(pendingAction.accountId);
      setPendingAction(null);
      return;
    }

    const sourceAcc = state.accounts.find((a) => a.id === pendingAction.accountId) ?? primaryAccount;
    const payAmount =
      pendingAction.kind === 'payment' ? pendingAction.amount : pendingAction.premiumTotal;

    if (sourceAcc.balance < payAmount) {
      setPendingAction(null);
      showToast(`Insufficient balance in ${sourceAcc.bankName} (${formatINR(sourceAcc.balance)})`);
      return;
    }

    const utr = generateUtr();
    const nowLabel = 'Just now';

    if (pendingAction.kind === 'payment') {
      const earnsReward = payAmount >= 50 && pendingAction.category !== 'self';
      const rewardAmount = earnsReward ? [10, 15, 20, 25, 35][Math.floor(Math.random() * 5)] : 0;

      const newTx: TransactionRecord = {
        id: `tx-${Date.now()}`,
        utr,
        title: pendingAction.title,
        subtitle: pendingAction.subtitle,
        recipientUpi: pendingAction.recipientUpi,
        category: pendingAction.category,
        direction: 'debit',
        amount: payAmount,
        accountId: sourceAcc.id,
        accountLabel: `${sourceAcc.shortName} ${sourceAcc.maskedNumber}`,
        timestamp: nowLabel,
        status: 'Success',
        note: pendingAction.note,
      };

      setState((prev) => ({
        ...prev,
        accounts: prev.accounts.map((acc) => {
          if (acc.id === sourceAcc.id) {
            return { ...acc, balance: acc.balance - payAmount };
          }
          if (pendingAction.toSelfAccountId && acc.id === pendingAction.toSelfAccountId) {
            return { ...acc, balance: acc.balance + payAmount };
          }
          return acc;
        }),
        transactions: [newTx, ...prev.transactions],
        rewards: earnsReward
          ? [
              {
                id: `rew-${Date.now()}`,
                title: 'TrustPay Cashback Card',
                amount: rewardAmount,
                scratched: false,
                earnedFrom: pendingAction.title,
                createdAt: 'Just now',
              },
              ...prev.rewards,
            ]
          : prev.rewards,
      }));

      trustAudio.playSuccessChime();
      setActiveModal(null);
      setPendingAction(null);
      setReceiptPopup({
        title: pendingAction.title,
        amount: payAmount,
        utr,
        cashbackEarned: earnsReward ? rewardAmount : undefined,
      });
      return;
    }

    // Issue Digital Insurance Policy
    if (pendingAction.kind === 'policy') {
      const prefix = pendingAction.category.slice(0, 2).toUpperCase();
      const policyNumber = `TP-${prefix}-2026-${Math.floor(10000 + Math.random() * 89999)}`;
      const newPolicy: InsurancePolicy = {
        id: `pol-${Date.now()}`,
        policyNumber,
        category: pendingAction.category,
        planName: pendingAction.planName,
        insurer: pendingAction.insurer,
        sumInsured: pendingAction.sumInsured,
        premiumPaid: pendingAction.premiumTotal,
        insuredTarget: pendingAction.insuredTarget,
        startDate: '10 Dec 2026',
        expiryDate: '09 Dec 2027',
        status: 'Active',
      };

      const newTx: TransactionRecord = {
        id: `tx-${Date.now()}`,
        utr,
        title: `${pendingAction.insurer.split(' ')[0]} · ${pendingAction.planName}`,
        subtitle: `Policy ${policyNumber} · ${pendingAction.insuredTarget}`,
        recipientUpi: 'insurance@trustpay',
        category: 'insurance',
        direction: 'debit',
        amount: pendingAction.premiumTotal,
        accountId: sourceAcc.id,
        accountLabel: `${sourceAcc.shortName} ${sourceAcc.maskedNumber}`,
        timestamp: nowLabel,
        status: 'Success',
      };

      setState((prev) => ({
        ...prev,
        accounts: prev.accounts.map((acc) =>
          acc.id === sourceAcc.id ? { ...acc, balance: acc.balance - pendingAction.premiumTotal } : acc
        ),
        transactions: [newTx, ...prev.transactions],
        policies: [newPolicy, ...prev.policies],
      }));

      trustAudio.playSuccessChime();
      setPendingAction(null);
      setReceiptPopup({
        title: pendingAction.planName,
        amount: pendingAction.premiumTotal,
        utr,
        extraLine: `Policy Issued: ${policyNumber}`,
      });
    }
  };

  const handleScratchReward = (rewardId: string) => {
    const card = state.rewards.find((r) => r.id === rewardId);
    if (!card || card.scratched) return;

    trustAudio.playSuccessChime();
    const tx: TransactionRecord = {
      id: `tx-cb-${Date.now()}`,
      utr: generateUtr(),
      title: 'TrustPay Cashback Reward',
      subtitle: `Credited to Wallet · ${card.earnedFrom}`,
      recipientUpi: 'rewards@trustpay',
      category: 'cashback',
      direction: 'credit',
      amount: card.amount,
      accountId: walletAccount.id,
      accountLabel: 'TrustPay Wallet',
      timestamp: 'Just now',
      status: 'Success',
    };

    setState((prev) => ({
      ...prev,
      accounts: prev.accounts.map((acc) =>
        acc.id === walletAccount.id ? { ...acc, balance: acc.balance + card.amount } : acc
      ),
      rewards: prev.rewards.map((r) => (r.id === rewardId ? { ...r, scratched: true } : r)),
      transactions: [tx, ...prev.transactions],
    }));

    showToast(`+${formatINR(card.amount)} Cashback credited to TrustPay Wallet!`);
  };

  const pendingAccount =
    pendingAction && 'accountId' in pendingAction
      ? state.accounts.find((a) => a.id === pendingAction.accountId) ?? primaryAccount
      : primaryAccount;

  return (
    <div className="min-h-screen bg-[#F4F5F8] text-slate-900 pb-24 lg:pb-10">
      {/* PhonePe-Purple 3-Zone Top Bar */}
      <header className="sticky top-0 z-30 bg-[#5F259F] text-white shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-element Wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('home')}
            className="text-xl font-extrabold tracking-tight text-white whitespace-nowrap shrink-0 flex items-center gap-2"
          >
            <span className="w-8 h-8 rounded-xl bg-white text-[#5F259F] font-extrabold text-lg flex items-center justify-center">
              T
            </span>
            <span>TrustPay</span>
          </button>

          {/* Zone 2: Desktop Single-Line Navigation */}
          <nav className="hidden lg:flex items-center gap-6 text-sm font-semibold text-purple-100">
            {[
              { id: 'home' as const, label: 'Home' },
              { id: 'scan' as const, label: 'Scan & Pay' },
              { id: 'bills' as const, label: 'Recharges & Bills' },
              { id: 'insurance' as const, label: 'Insurance' },
              { id: 'history' as const, label: 'History' },
            ].map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'border-white text-white'
                      : 'border-transparent text-purple-200 hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Primary Action + Audio Mute */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleToggleMute}
              aria-label={muted ? 'Unmute payment sound' : 'Mute payment sound'}
              className="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors shrink-0"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => setActiveModal('myqr')}
              className="h-10 px-4 rounded-xl bg-white text-[#5F259F] hover:bg-purple-50 text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
            >
              <QrCode className="w-4 h-4" />
              <span>My QR</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Switch */}
      {activeTab === 'home' && (
        <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-8">
          {/* Editorial Website Hero */}
          <WebsiteHero
            userName={state.userName}
            userUpiId={state.userUpiId}
            walletBalanceFormatted={formatINR(walletAccount.balance)}
            onScanNow={() => setActiveTab('scan')}
            onExploreInsurance={() => setActiveTab('insurance')}
          />

          {/* Interactive Quick Money Transfers Hub */}
          <section className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-extrabold text-slate-900">Money Transfers &amp; Banking</h2>
                <p className="text-xs text-slate-500">
                  Instant UPI transfers across HDFC, SBI, ICICI &amp; TrustPay Wallet
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal('self')}
                className="text-xs font-bold text-[#5F259F] hover:underline inline-flex items-center gap-1"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
                <span>Self Account Transfer</span>
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                {
                  id: 'scan',
                  label: 'Scan & Pay',
                  sub: 'Camera BharatQR',
                  icon: QrCode,
                  onClick: () => setActiveTab('scan'),
                  primary: true,
                },
                {
                  id: 'mobile',
                  label: 'To Mobile Number',
                  sub: 'Pay Contacts Instantly',
                  icon: Smartphone,
                  onClick: () => setActiveModal('mobile'),
                },
                {
                  id: 'bank',
                  label: 'To Bank / UPI ID',
                  sub: 'IFSC or UPI Handle',
                  icon: Building2,
                  onClick: () => setActiveModal('bank'),
                },
                {
                  id: 'balance',
                  label: 'Check Bank Balance',
                  sub: 'PIN Protected Lookup',
                  icon: Landmark,
                  onClick: () => setActiveModal('balance'),
                },
              ].map((act) => {
                const Icon = act.icon;
                return (
                  <button
                    key={act.id}
                    type="button"
                    onClick={act.onClick}
                    className={`p-4 rounded-2xl border text-left transition-all flex flex-col justify-between gap-3 ${
                      act.primary
                        ? 'bg-[#5F259F] border-[#5F259F] text-white hover:bg-[#451878]'
                        : 'bg-[#F8F6FC] border-purple-100 hover:border-[#5F259F]/60 text-slate-900'
                    }`}
                  >
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                        act.primary ? 'bg-white/15 text-white' : 'bg-[#5F259F] text-white'
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-sm font-extrabold leading-tight">{act.label}</p>
                      <p
                        className={`text-[11px] mt-0.5 ${
                          act.primary ? 'text-purple-200' : 'text-slate-500'
                        }`}
                      >
                        {act.sub}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Secondary Action Strip: Wallet, Rewards, Active Policies */}
          <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <button
              type="button"
              onClick={() => setActiveModal('topup')}
              className="p-4 rounded-2xl bg-white border border-slate-200 hover:border-[#5F259F]/50 text-left flex items-center justify-between gap-3 shadow-sm transition-all"
            >
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-[#F3ECFA] text-[#5F259F] flex items-center justify-center shrink-0">
                  <Wallet className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-900">TrustPay Wallet · Add Money</p>
                  <p className="text-xs text-slate-500">
                    PIN-free fast checkout · {formatINR(walletAccount.balance)}
                  </p>
                </div>
              </div>
              <span className="text-xs font-bold text-[#5F259F]">Top Up</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('history')}
              className="p-4 rounded-2xl bg-white border border-slate-200 hover:border-[#5F259F]/50 text-left flex items-center justify-between gap-3 shadow-sm transition-all"
            >
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                  <Gift className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-900">Rewards &amp; Cashback</p>
                  <p className="text-xs text-slate-500">
                    {unscratchedCount > 0
                      ? `${unscratchedCount} Scratch Card${unscratchedCount > 1 ? 's' : ''} unlocked`
                      : 'View earned cashback'}
                  </p>
                </div>
              </div>
              <span className="text-xs font-bold text-[#5F259F]">Open</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('insurance')}
              className="p-4 rounded-2xl bg-white border border-slate-200 hover:border-[#5F259F]/50 text-left flex items-center justify-between gap-3 shadow-sm transition-all"
            >
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-900">My Active Policies</p>
                  <p className="text-xs text-slate-500">
                    {state.policies.length} active insurance shield{state.policies.length === 1 ? '' : 's'}
                  </p>
                </div>
              </div>
              <span className="text-xs font-bold text-[#5F259F]">Manage</span>
            </button>
          </section>

          {/* Main 12-Col Grid: Recharges/Bills + Insurance + Recent Contacts/Activity */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-8 space-y-6">
              {/* Recharge & Pay Bills Grid (PhonePe Signature Block) */}
              <section className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 shadow-sm">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-base font-extrabold text-slate-900">Recharge &amp; Pay Bills</h2>
                  <button
                    type="button"
                    onClick={() => {
                      setBillSection('mobile');
                      setActiveTab('bills');
                    }}
                    className="text-xs font-bold text-[#5F259F] hover:underline"
                  >
                    View All
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {[
                    { id: 'mobile' as const, label: 'Mobile Recharge', icon: Smartphone },
                    { id: 'dth' as const, label: 'DTH', icon: Tv },
                    { id: 'electricity' as const, label: 'Electricity', icon: Zap },
                    { id: 'creditcard' as const, label: 'Credit Card Bill', icon: CreditCard },
                    { id: 'fastag' as const, label: 'FASTag Recharge', icon: CarFront },
                    { id: 'broadband' as const, label: 'Broadband Wi-Fi', icon: Wifi },
                    { id: 'cylinder' as const, label: 'Book Cylinder', icon: Flame },
                    { id: 'electricity' as const, label: 'All BBPS Bills', icon: ReceiptText },
                  ].map((item, idx) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={`${item.label}-${idx}`}
                        type="button"
                        onClick={() => {
                          setBillSection(item.id);
                          setActiveTab('bills');
                        }}
                        className="p-3.5 rounded-2xl border border-slate-100 hover:border-[#5F259F]/50 hover:bg-[#F3ECFA]/50 text-left flex flex-col items-start gap-2.5 transition-all"
                      >
                        <div className="w-10 h-10 rounded-xl bg-[#F3ECFA] text-[#5F259F] flex items-center justify-center">
                          <Icon className="w-5 h-5" />
                        </div>
                        <span className="text-xs font-bold text-slate-800">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Insurance Section on Home */}
              <section className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
                <div className="p-5 sm:p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-base font-extrabold text-slate-900">TrustPay Insurance</h2>
                      <p className="text-xs text-slate-500">
                        Bike, Car, Health &amp; Term Life Protection
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab('insurance')}
                      className="text-xs font-bold text-[#5F259F] hover:underline"
                    >
                      Explore Plans
                    </button>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {[
                      { label: 'Bike', sub: 'From ₹499/yr', icon: Bike },
                      { label: 'Car', sub: '7,500+ Garages', icon: Car },
                      { label: 'Health', sub: '80D Tax Saver', icon: HeartPulse },
                      { label: 'Term Life', sub: '₹1 Cr Cover', icon: Umbrella },
                    ].map((ins) => {
                      const Icon = ins.icon;
                      return (
                        <button
                          key={ins.label}
                          type="button"
                          onClick={() => setActiveTab('insurance')}
                          className="p-3.5 rounded-2xl border border-slate-100 hover:border-[#5F259F]/50 hover:bg-[#F3ECFA]/50 text-left space-y-2 transition-all"
                        >
                          <div className="w-10 h-10 rounded-xl bg-[#5F259F] text-white flex items-center justify-center">
                            <Icon className="w-5 h-5" />
                          </div>
                          <div>
                            <p className="text-xs font-bold text-slate-900">{ins.label}</p>
                            <p className="text-[11px] text-slate-500">{ins.sub}</p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div
                  onClick={() => setActiveTab('insurance')}
                  className="relative h-28 bg-[#5F259F] cursor-pointer overflow-hidden"
                >
                  <img
                    src={TRUSTPAY_INSURANCE_BANNER}
                    alt="TrustPay Insurance shield"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover opacity-75"
                  />
                  <div className="absolute inset-0 bg-gradient-to-r from-[#5F259F]/95 via-[#5F259F]/70 to-transparent flex items-center justify-between px-6 text-white">
                    <div>
                      <p className="text-sm font-extrabold">Zero-Paperwork Insurance Renewal</p>
                      <p className="text-xs text-purple-100">
                        Issue your digital policy in 60 seconds with TrustPay UPI
                      </p>
                    </div>
                    <Shield className="w-7 h-7 text-purple-200 shrink-0" />
                  </div>
                </div>
              </section>
            </div>

            {/* Right 4 Cols: Quick Send Contacts + Recent Passbook */}
            <aside className="lg:col-span-4 space-y-6">
              <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-extrabold text-slate-900">Quick Send to Contacts</h3>
                  <button
                    type="button"
                    onClick={() => setActiveModal('mobile')}
                    className="text-xs font-bold text-[#5F259F] hover:underline"
                  >
                    New Number
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-2.5">
                  {QUICK_CONTACTS.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setActiveModal('mobile')}
                      className="p-2.5 rounded-2xl hover:bg-[#F3ECFA] text-center flex flex-col items-center gap-1.5 transition-colors"
                    >
                      <span className="w-10 h-10 rounded-full bg-[#5F259F] text-white text-xs font-bold flex items-center justify-center">
                        {c.initials}
                      </span>
                      <span className="text-[11px] font-semibold text-slate-800 truncate w-full">
                        {c.name.split(' ')[0]}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-extrabold text-slate-900">Recent Transactions</h3>
                  <button
                    type="button"
                    onClick={() => setActiveTab('history')}
                    className="text-xs font-bold text-[#5F259F] hover:underline"
                  >
                    Full Passbook
                  </button>
                </div>
                <div className="divide-y divide-slate-100">
                  {state.transactions.slice(0, 4).map((tx) => (
                    <div key={tx.id} className="py-2.5 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 truncate">{tx.title}</p>
                        <p className="text-[11px] text-slate-500 truncate">{tx.timestamp}</p>
                      </div>
                      <span
                        className={`text-xs font-extrabold font-mono tabular-nums shrink-0 ${
                          tx.direction === 'credit' ? 'text-emerald-700' : 'text-slate-900'
                        }`}
                      >
                        {tx.direction === 'credit' ? '+' : '-'}
                        {formatINR(tx.amount)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </aside>
          </div>

          {/* Website Trust Metrics, Security Proof, Merchant QR Form & Footer */}
          <WebsiteTrustAndMerchantSection onNavigateTab={setActiveTab} />
        </main>
      )}

      {activeTab === 'scan' && (
        <ScanPayView
          accounts={state.accounts}
          onInitiateUpiPayment={(payload) => setPendingAction({ kind: 'payment', ...payload })}
          onShowMyQr={() => setActiveModal('myqr')}
        />
      )}

      {activeTab === 'bills' && (
        <BillsRechargeView
          accounts={state.accounts}
          initialSection={billSection}
          onPayBill={(payload) => setPendingAction({ kind: 'payment', ...payload })}
        />
      )}

      {activeTab === 'insurance' && (
        <InsuranceHub
          accounts={state.accounts}
          policies={state.policies}
          onBuyPolicy={(payload) => setPendingAction({ kind: 'policy', ...payload })}
        />
      )}

      {activeTab === 'history' && (
        <HistoryRewardsView
          transactions={state.transactions}
          rewards={state.rewards}
          onScratchReward={handleScratchReward}
          onRepeatScanPay={() => setActiveTab('scan')}
        />
      )}

      {/* Mobile Fixed Thumb Navigation Bar (PhonePe Center Scan Button) */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200 h-16 px-2 grid grid-cols-5 items-center">
        {[
          { id: 'home' as const, label: 'Home', icon: Home },
          { id: 'bills' as const, label: 'Bills', icon: ReceiptText },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`min-h-[44px] flex flex-col items-center justify-center ${
                active ? 'text-[#5F259F]' : 'text-slate-500'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] font-bold mt-0.5">{tab.label}</span>
            </button>
          );
        })}

        {/* Elevated Center Scan & Pay Trigger */}
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => setActiveTab('scan')}
            aria-label="Scan and Pay QR"
            className="w-14 h-14 -mt-5 rounded-full bg-[#5F259F] hover:bg-[#451878] text-white shadow-lg border-4 border-white flex flex-col items-center justify-center transition-transform active:scale-95"
          >
            <QrCode className="w-6 h-6" />
          </button>
        </div>

        {[
          { id: 'insurance' as const, label: 'Insurance', icon: ShieldCheck },
          { id: 'history' as const, label: 'History', icon: Clock },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`min-h-[44px] flex flex-col items-center justify-center ${
                active ? 'text-[#5F259F]' : 'text-slate-500'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] font-bold mt-0.5">{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Quick Transfers / Balance / My QR Modal */}
      <TransferModal
        modalType={activeModal}
        userName={state.userName}
        userUpiId={state.userUpiId}
        accounts={state.accounts}
        verifiedBalanceAccountId={verifiedBalanceAccountId}
        onClose={() => setActiveModal(null)}
        onRequestBalanceCheck={(accountId) =>
          setPendingAction({ kind: 'balance', accountId })
        }
        onInitiateTransfer={(payload) => setPendingAction({ kind: 'payment', ...payload })}
      />

      {/* 4-Digit UPI PIN Security Pad */}
      {pendingAction && (
        <UpiPinModal
          title={
            pendingAction.kind === 'balance'
              ? 'Verify UPI PIN for Balance'
              : pendingAction.kind === 'policy'
              ? 'Authorize Insurance Premium'
              : 'Authorize UPI Payment'
          }
          subtitle={
            pendingAction.kind === 'balance'
              ? `${pendingAccount.bankName} Balance Enquiry`
              : pendingAction.kind === 'policy'
              ? pendingAction.planName
              : pendingAction.title
          }
          amount={
            pendingAction.kind === 'balance'
              ? undefined
              : pendingAction.kind === 'policy'
              ? pendingAction.premiumTotal
              : pendingAction.amount
          }
          account={pendingAccount}
          expectedPin={state.upiPin}
          onSuccess={executePendingAction}
          onCancel={() => setPendingAction(null)}
        />
      )}

      {/* Payment Success Confirmation Modal */}
      {receiptPopup && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setReceiptPopup(null)}
        >
          <div
            className="w-full max-w-sm bg-white rounded-3xl overflow-hidden shadow-2xl border border-slate-200 text-center"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#5F259F] text-white px-6 py-8 space-y-2">
              <div className="w-16 h-16 rounded-full bg-emerald-500 text-white mx-auto flex items-center justify-center shadow-lg">
                <CheckCircle2 className="w-9 h-9" />
              </div>
              <p className="text-xs font-semibold uppercase tracking-wider text-purple-200 pt-1">
                Payment Successful
              </p>
              <h3 className="text-3xl font-extrabold font-mono tabular-nums">
                {formatINR(receiptPopup.amount)}
              </h3>
              <p className="text-sm font-semibold text-purple-100">{receiptPopup.title}</p>
            </div>

            <div className="p-6 space-y-4">
              {receiptPopup.extraLine && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800">
                  {receiptPopup.extraLine}
                </div>
              )}

              {receiptPopup.cashbackEarned && (
                <div className="p-3 rounded-xl bg-[#F3ECFA] border border-purple-200 text-xs font-bold text-[#5F259F] flex items-center justify-center gap-1.5">
                  <Sparkles className="w-4 h-4" />
                  <span>Unlocked a Scratch Card! Visit History to claim</span>
                </div>
              )}

              <p className="text-xs text-slate-500 font-mono">UTR: {receiptPopup.utr}</p>

              <button
                type="button"
                onClick={() => setReceiptPopup(null)}
                className="w-full h-12 rounded-2xl bg-[#5F259F] hover:bg-[#451878] text-white font-bold text-sm uppercase tracking-wide"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Feedback Toast */}
      {toastMsg && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold shadow-xl">
          {toastMsg}
        </div>
      )}
    </div>
  );
}
