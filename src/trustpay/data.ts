import {
  QuickContact,
  SampleMerchant,
  TrustPayState,
} from './types';

export const TRUSTPAY_QR_BANNER = '/src/assets/images/trustpay_qr_banner_1796965480727.jpg';
export const TRUSTPAY_INSURANCE_BANNER =
  '/src/assets/images/trustpay_insurance_banner_1796965480631.jpg';

export function formatINR(amount: number): string {
  return `₹${new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
  }).format(amount)}`;
}

export function generateUtr(): string {
  const rand = Math.floor(100000000000 + Math.random() * 899999999999);
  return String(rand);
}

export const QUICK_CONTACTS: QuickContact[] = [
  {
    id: 'c1',
    name: 'Ananya Verma',
    phone: '9845011204',
    upiId: 'ananya.verma@okhdfc',
    initials: 'AV',
    bankTag: 'HDFC Bank',
  },
  {
    id: 'c2',
    name: 'Rohan Kulkarni',
    phone: '9900234871',
    upiId: 'rohan.k@ybl',
    initials: 'RK',
    bankTag: 'SBI UPI',
  },
  {
    id: 'c3',
    name: 'Priya Nair',
    phone: '9886122098',
    upiId: 'priya.nair@okicici',
    initials: 'PN',
    bankTag: 'ICICI Bank',
  },
  {
    id: 'c4',
    name: 'Vikram Mehta',
    phone: '9741098223',
    upiId: 'vikram.mehta@trustpay',
    initials: 'VM',
    bankTag: 'TrustPay',
  },
  {
    id: 'c5',
    name: 'Neha Kapoor',
    phone: '9611488720',
    upiId: 'neha.kapoor@oksbi',
    initials: 'NK',
    bankTag: 'SBI UPI',
  },
  {
    id: 'c6',
    name: 'Siddharth Rao',
    phone: '9820411590',
    upiId: 'sid.rao@axl',
    initials: 'SR',
    bankTag: 'Axis Bank',
  },
];

export const SAMPLE_MERCHANTS: SampleMerchant[] = [
  {
    id: 'm1',
    name: 'Chai Point Express',
    upiId: 'chaipoint.ind@trustpay',
    category: 'Cafe & Snacks',
    city: 'Indiranagar, Bengaluru',
    suggestedAmount: 140,
    verified: true,
  },
  {
    id: 'm2',
    name: 'Reliance Smart Bazaar',
    upiId: 'smartbazaar@okicici',
    category: 'Supermarket & Groceries',
    city: 'Koramangala, Bengaluru',
    suggestedAmount: 1240,
    verified: true,
  },
  {
    id: 'm3',
    name: 'Apollo Pharmacy 24x7',
    upiId: 'apollomed@ybl',
    category: 'Pharmacy & Wellness',
    city: 'HSR Layout, Bengaluru',
    suggestedAmount: 465,
    verified: true,
  },
  {
    id: 'm4',
    name: 'Shell Fuel Station',
    upiId: 'shellfuel@oksbi',
    category: 'Petrol & EV Charging',
    city: 'Outer Ring Road',
    suggestedAmount: 1000,
    verified: true,
  },
  {
    id: 'm5',
    name: 'Namma Metro Transit',
    upiId: 'bmrcl.ticket@trustpay',
    category: 'Metro & Commute',
    city: 'MG Road Station',
    suggestedAmount: 60,
    verified: true,
  },
];

export interface RechargePlan {
  id: string;
  price: number;
  validity: string;
  data: string;
  calls: string;
  tag: string;
}

export const TELECOM_OPERATORS = ['Jio Prepaid', 'Airtel', 'Vi (Vodafone Idea)', 'BSNL'];

