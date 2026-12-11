import { useState } from 'react';
import {
  CarFront,
  CheckCircle2,
  CreditCard,
  Flame,
  ReceiptText,
  Smartphone,
  Tv,
  Wifi,
  Zap,
} from 'lucide-react';
import {
  BILL_SERVICES,
  BillServiceDef,
  formatINR,
  RECHARGE_PLANS,
  TELECOM_OPERATORS,
} from '../data';
import { BankAccount, TxCategory } from '../types';

interface BillsRechargeViewProps {
  accounts: BankAccount[];
  initialSection?: 'mobile' | BillServiceDef['id'];
  onPayBill: (payload: {
    title: string;
    subtitle: string;
    recipientUpi: string;
    amount: number;
    accountId: string;
    category: TxCategory;
  }) => void;
}

const SERVICE_ICONS: Record<string, typeof Zap> = {
  electricity: Zap,
  dth: Tv,
  creditcard: CreditCard,
  fastag: CarFront,
  broadband: Wifi,
  cylinder: Flame,
};

export function BillsRechargeView({
  accounts,
  initialSection = 'mobile',
  onPayBill,
}: BillsRechargeViewProps) {
  const [activeService, setActiveService] = useState<'mobile' | BillServiceDef['id']>(initialSection);

  // Mobile Recharge state
  const [mobileNumber, setMobileNumber] = useState('9845099210');
  const [operator, setOperator] = useState(TELECOM_OPERATORS[0]);
  const [selectedPlanId, setSelectedPlanId] = useState(RECHARGE_PLANS[1].id);
  const [selectedAccountId, setSelectedAccountId] = useState<string>(
    accounts.find((a) => a.isPrimary)?.id ?? accounts[0]?.id ?? 'acc-hdfc'
  );

  // Utility Bill state
  const currentBiller =
    BILL_SERVICES.find((b) => b.id === activeService) ?? BILL_SERVICES[0];
  const [provider, setProvider] = useState(currentBiller.providers[0]);
  const [consumerId, setConsumerId] = useState(currentBiller.defaultSampleId);
  const [fetchedBill, setFetchedBill] = useState<{
    consumerName: string;
    dueDate: string;
    amount: number;
  } | null>(null);
  const [customBillAmount, setCustomBillAmount] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSelectTab = (id: 'mobile' | BillServiceDef['id']) => {
    setActiveService(id);
    setFetchedBill(null);
    setError(null);
    if (id !== 'mobile') {
      const def = BILL_SERVICES.find((b) => b.id === id) ?? BILL_SERVICES[0];
      setProvider(def.providers[0]);
      setConsumerId(def.defaultSampleId);
      setCustomBillAmount('');
    }
  };

  const selectedPlan = RECHARGE_PLANS.find((p) => p.id === selectedPlanId) ?? RECHARGE_PLANS[0];

  const handleRechargeSubmit = () => {
    if (!/^\d{10}$/.test(mobileNumber.trim())) {
      setError('Enter a valid 10-digit mobile number');
      return;
    }
    setError(null);
    onPayBill({
      title: `${operator} Recharge`,
      subtitle: `${mobileNumber} · ${selectedPlan.validity} (${selectedPlan.data})`,
      recipientUpi: `${operator.split(' ')[0].toLowerCase()}@trustpay`,
      amount: selectedPlan.price,
      accountId: selectedAccountId,
      category: 'recharge',
    });
  };

  const handleFetchBill = () => {
    if (consumerId.trim().length < 4) {
      setError(`Please enter a valid ${currentBiller.inputLabel}`);
      return;
    }
    setError(null);
    const [minA, maxA] = currentBiller.sampleBillRange;
    // Deterministic realistic bill amount from consumerId
    let sum = 0;
    for (let i = 0; i < consumerId.length; i++) sum += consumerId.charCodeAt(i);
    const amount = minA + (sum % Math.max(10, maxA - minA));
    setFetchedBill({
      consumerName: 'Aarav Sharma',
      dueDate: '18 Dec 2026',
      amount,
    });
    setCustomBillAmount(String(amount));
  };

  const handlePayUtilityBill = () => {
    const amt = Number(customBillAmount);
    if (!Number.isFinite(amt) || amt <= 0) {
      setError('Fetch your bill or enter a valid amount');
      return;
    }
    setError(null);
    onPayBill({
      title: provider,
      subtitle: `${currentBiller.label} · ${consumerId.trim()}`,
      recipientUpi: `${currentBiller.id}.bharatbill@trustpay`,
      amount: amt,
      accountId: selectedAccountId,
      category: 'bill',
    });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 space-y-6">
      {/* Service Category Strip */}
      <div className="bg-white rounded-3xl border border-slate-200 p-4 shadow-sm">
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => handleSelectTab('mobile')}
            className={`h-11 px-4 rounded-xl text-xs font-bold inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-all ${
              activeService === 'mobile'
                ? 'bg-[#5F259F] text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-[#F3ECFA] hover:text-[#5F259F]'
            }`}
          >
            <Smartphone className="w-4 h-4" />
            <span>Mobile Recharge</span>
          </button>

          {BILL_SERVICES.map((srv) => {
            const Icon = SERVICE_ICONS[srv.id] ?? ReceiptText;
            const active = activeService === srv.id;
            return (
              <button
                key={srv.id}
                type="button"
                onClick={() => handleSelectTab(srv.id)}
                className={`h-11 px-4 rounded-xl text-xs font-bold inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-all ${
                  active
                    ? 'bg-[#5F259F] text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-[#F3ECFA] hover:text-[#5F259F]'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{srv.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {activeService === 'mobile' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left 7 Cols: Plan Browser */}
          <section className="lg:col-span-7 bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-5">
            <div>
              <h2 className="text-lg font-extrabold text-slate-900">Mobile Prepaid Recharge</h2>
              <p className="text-xs text-slate-500">Instant 5G Unlimited &amp; Data Packs via BBPS</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                  10-Digit Mobile Number
                </label>
                <input
                  type="tel"
                  maxLength={10}
                  value={mobileNumber}
                  onChange={(e) => setMobileNumber(e.target.value.replace(/\D/g, ''))}
                  placeholder="9845099210"
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-200 font-mono text-sm font-bold focus:outline-none focus:border-[#5F259F]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                  Telecom Operator
                </label>
                <select
                  value={operator}
                  onChange={(e) => setOperator(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl border border-slate-200 text-sm font-semibold bg-white focus:outline-none focus:border-[#5F259F]"
                >
                  {TELECOM_OPERATORS.map((op) => (
                    <option key={op} value={op}>
                      {op}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
                Select Recharge Plan
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {RECHARGE_PLANS.map((plan) => {
                  const selected = plan.id === selectedPlanId;
                  return (
                    <button
                      key={plan.id}
                      type="button"
                      onClick={() => setSelectedPlanId(plan.id)}
                      className={`p-4 rounded-2xl border text-left transition-all ${
                        selected
                          ? 'border-[#5F259F] bg-[#F3ECFA]'
                          : 'border-slate-200 hover:border-[#5F259F]/40'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xl font-extrabold text-slate-900 font-mono tabular-nums">
                          {formatINR(plan.price)}
                        </span>
                        <span className="text-[11px] font-bold text-[#5F259F]">{plan.tag}</span>
                      </div>
                      <p className="text-xs font-bold text-slate-800 mt-1.5">
                        {plan.data} · {plan.validity}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">{plan.calls}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Right 5 Cols: Recharge Checkout */}
          <aside className="lg:col-span-5 bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-4">
            <h3 className="text-base font-bold text-slate-900">Recharge Summary</h3>
            <div className="p-4 rounded-2xl bg-[#F4F5F8] space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Number &amp; Operator</span>
                <span className="font-bold text-slate-900 font-mono">
                  {mobileNumber || '—'} · {operator.split(' ')[0]}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Plan Benefits</span>
                <span className="font-semibold text-slate-800">
                  {selectedPlan.data} · {selectedPlan.validity}
                </span>
              </div>
              <div className="pt-2 border-t border-slate-200 flex justify-between items-center text-sm">
                <span className="font-bold text-slate-900">Payable Amount</span>
                <span className="text-xl font-extrabold text-[#5F259F] font-mono tabular-nums">
                  {formatINR(selectedPlan.price)}
                </span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Debit Account
              </label>
              <select
                value={selectedAccountId}
                onChange={(e) => setSelectedAccountId(e.target.value)}
                className="w-full h-11 px-3 rounded-xl border border-slate-200 text-xs font-semibold bg-white"
              >
                {accounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    {acc.bankName} ({acc.maskedNumber}) — {formatINR(acc.balance)}
                  </option>
                ))}
              </select>
            </div>

            {error && <p className="text-xs font-semibold text-rose-600">{error}</p>}

            <button
              type="button"
              onClick={handleRechargeSubmit}
              className="w-full h-12 rounded-2xl bg-[#5F259F] hover:bg-[#451878] text-white font-bold text-sm uppercase tracking-wide transition-colors"
            >
              Proceed to Recharge {formatINR(selectedPlan.price)}
            </button>
          </aside>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Utility Bill Input */}
          <section className="lg:col-span-7 bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-5">
            <div>
              <h2 className="text-lg font-extrabold text-slate-900">{currentBiller.label}</h2>
              <p className="text-xs text-slate-500">
                Bharat BillPay (BBPS) verified instant bill fetch &amp; zero convenience fee
              </p>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                  Select Biller / Provider
                </label>
                <select
                  value={provider}
                  onChange={(e) => {
                    setProvider(e.target.value);
                    setFetchedBill(null);
                  }}
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm font-semibold bg-white focus:outline-none focus:border-[#5F259F]"
                >
                  {currentBiller.providers.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                  {currentBiller.inputLabel}
                </label>
                <div className="flex gap-2.5">
                  <input
                    type="text"
                    value={consumerId}
                    onChange={(e) => setConsumerId(e.target.value)}
                    placeholder={currentBiller.inputPlaceholder}
                    className="flex-1 h-11 px-3.5 rounded-xl border border-slate-200 font-mono text-sm font-bold focus:outline-none focus:border-[#5F259F]"
                  />
                  <button
                    type="button"
                    onClick={handleFetchBill}
                    className="h-11 px-5 rounded-xl bg-[#F3ECFA] hover:bg-purple-100 text-[#5F259F] text-xs font-bold whitespace-nowrap shrink-0"
                  >
                    Fetch Bill
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* Bill Summary & Payment */}
          <aside className="lg:col-span-5 bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-4">
            <h3 className="text-base font-bold text-slate-900">Bill Details</h3>

            {fetchedBill ? (
              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-2 text-xs">
                <div className="flex items-center gap-1.5 text-emerald-700 font-bold">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Bill Fetched Successfully</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Consumer Name</span>
                  <span className="font-bold text-slate-900">{fetchedBill.consumerName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Due Date</span>
                  <span className="font-semibold text-slate-800">{fetchedBill.dueDate}</span>
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-500">
                Click <strong>Fetch Bill</strong> to pull your latest bill or enter a custom
                amount below.
              </p>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Bill Amount (INR)
              </label>
              <input
                type="number"
                value={customBillAmount}
                onChange={(e) => setCustomBillAmount(e.target.value)}
                placeholder="Enter amount or click Fetch Bill"
                className="w-full h-12 px-3.5 rounded-xl border border-slate-200 font-mono text-lg font-extrabold focus:outline-none focus:border-[#5F259F]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Pay From
              </label>
              <select
                value={selectedAccountId}
                onChange={(e) => setSelectedAccountId(e.target.value)}
                className="w-full h-11 px-3 rounded-xl border border-slate-200 text-xs font-semibold bg-white"
              >
                {accounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    {acc.bankName} ({acc.maskedNumber}) — {formatINR(acc.balance)}
                  </option>
                ))}
              </select>
            </div>

            {error && <p className="text-xs font-semibold text-rose-600">{error}</p>}

            <button
              type="button"
              onClick={handlePayUtilityBill}
              className="w-full h-12 rounded-2xl bg-[#5F259F] hover:bg-[#451878] text-white font-bold text-sm uppercase tracking-wide transition-colors"
            >
              Pay Bill {customBillAmount ? formatINR(Number(customBillAmount) || 0) : ''}
            </button>
          </aside>
        </div>
      )}
    </div>
  );
}
