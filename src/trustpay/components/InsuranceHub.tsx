import { useMemo, useState } from 'react';
import {
  Bike,
  Car,
  CheckCircle2,
  FileCheck2,
  HeartPulse,
  Plane,
  Shield,
  ShieldCheck,
  Umbrella,
  X,
} from 'lucide-react';
import { formatINR, TRUSTPAY_INSURANCE_BANNER } from '../data';
import { BankAccount, InsuranceCategory, InsurancePolicy } from '../types';

interface InsuranceHubProps {
  accounts: BankAccount[];
  policies: InsurancePolicy[];
  onBuyPolicy: (payload: {
    category: InsuranceCategory;
    planName: string;
    insurer: string;
    sumInsured: string;
    premiumTotal: number;
    insuredTarget: string;
    accountId: string;
  }) => void;
}

const INSURANCE_LINES: Array<{
  id: InsuranceCategory;
  title: string;
  startingAt: string;
  insurer: string;
  badgeText: string;
  icon: typeof Bike;
}> = [
  {
    id: 'bike',
    title: 'Bike Insurance',
    startingAt: '₹499/yr',
    insurer: 'ACKO General Insurance',
    badgeText: 'Zero paperwork · 2-min policy',
    icon: Bike,
  },
  {
    id: 'car',
    title: 'Car Insurance',
    startingAt: '₹2,094/yr',
    insurer: 'ICICI Lombard General',
    badgeText: '7,500+ Cashless Garages',
    icon: Car,
  },
  {
    id: 'health',
    title: 'Health Cover',
    startingAt: '₹412/mo',
    insurer: 'Star Health & Allied',
    badgeText: '80D Tax Saver · Cashless ICU',
    icon: HeartPulse,
  },
  {
    id: 'term',
    title: 'Term Life',
    startingAt: '₹485/mo',
    insurer: 'Max Life Shield',
    badgeText: '₹1 Crore Family Protection',
    icon: Umbrella,
  },
  {
    id: 'travel',
    title: 'Travel Shield',
    startingAt: '₹249/trip',
    insurer: 'HDFC ERGO Travel',
    badgeText: 'Flight delay & baggage cover',
    icon: Plane,
  },
];

