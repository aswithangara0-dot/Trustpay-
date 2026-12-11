export type TrustPayTab = 'home' | 'bills' | 'scan' | 'insurance' | 'history';

export type TxCategory =
  | 'transfer'
  | 'scan'
  | 'recharge'
  | 'bill'
  | 'insurance'
  | 'cashback'
  | 'self';

export interface BankAccount {
  id: string;
  bankName: string;
  shortName: string;
  maskedNumber: string;
  ifsc: string;
  accountType: 'Savings' | 'Wallet';
  upiId: string;
  balance: number;
  isPrimary: boolean;
  accentHex: string;
}

export interface QuickContact {
  id: string;
  name: string;
  phone: string;
  upiId: string;
  initials: string;
  bankTag: string;
}

export interface SampleMerchant {
  id: string;
  name: string;
  upiId: string;
  category: string;
  city: string;
  suggestedAmount: number;
  verified: boolean;
}

export interface TransactionRecord {
  id: string;
  utr: string;
  title: string;
  subtitle: string;
  recipientUpi: string;
  category: TxCategory;
  direction: 'debit' | 'credit';
  amount: number;
  accountId: string;
  accountLabel: string;
  timestamp: string;
  status: 'Success' | 'Pending';
  note?: string;
}

export type InsuranceCategory = 'bike' | 'car' | 'health' | 'term' | 'travel';

export interface InsurancePolicy {
  id: string;
  policyNumber: string;
  category: InsuranceCategory;
  planName: string;
  insurer: string;
  sumInsured: string;
  premiumPaid: number;
  insuredTarget: string;
  startDate: string;
  expiryDate: string;
  status: 'Active';
}

export interface RewardScratchCard {
  id: string;
  title: string;
  amount: number;
  scratched: boolean;
  earnedFrom: string;
  createdAt: string;
}

export interface TrustPayState {
  userName: string;
  userPhone: string;
  userUpiId: string;
  city: string;
  upiPin: string;
  accounts: BankAccount[];
  transactions: TransactionRecord[];
  policies: InsurancePolicy[];
  rewards: RewardScratchCard[];
}
