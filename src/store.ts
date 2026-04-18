import { Expense, Budget, Goal, Alert, ExpenseCategory } from './types';

const STORAGE_KEYS = {
  EXPENSES: 'fin guard_expenses',
  BUDGETS: 'fin guard_budgets',
  GOALS: 'fin guard_goals',
  ALERTS: 'fin guard_alerts',
  MONTHLY_INCOME: 'fin guard_income',
  ONBOARDED: 'fin guard_onboarded',
};

// Generate ID
const genId = () => Math.random().toString(36).substring(2, 11) + Date.now().toString(36);

// Sample data generator
function generateSampleData(): { expenses: Expense[]; budgets: Budget[]; goals: Goal[]; alerts: Alert[] } {
  const now = new Date();
  const expenses: Expense[] = [];

  const sampleExpenses = [
    { amount: 250, category: 'food_dining' as ExpenseCategory, description: 'Lunch at restaurant', paymentMethod: 'upi_gpay' as const, daysAgo: 0 },
    { amount: 1200, category: 'groceries' as ExpenseCategory, description: 'Monthly vegetables & fruits', paymentMethod: 'upi_phonepe' as const, daysAgo: 0 },
    { amount: 150, category: 'transport' as ExpenseCategory, description: 'Uber to office', paymentMethod: 'upi_gpay' as const, daysAgo: 0 },
    { amount: 500, category: 'shopping' as ExpenseCategory, description: 'T-shirt from Myntra', paymentMethod: 'card_credit' as const, daysAgo: 1 },
    { amount: 300, category: 'food_dining' as ExpenseCategory, description: 'Dinner at cafe', paymentMethod: 'upi_gpay' as const, daysAgo: 1 },
    { amount: 4500, category: 'rent' as ExpenseCategory, description: 'Monthly rent share', paymentMethod: 'upi_phonepe' as const, daysAgo: 1 },
    { amount: 800, category: 'bills_utilities' as ExpenseCategory, description: 'Electricity bill', paymentMethod: 'net_banking' as const, daysAgo: 2 },
    { amount: 149, category: 'subscriptions' as ExpenseCategory, description: 'Netflix monthly', paymentMethod: 'card_credit' as const, daysAgo: 2 },
    { amount: 200, category: 'personal_care' as ExpenseCategory, description: 'Haircut & grooming', paymentMethod: 'cash' as const, daysAgo: 3 },
    { amount: 3500, category: 'shopping' as ExpenseCategory, description: 'Amazon sale - headphones', paymentMethod: 'card_credit' as const, daysAgo: 3 },
    { amount: 180, category: 'food_dining' as ExpenseCategory, description: 'Swiggy dinner', paymentMethod: 'upi_phonepe' as const, daysAgo: 3 },
    { amount: 500, category: 'health_medical' as ExpenseCategory, description: 'Medicine from Apollo', paymentMethod: 'upi_gpay' as const, daysAgo: 4 },
    { amount: 2500, category: 'education' as ExpenseCategory, description: 'Udemy course', paymentMethod: 'card_debit' as const, daysAgo: 4 },
    { amount: 600, category: 'entertainment' as ExpenseCategory, description: 'Movie tickets - PVR', paymentMethod: 'upi_phonepe' as const, daysAgo: 5 },
    { amount: 350, category: 'transport' as ExpenseCategory, description: 'Ola auto', paymentMethod: 'cash' as const, daysAgo: 5 },
    { amount: 450, category: 'food_dining' as ExpenseCategory, description: 'Zomato delivery', paymentMethod: 'upi_gpay' as const, daysAgo: 6 },
    { amount: 2800, category: 'shopping' as ExpenseCategory, description: 'Flipkart - clothes', paymentMethod: 'card_credit' as const, daysAgo: 7 },
    { amount: 200, category: 'food_dining' as ExpenseCategory, description: 'Chai & snacks', paymentMethod: 'cash' as const, daysAgo: 7 },
    { amount: 750, category: 'bills_utilities' as ExpenseCategory, description: 'WiFi bill - Jio', paymentMethod: 'upi_phonepe' as const, daysAgo: 8 },
    { amount: 350, category: 'transport' as ExpenseCategory, description: 'Metro card recharge', paymentMethod: 'upi_paytm' as const, daysAgo: 9 },
    { amount: 150, category: 'food_dining' as ExpenseCategory, description: 'Morning breakfast', paymentMethod: 'cash' as const, daysAgo: 9 },
    { amount: 7500, category: 'emi_loans' as ExpenseCategory, description: 'Phone EMI', paymentMethod: 'net_banking' as const, daysAgo: 10 },
    { amount: 5000, category: 'shopping' as ExpenseCategory, description: 'OnePlus earbuds', paymentMethod: 'card_credit' as const, daysAgo: 10 },
    { amount: 350, category: 'food_dining' as ExpenseCategory, description: 'Lunch with friends', paymentMethod: 'upi_gpay' as const, daysAgo: 11 },
    { amount: 299, category: 'subscriptions' as ExpenseCategory, description: 'Amazon Prime', paymentMethod: 'card_credit' as const, daysAgo: 12 },
    { amount: 400, category: 'transport' as ExpenseCategory, description: 'Rapido bike', paymentMethod: 'upi_gpay' as const, daysAgo: 12 },
    { amount: 2200, category: 'groceries' as ExpenseCategory, description: 'BigBasket order', paymentMethod: 'upi_phonepe' as const, daysAgo: 13 },
    { amount: 180, category: 'food_dining' as ExpenseCategory, description: 'Evening chai & samosa', paymentMethod: 'cash' as const, daysAgo: 14 },
    { amount: 1500, category: 'personal_care' as ExpenseCategory, description: 'Skin care products', paymentMethod: 'upi_paytm' as const, daysAgo: 15 },
    { amount: 1000, category: 'gifts_donations' as ExpenseCategory, description: 'Friend birthday gift', paymentMethod: 'upi_gpay' as const, daysAgo: 16 },
    { amount: 8000, category: 'travel' as ExpenseCategory, description: 'Weekend trip to Goa', paymentMethod: 'card_credit' as const, daysAgo: 18 },
    { amount: 600, category: 'food_dining' as ExpenseCategory, description: 'Restaurant dinner', paymentMethod: 'upi_gpay' as const, daysAgo: 20 },
    { amount: 15000, category: 'insurance' as ExpenseCategory, description: 'Health insurance quarterly', paymentMethod: 'net_banking' as const, daysAgo: 25 },
    { amount: 3500, category: 'shopping' as ExpenseCategory, description: 'Lifestyle sale shopping', paymentMethod: 'card_credit' as const, daysAgo: 22 },
    { amount: 250, category: 'food_dining' as ExpenseCategory, description: 'Street food binge', paymentMethod: 'cash' as const, daysAgo: 23 },
    { amount: 900, category: 'entertainment' as ExpenseCategory, description: 'Gaming subscription annual', paymentMethod: 'card_debit' as const, daysAgo: 26 },
    { amount: 50000, category: 'shopping' as ExpenseCategory, description: 'New iPhone on EMI down payment', paymentMethod: 'card_credit' as const, daysAgo: 27 },
  ];

  sampleExpenses.forEach(s => {
    const date = new Date(now);
    date.setDate(date.getDate() - s.daysAgo);
    expenses.push({
      id: genId(),
      amount: s.amount,
      category: s.category,
      description: s.description,
      date: date.toISOString().split('T')[0],
      paymentMethod: s.paymentMethod,
      isAnomaly: false,
      createdAt: date.toISOString(),
    });
  });

  // Mark anomalies
  const foodExpenses = expenses.filter(e => e.category === 'food_dining');
  if (foodExpenses.length > 0) {
    const avgFood = foodExpenses.reduce((a, b) => a + b.amount, 0) / foodExpenses.length;
    foodExpenses.forEach(e => {
      if (e.amount > avgFood * 2.5) {
        e.isAnomaly = true;
        e.anomalyReason = `₹${e.amount} is ${(e.amount / avgFood).toFixed(1)}× higher than your average food spend of ₹${Math.round(avgFood)}`;
      }
    });
  }

  // Mark the iPhone as anomaly
  const iphoneExp = expenses.find(e => e.description.includes('iPhone'));
  if (iphoneExp) {
    iphoneExp.isAnomaly = true;
    iphoneExp.anomalyReason = `₹${iphoneExp.amount} is an unusually large transaction - ${(50000 / 3000).toFixed(1)}× higher than your average spend`;
  }

  const budgets: Budget[] = [
    { category: 'food_dining', limit: 6000, period: 'monthly' },
    { category: 'groceries', limit: 5000, period: 'monthly' },
    { category: 'transport', limit: 3000, period: 'monthly' },
    { category: 'shopping', limit: 8000, period: 'monthly' },
    { category: 'entertainment', limit: 2000, period: 'monthly' },
    { category: 'bills_utilities', limit: 5000, period: 'monthly' },
    { category: 'subscriptions', limit: 1000, period: 'monthly' },
    { category: 'personal_care', limit: 2000, period: 'monthly' },
  ];

  const goals: Goal[] = [
    { id: genId(), name: 'Buy a Laptop', targetAmount: 60000, savedAmount: 18500, deadline: '2025-12-31', emoji: '💻', createdAt: new Date().toISOString() },
    { id: genId(), name: 'Travel Fund - Goa', targetAmount: 25000, savedAmount: 8000, deadline: '2025-10-15', emoji: '✈️', createdAt: new Date().toISOString() },
    { id: genId(), name: 'Emergency Fund', targetAmount: 100000, savedAmount: 35000, deadline: '2026-06-30', emoji: '🏦', createdAt: new Date().toISOString() },
  ];

  const alerts: Alert[] = [
    {
      id: genId(), type: 'anomaly', title: 'Unusual Transaction Detected',
      message: 'Your ₹50,000 expense for iPhone is 16× higher than your average spending. Please verify this transaction.',
      timestamp: new Date(now.getTime() - 27 * 86400000).toISOString(), read: false, severity: 'critical', actionRequired: true,
    },
    {
      id: genId(), type: 'budget_exceeded', title: 'Shopping Budget Exceeded!',
      message: 'You\'ve spent ₹14,300 on Shopping this month, exceeding your ₹8,000 budget by ₹6,300 (78.8%). Consider reducing non-essential purchases.',
      timestamp: new Date(now.getTime() - 3 * 86400000).toISOString(), read: false, severity: 'high',
    },
    {
      id: genId(), type: 'prediction', title: 'Budget Overspend Prediction',
      message: 'At your current pace, you are likely to exceed your monthly budget by ₹4,500. Reducing 2 food deliveries per week could save ₹1,800.',
      timestamp: new Date(now.getTime() - 1 * 86400000).toISOString(), read: false, severity: 'medium',
    },
    {
      id: genId(), type: 'suggestion', title: 'Smart Savings Tip',
      message: 'Switching to annual Netflix subscription saves ₹358/year. Your weekend food delivery orders average ₹800 — cooking at home could save ₹2,400/month.',
      timestamp: new Date(now.getTime() - 2 * 86400000).toISOString(), read: false, severity: 'low',
    },
    {
      id: genId(), type: 'suggestion', title: 'Pattern Detected: Weekend Overspending',
      message: 'You tend to spend 2.5× more on weekends compared to weekdays. Setting a weekend budget of ₹1,500 could help control impulse spending.',
      timestamp: new Date(now.getTime() - 5 * 86400000).toISOString(), read: false, severity: 'medium',
    },
    {
      id: genId(), type: 'achievement', title: '🏆 Great Job!',
      message: 'Your food delivery spending decreased by 30% compared to last month. Keep it up!',
      timestamp: new Date(now.getTime() - 4 * 86400000).toISOString(), read: true, severity: 'low',
    },
  ];

  return { expenses, budgets, goals, alerts };
}