export const RECHARGE_PLANS: RechargePlan[] = [
  {
    id: 'p1',
    price: 299,
    validity: '28 Days',
    data: '1.5 GB/Day',
    calls: 'Unlimited 5G',
    tag: 'Popular',
  },
  {
    id: 'p2',
    price: 349,
    validity: '28 Days',
    data: '2 GB/Day',
    calls: 'Unlimited True 5G',
    tag: 'Best Value',
  },
  {
    id: 'p3',
    price: 719,
    validity: '84 Days',
    data: '2 GB/Day',
    calls: 'Unlimited Calls + SMS',
    tag: 'Quarterly',
  },
  {
    id: 'p4',
    price: 899,
    validity: '90 Days',
    data: '2 GB/Day + 20 GB',
    calls: 'Unlimited + OTT',
    tag: 'Binge Pack',
  },
  {
    id: 'p5',
    price: 2999,
    validity: '365 Days',
    data: '2.5 GB/Day',
    calls: 'Annual Unlimited 5G',
    tag: 'Annual Saver',
  },
  {
    id: 'p6',
    price: 19,
    validity: '1 Day',
    data: '1 GB Booster',
    calls: 'Data Add-on',
    tag: 'Data Pack',
  },
];

export interface BillServiceDef {
  id: 'mobile' | 'dth' | 'electricity' | 'creditcard' | 'fastag' | 'broadband' | 'cylinder';
  label: string;
  providers: string[];
  inputLabel: string;
  inputPlaceholder: string;
  defaultSampleId: string;
  sampleBillRange: [number, number];
}

export const BILL_SERVICES: BillServiceDef[] = [
  {
    id: 'electricity',
    label: 'Electricity',
    providers: ['BESCOM Bengaluru', 'Tata Power Mumbai', 'MSEDCL Maharashtra', 'BSES Rajdhani'],
    inputLabel: 'Consumer / Account Number',
    inputPlaceholder: 'e.g. 4021984412',
    defaultSampleId: '4021984412',
    sampleBillRange: [950, 2850],
  },
  {
    id: 'dth',
    label: 'DTH Recharge',
    providers: ['Tata Play', 'Airtel Digital TV', 'Dish TV', 'Sun Direct'],
    inputLabel: 'Subscriber ID',
    inputPlaceholder: 'e.g. 1029485712',
    defaultSampleId: '1029485712',
    sampleBillRange: [299, 649],
  },
  {
    id: 'creditcard',
    label: 'Credit Card Bill',
    providers: ['HDFC Millennia Card', 'SBI Cashback Card', 'ICICI Amazon Pay Card', 'Axis Ace Card'],
    inputLabel: 'Last 4 Digits + Mobile',
    inputPlaceholder: 'e.g. 8821',
    defaultSampleId: '8821',
    sampleBillRange: [4200, 14800],
  },
  {
    id: 'fastag',
    label: 'FASTag Recharge',
    providers: ['ICICI Bank FASTag', 'HDFC FASTag', 'SBI FASTag', 'IDFC First FASTag'],
    inputLabel: 'Vehicle Registration Number',
    inputPlaceholder: 'e.g. KA01AB4821',
    defaultSampleId: 'KA01AB4821',
    sampleBillRange: [500, 1500],
  },
  {
    id: 'broadband',
    label: 'Broadband & Wi-Fi',
    providers: ['ACT Fibernet', 'JioFiber', 'Airtel Xstream Fiber', 'Hathway'],
    inputLabel: 'Account ID / Landline',
    inputPlaceholder: 'e.g. 119048271',
    defaultSampleId: '119048271',
    sampleBillRange: [799, 1499],
  },
  {
    id: 'cylinder',
    label: 'Book Cylinder',
    providers: ['Indane Gas (IndianOil)', 'HP Gas', 'Bharatgas'],
    inputLabel: 'Registered Mobile / LPG ID',
    inputPlaceholder: 'e.g. 9845011204',
    defaultSampleId: '9845011204',
    sampleBillRange: [853, 920],
  },
];

