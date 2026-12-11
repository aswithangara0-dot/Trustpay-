import { FormEvent, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Lock,
  QrCode,
  ShieldCheck,
  Store,
} from 'lucide-react';
import { TRUSTPAY_QR_BANNER } from '../data';
import { TrustPayTab } from '../types';
import { QrMatrixSvg } from './QrMatrixSvg';

interface WebsiteHeroProps {
  userName: string;
  userUpiId: string;
  walletBalanceFormatted: string;
  onScanNow: () => void;
  onExploreInsurance: () => void;
}

export function WebsiteHero({
  userName,
  userUpiId,
  walletBalanceFormatted,
  onScanNow,
  onExploreInsurance,
}: WebsiteHeroProps) {
  return (
    <section className="bg-gradient-to-br from-[#5F259F] via-[#4C1A84] to-[#2F0D57] text-white rounded-3xl overflow-hidden shadow-lg border border-purple-900/30">
      <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <p className="text-xs font-semibold text-purple-200 tracking-wide">
              TrustPay Digital Payments &amp; Insurance · BHIM UPI Enabled
            </p>
            <h1
              className="font-extrabold tracking-tight leading-[1.08] text-white max-w-2xl"
              style={{ fontSize: 'clamp(2.1rem, 3.8vw, 3.35rem)', textWrap: 'balance' }}
            >
              Simple, fast UPI payments and insurance built for every Indian rupee.
            </h1>
            <p className="text-sm sm:text-base text-purple-100/90 max-w-xl leading-relaxed">
              Pay any merchant QR code directly with your camera, transfer money across bank
              accounts in seconds, settle utility bills, and issue verified bike, car, and family
              health policies online.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onScanNow}
              className="h-12 px-6 rounded-xl bg-white text-[#5F259F] hover:bg-purple-50 text-sm font-extrabold inline-flex items-center gap-2 whitespace-nowrap shrink-0 shadow-sm transition-colors"
            >
              <QrCode className="w-4 h-4" />
              <span>Scan &amp; Pay Now</span>
            </button>
            <button
              type="button"
              onClick={onExploreInsurance}
              className="h-12 px-5 rounded-xl bg-white/12 hover:bg-white/20 text-white border border-white/20 text-sm font-bold inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors"
            >
              <span>Compare Insurance Plans</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="pt-4 border-t border-white/15 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-purple-200">
            <span>
              Signed in: <strong className="text-white">{userName}</strong>
            </span>
            <span className="font-mono">{userUpiId}</span>
            <span>
              Wallet Balance:{' '}
              <strong className="text-white font-mono tabular-nums">
                {walletBalanceFormatted}
              </strong>
            </span>
          </div>
        </div>

        <div className="lg:col-span-5 relative min-h-[240px] lg:min-h-[360px]">
          <img
            src={TRUSTPAY_QR_BANNER}
            alt="Customer scanning a TrustPay UPI QR code at a coffee shop counter"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#2F0D57]/85 via-transparent to-transparent lg:bg-gradient-to-r lg:from-[#4C1A84]/80 lg:via-transparent lg:to-transparent" />
        </div>
      </div>
    </section>
  );
}