// Store class
class Store {
  private listeners: Set<() => void> = new Set();

  subscribe(listener: () => void) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private notify() {
    this.listeners.forEach(l => l());
  }

  // Expenses
  getExpenses(): Expense[] {
    const data = localStorage.getItem(STORAGE_KEYS.EXPENSES);
    if (!data) {
      const sample = generateSampleData();
      this.setExpenses(sample.expenses);
      this.setBudgets(sample.budgets);
      this.setGoals(sample.goals);
      this.setAlerts(sample.alerts);
      localStorage.setItem(STORAGE_KEYS.MONTHLY_INCOME, '45000');
      localStorage.setItem(STORAGE_KEYS.ONBOARDED, 'true');
      return sample.expenses;
    }
    return JSON.parse(data);
  }

  setExpenses(expenses: Expense[]) {
    localStorage.setItem(STORAGE_KEYS.EXPENSES, JSON.stringify(expenses));
    this.notify();
  }

  addExpense(expense: Omit<Expense, 'id' | 'isAnomaly' | 'anomalyReason' | 'createdAt'>): Expense {
    const expenses = this.getExpenses();
    const newExpense: Expense = {
      ...expense,
      id: genId(),
      isAnomaly: false,
      createdAt: new Date().toISOString(),
    };

    // Check for anomaly
    const catExpenses = expenses.filter(e => e.category === expense.category);
    if (catExpenses.length >= 3) {
      const avg = catExpenses.reduce((a, b) => a + b.amount, 0) / catExpenses.length;
      if (expense.amount > avg * 3) {
        newExpense.isAnomaly = true;
        newExpense.anomalyReason = `₹${expense.amount.toLocaleString('en-IN')} is ${(expense.amount / avg).toFixed(1)}× higher than your average ${expense.category.replace('_', ' ')} spend of ₹${Math.round(avg).toLocaleString('en-IN')}`;
        this.addAlert({
          type: 'anomaly',
          title: '⚠️ Anomaly Detected!',
          message: newExpense.anomalyReason,
          severity: 'high',
          actionRequired: true,
        });
      }
    }

    // Check duplicate
    const recentDuplicate = expenses.find(e =>
      e.amount === expense.amount &&
      e.category === expense.category &&
      Math.abs(new Date(e.date).getTime() - new Date(expense.date).getTime()) < 86400000
    );
    if (recentDuplicate) {
      newExpense.isAnomaly = true;
      newExpense.anomalyReason = 'Possible duplicate transaction detected — same amount & category within 24 hours';
      this.addAlert({
        type: 'anomaly',
        title: '🔄 Duplicate Transaction?',
        message: `₹${expense.amount.toLocaleString('en-IN')} ${expense.category.replace(/_/g, ' ')} — similar transaction found within 24 hours.`,
        severity: 'medium',
      });
    }

    // Check budget
    const budgets = this.getBudgets();
    const budget = budgets.find(b => b.category === expense.category);
    if (budget) {
      const monthExpenses = expenses.filter(e =>
        e.category === expense.category &&
        new Date(e.date).getMonth() === new Date(expense.date).getMonth() &&
        new Date(e.date).getFullYear() === new Date(expense.date).getFullYear()
      );
      const monthTotal = monthExpenses.reduce((a, b) => a + b.amount, 0) + expense.amount;
      if (monthTotal > budget.limit) {
        this.addAlert({
          type: 'budget_exceeded',
          title: `🚨 ${expense.category.replace(/_/g, ' ')} Budget Exceeded!`,
          message: `You've spent ₹${monthTotal.toLocaleString('en-IN')} out of ₹${budget.limit.toLocaleString('en-IN')} budget. Over by ₹${(monthTotal - budget.limit).toLocaleString('en-IN')}.`,
          severity: 'high',
        });
      } else if (monthTotal > budget.limit * 0.8) {
        this.addAlert({
          type: 'budget_exceeded',
          title: `⚠️ ${expense.category.replace(/_/g, ' ')} Budget Warning`,
          message: `You've used ${Math.round(monthTotal / budget.limit * 100)}% of your ₹${budget.limit.toLocaleString('en-IN')} budget. ₹${(budget.limit - monthTotal).toLocaleString('en-IN')} remaining.`,
          severity: 'medium',
        });
      }
    }

    expenses.unshift(newExpense);
    this.setExpenses(expenses);
    return newExpense;
  }