export const DEFAULT_TRUSTPAY_STATE: TrustPayState = {
  userName: 'Aarav Sharma',
  userPhone: '9845099210',
  userUpiId: 'aarav.sharma@trustpay',
  city: 'Bengaluru',
  upiPin: '1234',
  accounts: [
    {
      id: 'acc-hdfc',
      bankName: 'HDFC Bank',
      shortName: 'HDFC',
      maskedNumber: '••4821',
      ifsc: 'HDFC0001204',
      accountType: 'Savings',
      upiId: 'aarav.sharma@trustpay',
      balance: 64850,
      isPrimary: true,
      accentHex: '#5F259F',
    },
    {
      id: 'acc-sbi',
      bankName: 'State Bank of India',
      shortName: 'SBI',
      maskedNumber: '••9014',
      ifsc: 'SBIN0004312',
      accountType: 'Savings',
      upiId: 'aarav9014@oksbi',
      balance: 28420,
      isPrimary: false,
      accentHex: '#1D4ED8',
    },
    {
      id: 'acc-icici',
      bankName: 'ICICI Bank',
      shortName: 'ICICI',
      maskedNumber: '••3302',
      ifsc: 'ICIC0000192',
      accountType: 'Savings',
      upiId: 'aarav.icici@trustpay',
      balance: 14200,
      isPrimary: false,
      accentHex: '#C2410C',
    },
    {
      id: 'acc-wallet',
      bankName: 'TrustPay Wallet',
      shortName: 'Wallet',
      maskedNumber: 'UPI Lite',
      ifsc: 'TRST0000001',
      accountType: 'Wallet',
      upiId: 'wallet.aarav@trustpay',
      balance: 2450,
      isPrimary: false,
      accentHex: '#7C3AED',
    },
  ],
  transactions: [
    {
      id: 'tx-101',
      utr: '434519820144',
      title: 'Reliance Smart Bazaar',
      subtitle: 'QR Scan Payment',
      recipientUpi: 'smartbazaar@okicici',
      category: 'scan',
      direction: 'debit',
      amount: 1240,
      accountId: 'acc-hdfc',
      accountLabel: 'HDFC ••4821',
      timestamp: 'Today, 06:42 PM',
      status: 'Success',
      note: 'Weekly groceries',
    },
    {
      id: 'tx-102',
      utr: '434490128341',
      title: 'Rohan Kulkarni',
      subtitle: 'Money Received',
      recipientUpi: 'rohan.k@ybl',
      category: 'transfer',
      direction: 'credit',
      amount: 2500,
      accountId: 'acc-hdfc',
      accountLabel: 'HDFC ••4821',
      timestamp: 'Today, 02:15 PM',
      status: 'Success',
      note: 'Dinner split',
    },
    {
      id: 'tx-103',
      utr: '434410982214',
      title: 'Jio Prepaid Recharge',
      subtitle: '9845099210 · 28 Days 5G',
      recipientUpi: 'jiorecharge@trustpay',
      category: 'recharge',
      direction: 'debit',
      amount: 349,
      accountId: 'acc-wallet',
      accountLabel: 'TrustPay Wallet',
      timestamp: 'Yesterday, 09:10 AM',
      status: 'Success',
    },
    {
      id: 'tx-104',
      utr: '434309811245',
      title: 'ACKO Bike Insurance',
      subtitle: 'Comprehensive · KA-01-MG-4821',
      recipientUpi: 'acko.insure@trustpay',
      category: 'insurance',
      direction: 'debit',
      amount: 899,
      accountId: 'acc-sbi',
      accountLabel: 'SBI ••9014',
      timestamp: '08 Dec 2026',
      status: 'Success',
    },
  ],
  policies: [
    {
      id: 'pol-1',
      policyNumber: 'TP-BK-2026-88412',
      category: 'bike',
      planName: 'Two-Wheeler Comprehensive Shield',
      insurer: 'ACKO General Insurance',
      sumInsured: '₹72,000 IDV',
      premiumPaid: 899,
      insuredTarget: 'KA-01-MG-4821 · Royal Enfield Classic 350',
      startDate: '08 Dec 2026',
      expiryDate: '07 Dec 2027',
      status: 'Active',
    },
  ],
  rewards: [
    {
      id: 'rew-1',
      title: 'UPI Scan Cashback',
      amount: 25,
      scratched: false,
      earnedFrom: 'Reliance Smart Bazaar Payment',
      createdAt: 'Today',
    },
    {
      id: 'rew-2',
      title: 'Bill Payment Bonus',
      amount: 15,
      scratched: false,
      earnedFrom: 'Jio Prepaid 5G Recharge',
      createdAt: 'Yesterday',
    },
  ],
};