export function InsuranceHub({ accounts, policies, onBuyPolicy }: InsuranceHubProps) {
  const [selectedCat, setSelectedCat] = useState<InsuranceCategory>('bike');
  const [vehicleReg, setVehicleReg] = useState('KA-01-MG-4821');
  const [vehicleTier, setVehicleTier] = useState<'tp' | 'comp' | 'zerodep'>('comp');
  const [roadsideAddon, setRoadsideAddon] = useState(true);
  const [healthCoverLakh, setHealthCoverLakh] = useState<5 | 10 | 25>(10);
  const [healthMembers, setHealthMembers] = useState<'Self' | 'Self + Spouse' | 'Family (2A+2C)'>(
    'Family (2A+2C)'
  );
  const [termCoverCr, setTermCoverCr] = useState<0.5 | 1 | 2>(1);
  const [applicantAge, setApplicantAge] = useState(28);
  const [travelRegion, setTravelRegion] = useState<'Domestic' | 'Asia' | 'Europe & US'>('Domestic');
  const [selectedAccountId, setSelectedAccountId] = useState<string>(
    accounts.find((a) => a.isPrimary)?.id ?? accounts[0]?.id ?? 'acc-hdfc'
  );
  const [viewingPolicy, setViewingPolicy] = useState<InsurancePolicy | null>(null);

  const activeLine = INSURANCE_LINES.find((l) => l.id === selectedCat) ?? INSURANCE_LINES[0];

  const quote = useMemo(() => {
    let base = 899;
    let planName = 'Two-Wheeler Comprehensive Shield';
    let sumInsured = '₹75,000 IDV';
    let target = vehicleReg.trim().toUpperCase() || 'KA-01-MG-4821';

    if (selectedCat === 'bike') {
      base = vehicleTier === 'tp' ? 499 : vehicleTier === 'comp' ? 899 : 1199;
      if (roadsideAddon) base += 149;
      planName =
        vehicleTier === 'tp'
          ? 'Bike Third-Party Liability'
          : vehicleTier === 'zerodep'
          ? 'Bike Zero-Depreciation Plus'
          : 'Bike Comprehensive Shield';
      sumInsured = '₹75,000 IDV';
    } else if (selectedCat === 'car') {
      base = vehicleTier === 'tp' ? 2094 : vehicleTier === 'comp' ? 4850 : 6290;
      if (roadsideAddon) base += 399;
      planName =
        vehicleTier === 'tp'
          ? 'Car Third-Party Mandatory'
          : vehicleTier === 'zerodep'
          ? 'Car Bumper-to-Bumper Zero Dep'
          : 'Car Comprehensive Protection';
      sumInsured = '₹6,40,000 IDV';
    } else if (selectedCat === 'health') {
      const coverMult = healthCoverLakh === 5 ? 1 : healthCoverLakh === 10 ? 1.55 : 2.35;
      const memberMult =
        healthMembers === 'Self' ? 1 : healthMembers === 'Self + Spouse' ? 1.45 : 1.85;
      base = Math.round(4950 * coverMult * memberMult);
      planName = `TrustHealth Optima ${healthCoverLakh}L`;
      sumInsured = `₹${healthCoverLakh},00,000 Annual Cover`;
      target = `${healthMembers} · Cashless Network`;
    } else if (selectedCat === 'term') {
      const crMult = termCoverCr === 0.5 ? 0.6 : termCoverCr === 1 ? 1 : 1.85;
      const ageFactor = 1 + Math.max(0, applicantAge - 25) * 0.04;
      base = Math.round(5820 * crMult * ageFactor);
      planName = `TrustTerm Pure Life ${termCoverCr} Cr`;
      sumInsured = `₹${termCoverCr === 0.5 ? '50 Lakh' : `${termCoverCr} Crore`} Life Cover`;
      target = `Age ${applicantAge} · Annual Premium`;
    } else {
      base = travelRegion === 'Domestic' ? 249 : travelRegion === 'Asia' ? 799 : 1499;
      planName = `TrustTravel ${travelRegion} Protect`;
      sumInsured = travelRegion === 'Domestic' ? '₹5,00,000 Cover' : '$100,000 Medical + Delay';
      target = `${travelRegion} · Single Trip`;
    }

    const gst = Math.round(base * 0.18);
    return {
      base,
      gst,
      total: base + gst,
      planName,
      sumInsured,
      target,
    };
  }, [
    applicantAge,
    healthCoverLakh,
    healthMembers,
    roadsideAddon,
    selectedCat,
    termCoverCr,
    travelRegion,
    vehicleReg,
    vehicleTier,
  ]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 space-y-6">
      {/* Hero Banner */}
      <section className="relative rounded-3xl overflow-hidden bg-[#5F259F] text-white border border-purple-900/30 shadow-md">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-center space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-purple-200">
              TrustPay Insurance · IRDAI Licensed Partners
            </p>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight">
              Instant Vehicle, Health &amp; Term Cover with Zero Paperwork
            </h2>
            <p className="text-sm text-purple-100/90 max-w-xl leading-relaxed">
              Compare live premiums, customize Zero-Depreciation or Family Health riders, and issue
              your verified digital policy in seconds with TrustPay UPI.
            </p>
          </div>
          <div className="lg:col-span-5 relative min-h-[180px] lg:min-h-[220px]">
            <img
              src={TRUSTPAY_INSURANCE_BANNER}
              alt="TrustPay vehicle and health shield illustration"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#5F259F] via-[#5F259F]/30 to-transparent lg:block hidden" />
          </div>
        </div>
      </section>

      {/* Insurance Product Selector + Live Quote Engine */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 7 Cols: Category Tabs + Customizer */}
        <section className="lg:col-span-7 bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-6">
          <div>
            <h3 className="text-base font-bold text-slate-900 mb-3">Select Insurance Category</h3>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              {INSURANCE_LINES.map((item) => {
                const Icon = item.icon;
                const active = item.id === selectedCat;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedCat(item.id)}
                    className={`p-3 rounded-2xl border text-left transition-all flex flex-col justify-between gap-2 ${
                      active
                        ? 'bg-[#F3ECFA] border-[#5F259F] text-[#5F259F]'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-[#5F259F]/40'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                    <div>
                      <p className="text-xs font-bold leading-tight">{item.title}</p>
                      <p className="text-[11px] font-mono text-slate-500 mt-0.5">{item.startingAt}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="text-lg font-bold text-slate-900">{activeLine.title} Quote</h4>
                <p className="text-xs text-slate-500">
                  {activeLine.insurer} · {activeLine.badgeText}
                </p>
              </div>
            </div>

            {(selectedCat === 'bike' || selectedCat === 'car') && (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    Vehicle Registration Number
                  </label>
                  <input
                    type="text"
                    value={vehicleReg}
                    onChange={(e) => setVehicleReg(e.target.value.toUpperCase())}
                    placeholder="KA-01-MG-4821"
                    className="w-full h-11 px-3.5 rounded-xl border border-slate-200 font-mono text-sm font-bold uppercase focus:outline-none focus:border-[#5F259F]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-2">
                    Coverage Tier
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {[
                      { id: 'tp' as const, label: 'Third-Party', desc: 'Mandatory legal cover' },
                      {
                        id: 'comp' as const,
                        label: 'Comprehensive',
                        desc: 'Own damage + theft',
                      },
                      {
                        id: 'zerodep' as const,
                        label: 'Zero Dep Plus',
                        desc: '100% parts claim value',
                      },
                    ].map((tier) => (
                      <button
                        key={tier.id}
                        type="button"
                        onClick={() => setVehicleTier(tier.id)}
                        className={`p-3 rounded-xl border text-left transition-all ${
                          vehicleTier === tier.id
                            ? 'border-[#5F259F] bg-[#F3ECFA]'
                            : 'border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <p className="text-xs font-bold text-slate-900">{tier.label}</p>
                        <p className="text-[11px] text-slate-500 mt-0.5">{tier.desc}</p>
                      </button>
                    ))}
                  </div>
                </div>

                <label className="flex items-center justify-between p-3 rounded-xl border border-slate-200 cursor-pointer">
                  <div>
                    <p className="text-xs font-bold text-slate-900">
                      24x7 Roadside &amp; Towing Assistance
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Flatbed tow, battery jumpstart &amp; puncture support
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={roadsideAddon}
                    onChange={(e) => setRoadsideAddon(e.target.checked)}
                    className="w-4 h-4 accent-[#5F259F]"
                  />
                </label>
              </div>
            )}

            {selectedCat === 'health' && (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-2">
                    Sum Insured Cover
                  </label>
                  <div className="grid grid-cols-3 gap-2.5">
                    {([5, 10, 25] as const).map((lakh) => (
                      <button
                        key={lakh}
                        type="button"
                        onClick={() => setHealthCoverLakh(lakh)}
                        className={`h-11 rounded-xl border text-xs font-bold font-mono transition-all ${
                          healthCoverLakh === lakh
                            ? 'border-[#5F259F] bg-[#F3ECFA] text-[#5F259F]'
                            : 'border-slate-200 text-slate-700'
                        }`}
                      >
                        ₹{lakh} Lakh
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-2">
                    Members Covered
                  </label>
                  <div className="grid grid-cols-3 gap-2.5">
                    {(['Self', 'Self + Spouse', 'Family (2A+2C)'] as const).map((mem) => (
                      <button
                        key={mem}
                        type="button"
                        onClick={() => setHealthMembers(mem)}
                        className={`h-11 px-2 rounded-xl border text-xs font-semibold transition-all ${
                          healthMembers === mem
                            ? 'border-[#5F259F] bg-[#F3ECFA] text-[#5F259F]'
                            : 'border-slate-200 text-slate-700'
                        }`}
                      >
                        {mem}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {selectedCat === 'term' && (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-2">
                    Life Cover Amount
                  </label>
                  <div className="grid grid-cols-3 gap-2.5">
                    {([0.5, 1, 2] as const).map((cr) => (
                      <button
                        key={cr}
                        type="button"
                        onClick={() => setTermCoverCr(cr)}
                        className={`h-11 rounded-xl border text-xs font-bold font-mono transition-all ${
                          termCoverCr === cr
                            ? 'border-[#5F259F] bg-[#F3ECFA] text-[#5F259F]'
                            : 'border-slate-200 text-slate-700'
                        }`}
                      >
                        {cr === 0.5 ? '₹50 Lakh' : `₹${cr} Crore`}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-600 mb-1.5">
                    <span>Applicant Age</span>
                    <span className="font-mono text-[#5F259F]">{applicantAge} Years</span>
                  </div>
                  <input
                    type="range"
                    min={21}
                    max={55}
                    value={applicantAge}
                    onChange={(e) => setApplicantAge(Number(e.target.value))}
                    className="w-full accent-[#5F259F]"
                  />
                </div>
              </div>
            )}

            {selectedCat === 'travel' && (
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-2">
                  Travel Destination
                </label>
                <div className="grid grid-cols-3 gap-2.5">
                  {(['Domestic', 'Asia', 'Europe & US'] as const).map((reg) => (
                    <button
                      key={reg}
                      type="button"
                      onClick={() => setTravelRegion(reg)}
                      className={`h-11 rounded-xl border text-xs font-semibold transition-all ${
                        travelRegion === reg
                          ? 'border-[#5F259F] bg-[#F3ECFA] text-[#5F259F]'
                          : 'border-slate-200 text-slate-700'
                      }`}
                    >
                      {reg}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Right 5 Cols: Quote Summary + Instant Policy Checkout */}
        <aside className="lg:col-span-5 bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-semibold text-[#5F259F]">Instant Policy Quote</p>
              <h3 className="text-lg font-extrabold text-slate-900">{quote.planName}</h3>
              <p className="text-xs text-slate-500 mt-0.5">{activeLine.insurer}</p>
            </div>
            <Shield className="w-7 h-7 text-[#5F259F] shrink-0" />
          </div>

          <div className="p-3.5 rounded-2xl bg-[#F4F5F8] space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-500">Sum Insured / IDV</span>
              <span className="font-bold text-slate-900 font-mono">{quote.sumInsured}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Covered Entity</span>
              <span className="font-semibold text-slate-800">{quote.target}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Base Premium</span>
              <span className="font-mono text-slate-800 tabular-nums">{formatINR(quote.base)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">GST (18%)</span>
              <span className="font-mono text-slate-800 tabular-nums">{formatINR(quote.gst)}</span>
            </div>
            <div className="pt-2 border-t border-slate-200 flex justify-between items-center text-sm">
              <span className="font-bold text-slate-900">Total Payable</span>
              <span className="text-xl font-extrabold text-[#5F259F] font-mono tabular-nums">
                {formatINR(quote.total)}
              </span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">
              Select Bank Account for Auto-Issuance
            </label>
            <select
              value={selectedAccountId}
              onChange={(e) => setSelectedAccountId(e.target.value)}
              className="w-full h-11 px-3 rounded-xl border border-slate-200 text-xs font-semibold bg-white focus:outline-none focus:border-[#5F259F]"
            >
              {accounts.map((acc) => (
                <option key={acc.id} value={acc.id}>
                  {acc.bankName} ({acc.maskedNumber}) — {formatINR(acc.balance)}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() =>
              onBuyPolicy({
                category: selectedCat,
                planName: quote.planName,
                insurer: activeLine.insurer,
                sumInsured: quote.sumInsured,
                premiumTotal: quote.total,
                insuredTarget: quote.target,
                accountId: selectedAccountId,
              })
            }
            className="w-full h-12 rounded-2xl bg-[#5F259F] hover:bg-[#451878] text-white font-bold text-sm uppercase tracking-wide flex items-center justify-center gap-2 transition-colors"
          >
            <ShieldCheck className="w-5 h-5" />
            <span>Issue Policy Now · {formatINR(quote.total)}</span>
          </button>
        </aside>
      </div>

      {/* Active Policies Vault */}
      <section className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900">My Active Insurance Policies</h3>
            <p className="text-xs text-slate-500">
              {policies.length} active digital policy document{policies.length === 1 ? '' : 's'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {policies.map((pol) => (
            <div
              key={pol.id}
              className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 flex flex-col justify-between gap-3"
            >
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono font-semibold text-[#5F259F]">{pol.policyNumber}</span>
                  <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {pol.status}
                  </span>
                </div>
                <h4 className="text-sm font-bold text-slate-900">{pol.planName}</h4>
                <p className="text-xs text-slate-500">{pol.insurer}</p>
                <p className="text-xs font-medium text-slate-700 pt-1">{pol.insuredTarget}</p>
              </div>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-between text-xs">
                <span className="text-slate-500">Valid till {pol.expiryDate}</span>
                <button
                  type="button"
                  onClick={() => setViewingPolicy(pol)}
                  className="font-bold text-[#5F259F] hover:underline inline-flex items-center gap-1"
                >
                  <FileCheck2 className="w-3.5 h-3.5" />
                  <span>View Policy</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Digital Policy Certificate Modal */}
      {viewingPolicy && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setViewingPolicy(null)}
        >
          <div
            className="w-full max-w-md bg-white rounded-3xl overflow-hidden shadow-2xl border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#5F259F] text-white px-6 py-4 flex items-center justify-between">
              <div>
                <p className="text-xs text-purple-200">TrustPay Digital Policy Certificate</p>
                <h4 className="text-lg font-bold">{viewingPolicy.planName}</h4>
              </div>
              <button
                type="button"
                onClick={() => setViewingPolicy(null)}
                className="w-8 h-8 rounded-full bg-white/15 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 space-y-3 text-sm">
              {[
                ['Policy Number', viewingPolicy.policyNumber],
                ['Insurer Partner', viewingPolicy.insurer],
                ['Sum Insured', viewingPolicy.sumInsured],
                ['Covered Asset / Member', viewingPolicy.insuredTarget],
                ['Premium Paid', formatINR(viewingPolicy.premiumPaid)],
                ['Coverage Period', `${viewingPolicy.startDate} to ${viewingPolicy.expiryDate}`],
                ['Claim Desk', '24x7 Cashless · 1800-209-TRUST'],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 py-1.5 border-b border-slate-100">
                  <span className="text-xs text-slate-500">{k}</span>
                  <span className="text-xs font-bold text-slate-900 text-right">{v}</span>
                </div>
              ))}
              <button
                type="button"
                onClick={() => setViewingPolicy(null)}
                className="w-full h-11 mt-2 rounded-xl bg-[#5F259F] text-white text-xs font-bold uppercase tracking-wide"
              >
                Close Certificate
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