  deleteExpense(id: string) {
    const expenses = this.getExpenses().filter(e => e.id !== id);
    this.setExpenses(expenses);
  }

  // Budgets
  getBudgets(): Budget[] {
    const data = localStorage.getItem(STORAGE_KEYS.BUDGETS);
    return data ? JSON.parse(data) : [];
  }

  setBudgets(budgets: Budget[]) {
    localStorage.setItem(STORAGE_KEYS.BUDGETS, JSON.stringify(budgets));
    this.notify();
  }

  // Goals
  getGoals(): Goal[] {
    const data = localStorage.getItem(STORAGE_KEYS.GOALS);
    return data ? JSON.parse(data) : [];
  }

  setGoals(goals: Goal[]) {
    localStorage.setItem(STORAGE_KEYS.GOALS, JSON.stringify(goals));
    this.notify();
  }

  addGoal(goal: Omit<Goal, 'id' | 'createdAt'>) {
    const goals = this.getGoals();
    goals.push({ ...goal, id: genId(), createdAt: new Date().toISOString() });
    this.setGoals(goals);
  }

  updateGoal(id: string, updates: Partial<Goal>) {
    const goals = this.getGoals().map(g => g.id === id ? { ...g, ...updates } : g);
    this.setGoals(goals);
  }

  deleteGoal(id: string) {
    this.setGoals(this.getGoals().filter(g => g.id !== id));
  }