export function WebsiteTrustAndMerchantSection({
  onNavigateTab,
}: {
  onNavigateTab: (tab: TrustPayTab) => void;
}) {
  const [bizName, setBizName] = useState('');
  const [bizPhone, setBizPhone] = useState('');
  const [bizCity, setBizCity] = useState('Bengaluru');
  const [formError, setFormError] = useState<string | null>(null);
  const [generatedMerchantQr, setGeneratedMerchantQr] = useState<{
    name: string;
    upiId: string;
    city: string;
  } | null>(null);

  const handleGenerateMerchantQr = (e: FormEvent) => {
    e.preventDefault();
    const cleanName = bizName.trim();
    const cleanPhone = bizPhone.replace(/\D/g, '');
    if (cleanName.length < 3) {
      setFormError('Enter your business or store name (minimum 3 characters).');
      return;
    }
    if (!/^\d{10}$/.test(cleanPhone)) {
      setFormError('Enter a valid 10-digit Indian mobile number.');
      return;
    }
    setFormError(null);
    const slug = cleanName.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 14) || 'store';
    setGeneratedMerchantQr({
      name: cleanName,
      upiId: `${slug}.${cleanPhone.slice(-4)}@trustpay`,
      city: bizCity.trim() || 'India',
    });
  };

  return (
    <div className="space-y-8 pt-2">
      {/* Quantified Proof Strip (4-Column Full-Width KPI Row) */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { metric: '₹0', label: 'UPI Transfer Fee', detail: 'Instant bank-to-bank settlement' },
          { metric: '256-Bit', label: 'Two-Factor UPI PIN', detail: 'Every debit verified on device' },
          { metric: '7,500+', label: 'Cashless Garages', detail: 'Nationwide motor & health network' },
          { metric: '24 × 7', label: 'BBPS & Claim Support', detail: 'Year-round bill & policy access' },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-1"
          >
            <p className="text-2xl sm:text-3xl font-extrabold text-[#5F259F] font-mono tabular-nums">
              {kpi.metric}
            </p>
            <p className="text-sm font-bold text-slate-900">{kpi.label}</p>
            <p className="text-xs text-slate-500">{kpi.detail}</p>
          </div>
        ))}
      </section>

      {/* Capabilities + Merchant QR Onboarding Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-6 bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm flex flex-col justify-between gap-6">
          <div className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-[#5F259F]">
              Why Millions Choose TrustPay
            </p>
            <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
              Built on NPCI UPI rails with direct insurance underwriting
            </h2>
          </div>

          <div className="divide-y divide-slate-100">
            {[
              {
                num: '01.',
                title: 'Real-Time Camera BharatQR Scanner',
                desc: 'Point your phone or webcam at any TrustPay, PhonePe, Google Pay, or BHIM QR standee for instant merchant verification.',
                icon: QrCode,
              },
              {
                num: '02.',
                title: 'Bank-Grade UPI PIN & UTR Receipts',
                desc: 'Every transfer generates a unique 12-digit UTR reference number and updates your linked bank passbook immediately.',
                icon: Lock,
              },
              {
                num: '03.',
                title: 'Digital Insurance in Under 60 Seconds',
                desc: 'Compare Bike, Car, Family Health, and Term Life quotes transparently with GST breakdown and instant policy PDF issuance.',
                icon: ShieldCheck,
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.num} className="py-4 first:pt-0 last:pb-0 flex items-start gap-4">
                  <div className="w-10 h-10 rounded-xl bg-[#F3ECFA] text-[#5F259F] flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-900">
                      {item.num} {item.title}
                    </h3>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">{item.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Interactive Merchant Standee Onboarding Form */}
        <div className="lg:col-span-6 bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm flex flex-col justify-between gap-5">
          <div>
            <div className="flex items-center gap-2 text-[#5F259F] text-xs font-bold uppercase tracking-wider">
              <Store className="w-4 h-4" />
              <span>TrustPay for Business</span>
            </div>
            <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight mt-1">
              Create your free Merchant UPI QR Standee
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Accept zero-fee UPI payments from any payment app directly into your bank account.
            </p>
          </div>

          {generatedMerchantQr ? (
            <div className="p-5 rounded-2xl bg-[#F3ECFA] border border-purple-200 flex flex-col sm:flex-row items-center gap-5">
              <div className="shrink-0">
                <QrMatrixSvg
                  value={`upi://pay?pa=${generatedMerchantQr.upiId}&pn=${generatedMerchantQr.name}`}
                  size={140}
                />
              </div>
              <div className="space-y-2 text-center sm:text-left">
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Merchant QR Activated</span>
                </div>
                <h3 className="text-lg font-extrabold text-slate-900">
                  {generatedMerchantQr.name}
                </h3>
                <p className="text-xs font-mono text-[#5F259F] font-bold">
                  {generatedMerchantQr.upiId}
                </p>
                <p className="text-xs text-slate-600">{generatedMerchantQr.city} · 0% MDR UPI</p>
                <button
                  type="button"
                  onClick={() => setGeneratedMerchantQr(null)}
                  className="text-xs font-bold text-[#5F259F] hover:underline pt-1"
                >
                  Create Another Standee
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleGenerateMerchantQr} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Business / Shop Name
                </label>
                <input
                  type="text"
                  value={bizName}
                  onChange={(e) => setBizName(e.target.value)}
                  placeholder="e.g. Sri Krishna Supermart"
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#5F259F]"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    10-Digit Mobile Number
                  </label>
                  <input
                    type="tel"
                    maxLength={10}
                    value={bizPhone}
                    onChange={(e) => setBizPhone(e.target.value.replace(/\D/g, ''))}
                    placeholder="9845011223"
                    className="w-full h-11 px-3.5 rounded-xl border border-slate-200 font-mono text-sm focus:outline-none focus:border-[#5F259F]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">City</label>
                  <input
                    type="text"
                    value={bizCity}
                    onChange={(e) => setBizCity(e.target.value)}
                    placeholder="Bengaluru"
                    className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#5F259F]"
                  />
                </div>
              </div>
              {formError && <p className="text-xs font-semibold text-rose-600">{formError}</p>}
              <button
                type="submit"
                className="w-full h-12 rounded-xl bg-[#5F259F] hover:bg-[#451878] text-white text-sm font-bold transition-colors"
              >
                Generate Free Merchant QR
              </button>
            </form>
          )}
        </div>
      </section>

      {/* Quiet Website Footer */}
      <footer className="bg-[#1C0B33] text-purple-100 rounded-3xl p-6 sm:p-8 border border-purple-900/40">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 pb-6 border-b border-white/10">
          <div className="space-y-2 md:col-span-2">
            <div className="flex items-center gap-2 text-lg font-extrabold text-white">
              <span className="w-7 h-7 rounded-lg bg-white text-[#5F259F] flex items-center justify-center text-sm font-extrabold">
                T
              </span>
              <span>TrustPay</span>
            </div>
            <p className="text-xs text-purple-200/80 max-w-md leading-relaxed">
              TrustPay Financial Services Ltd. — Unified UPI Payments, QR Scan &amp; Pay, Bharat
              BillPay Utility Settlements, and Digital Insurance Marketplace across India.
            </p>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-white">Products</p>
            <div className="flex flex-col items-start gap-1.5 text-xs text-purple-200">
              <button type="button" onClick={() => onNavigateTab('scan')} className="hover:text-white">
                Scan &amp; Pay QR
              </button>
              <button type="button" onClick={() => onNavigateTab('bills')} className="hover:text-white">
                Recharges &amp; BBPS Bills
              </button>
              <button
                type="button"
                onClick={() => onNavigateTab('insurance')}
                className="hover:text-white"
              >
                Bike, Car &amp; Health Insurance
              </button>
              <button
                type="button"
                onClick={() => onNavigateTab('history')}
                className="hover:text-white"
              >
                Transaction Passbook
              </button>
            </div>
          </div>

          <div className="space-y-2 text-xs text-purple-200">
            <p className="text-xs font-bold uppercase tracking-wider text-white">Support</p>
            <p>24x7 Care: 1800-209-TRUST</p>
            <p>Email: support@trustpay.in</p>
            <p>Bengaluru · Karnataka, India</p>
          </div>
        </div>

        <div className="pt-4 flex flex-wrap items-center justify-between gap-2 text-[11px] text-purple-300/80">
          <span>© 2026 TrustPay Payments &amp; Insurance</span>
          <span>NPCI UPI Ready · IRDAI Digital Partner · All Amounts in INR (₹)</span>
        </div>
      </footer>
    </div>
  );
}
