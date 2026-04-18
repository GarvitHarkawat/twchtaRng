export type PaymentMethod = 'upi_gpay' | 'upi_phonepe' | 'upi_paytm' | 'cash' | 'card_credit' | 'card_debit' | 'net_banking';
export type ExpenseCategory = 
  | 'food_dining' | 'groceries' | 'transport' | 'shopping' | 'entertainment'
  | 'bills_utilities' | 'health_medical' | 'education' | 'rent' | 'emi_loans'
  | 'insurance' | 'subscriptions' | 'travel' | 'personal_care' | 'gifts_donations'
  | 'other';

export interface Expense {
  id: string;
  amount: number;
  category: ExpenseCategory;
  description: string;
  date: string; // ISO date string
  paymentMethod: PaymentMethod;
  isAnomaly: boolean;
  anomalyReason?: string;
  createdAt: string;
}

export interface Budget {
  category: ExpenseCategory;
  limit: number;
  period: 'daily' | 'weekly' | 'monthly';
}

export interface Goal {
  id: string;
  name: string;
  targetAmount: number;
  savedAmount: number;
  deadline: string;
  emoji: string;
  createdAt: string;
}

export interface Alert {
  id: string;
  type: 'anomaly' | 'budget_exceeded' | 'prediction' | 'suggestion' | 'achievement';
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  severity: 'low' | 'medium' | 'high' | 'critical';
  actionRequired?: boolean;
}

export interface FinancialScore {
  score: number;
  savingsRate: number;
  spendingStability: number;
  budgetDiscipline: number;
  trend: 'improving' | 'stable' | 'declining';
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export interface SpendingPrediction {
  currentPace: number;
  predictedTotal: number;
  budget: number;
  willExceed: boolean;
  exceedAmount: number;
  daysRemaining: number;
}

export interface CategorySpend {
  category: ExpenseCategory;
  amount: number;
  count: number;
  budget: number;
  percentage: number;
}

export const CATEGORY_CONFIG: Record<ExpenseCategory, { label: string; emoji: string; color: string }> = {
  food_dining: { label: 'Food & Dining', emoji: '🍕', color: '#f97316' },
  groceries: { label: 'Groceries', emoji: '🛒', color: '#22c55e' },
  transport: { label: 'Transport', emoji: '🚗', color: '#3b82f6' },
  shopping: { label: 'Shopping', emoji: '🛍️', color: '#ec4899' },
  entertainment: { label: 'Entertainment', emoji: '🎬', color: '#a855f7' },
  bills_utilities: { label: 'Bills & Utilities', emoji: '💡', color: '#eab308' },
  health_medical: { label: 'Health & Medical', emoji: '🏥', color: '#ef4444' },
  education: { label: 'Education', emoji: '📚', color: '#06b6d4' },
  rent: { label: 'Rent', emoji: '🏠', color: '#8b5cf6' },
  emi_loans: { label: 'EMI / Loans', emoji: '🏦', color: '#dc2626' },
  insurance: { label: 'Insurance', emoji: '🛡️', color: '#0ea5e9' },
  subscriptions: { label: 'Subscriptions', emoji: '📺', color: '#f43f5e' },
  travel: { label: 'Travel', emoji: '✈️', color: '#14b8a6' },
  personal_care: { label: 'Personal Care', emoji: '💇', color: '#d946ef' },
  gifts_donations: { label: 'Gifts & Donations', emoji: '🎁', color: '#fb923c' },
  other: { label: 'Other', emoji: '📌', color: '#6b7280' },
};

export const PAYMENT_METHOD_CONFIG: Record<PaymentMethod, { label: string; emoji: string }> = {
  upi_gpay: { label: 'Google Pay', emoji: '📱' },
  upi_phonepe: { label: 'PhonePe', emoji: '💜' },
  upi_paytm: { label: 'Paytm', emoji: '💙' },
  cash: { label: 'Cash', emoji: '💵' },
  card_credit: { label: 'Credit Card', emoji: '💳' },
  card_debit: { label: 'Debit Card', emoji: '💳' },
  net_banking: { label: 'Net Banking', emoji: '🖥️' },
};

export const EXPENSE_CATEGORIES = Object.keys(CATEGORY_CONFIG) as ExpenseCategory[];