  // Alerts
  getAlerts(): Alert[] {
    const data = localStorage.getItem(STORAGE_KEYS.ALERTS);
    return data ? JSON.parse(data) : [];
  }

  setAlerts(alerts: Alert[]) {
    localStorage.setItem(STORAGE_KEYS.ALERTS, JSON.stringify(alerts));
    this.notify();
  }

  addAlert(alert: Omit<Alert, 'id' | 'timestamp' | 'read'>) {
    const alerts = this.getAlerts();
    alerts.unshift({
      ...alert,
      id: genId(),
      timestamp: new Date().toISOString(),
      read: false,
    });
    this.setAlerts(alerts);
  }

  markAlertRead(id: string) {
    const alerts = this.getAlerts().map(a => a.id === id ? { ...a, read: true } : a);
    this.setAlerts(alerts);
  }

  markAllAlertsRead() {
    const alerts = this.getAlerts().map(a => ({ ...a, read: true }));
    this.setAlerts(alerts);
  }

  // Income
  getMonthlyIncome(): number {
    return parseInt(localStorage.getItem(STORAGE_KEYS.MONTHLY_INCOME) || '45000');
  }

  setMonthlyIncome(income: number) {
    localStorage.setItem(STORAGE_KEYS.MONTHLY_INCOME, income.toString());
    this.notify();
  }
}

export const store = new Store();
export { genId };
