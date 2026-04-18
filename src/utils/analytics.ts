import { Expense, Budget, Goal, Alert, CATEGORY_CONFIG, ExpenseCategory } from '../types';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, subDays, isWeekend, differenceInDays, startOfWeek, endOfWeek } from 'date-fns';

// ─── Analytics Helpers ───

export function getMonthlyExpenses(expenses: Expense[], date?: Date): Expense[] {
  const d = date || new Date();
  return expenses.filter(e => {
    const eDate = new Date(e.date);
    return eDate.getMonth() === d.getMonth() && eDate.getFullYear() === d.getFullYear();
  });
}

export function getWeeklyExpenses(expenses: Expense[]): Expense[] {
  const now = new Date();
  const start = startOfWeek(now, { weekStartsOn: 1 });
  const end = endOfWeek(now, { weekStartsOn: 1 });
  return expenses.filter(e => {
    const d = new Date(e.date);
    return d >= start && d <= end;
  });
}

export function getTodayExpenses(expenses: Expense[]): Expense[] {
  const today = format(new Date(), 'yyyy-MM-dd');
  return expenses.filter(e => e.date === today);
}

export function getCategoryBreakdown(expenses: Expense[], budgets: Budget[]) {
  const map = new Map<ExpenseCategory, { amount: number; count: number }>();
  expenses.forEach(e => {
    const existing = map.get(e.category) || { amount: 0, count: 0 };
    map.set(e.category, { amount: existing.amount + e.amount, count: existing.count + 1 });
  });

  const total = expenses.reduce((a, e) => a + e.amount, 0);
  return Array.from(map.entries()).map(([category, data]) => {
    const budget = budgets.find(b => b.category === category);
    return {
      category,
      amount: data.amount,
      count: data.count,
      budget: budget?.limit || 0,
      percentage: total > 0 ? (data.amount / total) * 100 : 0,
    };
  }).sort((a, b) => b.amount - a.amount);
}

export function getDailySpendingData(expenses: Expense[], days: number = 30) {
  const now = new Date();
  const start = subDays(now, days - 1);
  const interval = eachDayOfInterval({ start, end: now });

  return interval.map(day => {
    const dateStr = format(day, 'yyyy-MM-dd');
    const dayExpenses = expenses.filter(e => e.date === dateStr);
    return {
      date: format(day, 'dd MMM'),
      fullDate: dateStr,
      amount: dayExpenses.reduce((a, e) => a + e.amount, 0),
      count: dayExpenses.length,
      isWeekend: isWeekend(day),
    };
  });
}

export function getWeeklyTrendData(expenses: Expense[]) {
  const weeks: { label: string; amount: number }[] = [];
  for (let i = 3; i >= 0; i--) {
    const refDate = subDays(new Date(), i * 7);
    const start = startOfWeek(refDate, { weekStartsOn: 1 });
    const end = endOfWeek(refDate, { weekStartsOn: 1 });
    const weekExpenses = expenses.filter(e => {
      const d = new Date(e.date);
      return d >= start && d <= end;
    });
    weeks.push({
      label: `Week ${4 - i}`,
      amount: weekExpenses.reduce((a, e) => a + e.amount, 0),
    });
  }
  return weeks;
}

export function getPaymentMethodBreakdown(expenses: Expense[]) {
  const methods: Record<string, { count: number; amount: number }> = {};
  expenses.forEach(e => {
    if (!methods[e.paymentMethod]) methods[e.paymentMethod] = { count: 0, amount: 0 };
    methods[e.paymentMethod].count++;
    methods[e.paymentMethod].amount += e.amount;
  });
  return Object.entries(methods).map(([method, data]) => ({
    method,
    ...data,
  })).sort((a, b) => b.amount - a.amount);
}

// ─── Financial Score ───

export function calculateFinancialScore(expenses: Expense[], budgets: Budget[], monthlyIncome: number) {
  const monthlyExpenses = getMonthlyExpenses(expenses);
  const totalSpent = monthlyExpenses.reduce((a, e) => a + e.amount, 0);
  const savingsRate = monthlyIncome > 0 ? ((monthlyIncome - totalSpent) / monthlyIncome) * 100 : 0;

  // Spending stability - check variance
  const dailyData = getDailySpendingData(expenses, 30);
  const amounts = dailyData.map(d => d.amount).filter(a => a > 0);
  const avgSpend = amounts.length > 0 ? amounts.reduce((a, b) => a + b, 0) / amounts.length : 0;
  const variance = amounts.length > 1 ? amounts.reduce((a, b) => a + Math.pow(b - avgSpend, 2), 0) / amounts.length : 0;
  const cv = avgSpend > 0 ? Math.sqrt(variance) / avgSpend : 0;
  const stabilityScore = Math.max(0, 100 - cv * 50);

  // Budget discipline
  let budgetAdherence = 0;
  let budgetCount = 0;
  const breakdown = getCategoryBreakdown(monthlyExpenses, budgets);
  breakdown.forEach(cat => {
    if (cat.budget > 0) {
      budgetCount++;
      if (cat.amount <= cat.budget) budgetAdherence++;
      else budgetAdherence += Math.max(0, 1 - (cat.amount - cat.budget) / cat.budget);
    }
  });
  const disciplineScore = budgetCount > 0 ? (budgetAdherence / budgetCount) * 100 : 50;

  const overallScore = Math.round(
    Math.max(0, Math.min(100,
      savingsRate * 0.4 +
      stabilityScore * 0.3 +
      disciplineScore * 0.3
    ))
  );

  let trend: 'improving' | 'stable' | 'declining' = 'stable';
  const weeklyTrend = getWeeklyTrendData(expenses);
  if (weeklyTrend.length >= 2) {
    const lastWeek = weeklyTrend[weeklyTrend.length - 1].amount;
    const prevWeek = weeklyTrend[weeklyTrend.length - 2].amount;
    if (lastWeek < prevWeek * 0.85) trend = 'improving';
    else if (lastWeek > prevWeek * 1.15) trend = 'declining';
  }

  return {
    score: overallScore,
    savingsRate: Math.round(savingsRate * 10) / 10,
    spendingStability: Math.round(stabilityScore),
    budgetDiscipline: Math.round(disciplineScore),
    trend,
  };
}

// ─── Predictions ───

export function predictMonthlySpending(expenses: Expense[], monthlyIncome: number): {
  currentPace: number; predictedTotal: number; budget: number;
  willExceed: boolean; exceedAmount: number; daysRemaining: number;
} {
  const now = new Date();
  const monthStart = startOfMonth(now);
  const monthEnd = endOfMonth(now);
  const daysRemaining = differenceInDays(monthEnd, now) + 1;
  const daysPassed = differenceInDays(now, monthStart) + 1;

  const monthlyExpenses = getMonthlyExpenses(expenses);
  const spentSoFar = monthlyExpenses.reduce((a, e) => a + e.amount, 0);
  const currentPace = daysPassed > 0 ? (spentSoFar / daysPassed) * 30 : 0;
  const predictedTotal = daysPassed > 0 ? (spentSoFar / daysPassed) * (daysPassed + daysRemaining) : 0;

  return {
    currentPace: Math.round(currentPace),
    predictedTotal: Math.round(predictedTotal),
    budget: monthlyIncome,
    willExceed: predictedTotal > monthlyIncome,
    exceedAmount: Math.round(Math.max(0, predictedTotal - monthlyIncome)),
    daysRemaining,
  };
}

// ─── Smart Suggestions ───

export function generateSuggestions(expenses: Expense[], budgets: Budget[], goals: Goal[], monthlyIncome: number): string[] {
  const suggestions: string[] = [];
  const monthlyExpenses = getMonthlyExpenses(expenses);
  const totalSpent = monthlyExpenses.reduce((a, e) => a + e.amount, 0);

  // Food delivery suggestion
  const foodDelivery = monthlyExpenses.filter(e =>
    e.category === 'food_dining' &&
    (e.description.toLowerCase().includes('swiggy') || e.description.toLowerCase().includes('zomato') || e.description.toLowerCase().includes('delivery'))
  );
  if (foodDelivery.length >= 4) {
    const total = foodDelivery.reduce((a, e) => a + e.amount, 0);
    suggestions.push(`🍕 You ordered food delivery ${foodDelivery.length} times this month (₹${total.toLocaleString('en-IN')}). Reducing 2 orders/week could save ₹${Math.round(total * 0.4).toLocaleString('en-IN')}/month.`);
  }

  // Shopping alert
  const shoppingExpenses = monthlyExpenses.filter(e => e.category === 'shopping');
  const shoppingTotal = shoppingExpenses.reduce((a, e) => a + e.amount, 0);
  const shoppingBudget = budgets.find(b => b.category === 'shopping');
  if (shoppingBudget && shoppingTotal > shoppingBudget.limit * 0.7) {
    suggestions.push(`🛍️ Shopping at ₹${shoppingTotal.toLocaleString('en-IN')} is ${Math.round(shoppingTotal / shoppingBudget.limit * 100)}% of budget. Consider a 48-hour rule before purchases.`);
  }

  // Subscription optimization
  const subs = monthlyExpenses.filter(e => e.category === 'subscriptions');
  if (subs.length >= 2) {
    const total = subs.reduce((a, e) => a + e.amount, 0);
    suggestions.push(`📺 You have ${subs.length} active subscriptions (₹${total.toLocaleString('en-IN')}/month). Switching to annual plans could save ₹${Math.round(total * 0.2).toLocaleString('en-IN')}/year.`);
  }

  // Weekend overspending
  const weekendExpenses = expenses.filter(e => isWeekend(new Date(e.date)));
  const weekdayExpenses = expenses.filter(e => !isWeekend(new Date(e.date)));
  if (weekendExpenses.length > 5 && weekdayExpenses.length > 5) {
    const avgWeekend = weekendExpenses.reduce((a, e) => a + e.amount, 0) / weekendExpenses.length;
    const avgWeekday = weekdayExpenses.reduce((a, e) => a + e.amount, 0) / weekdayExpenses.length;
    if (avgWeekend > avgWeekday * 1.8) {
      suggestions.push(`🎯 Weekend spending (avg ₹${Math.round(avgWeekend).toLocaleString('en-IN')}) is ${Math.round(avgWeekend / avgWeekday)}× higher than weekdays. Set a weekend budget of ₹1,500.`);
    }
  }

  // Late night food
  const lateNightFood = expenses.filter(e => {
    const hour = new Date(e.createdAt).getHours();
    return e.category === 'food_dining' && hour >= 22;
  });
  if (lateNightFood.length >= 2) {
    suggestions.push(`🌙 Detected ${lateNightFood.length} late-night food orders (after 10 PM). Total: ₹${lateNightFood.reduce((a, e) => a + e.amount, 0).toLocaleString('en-IN')}. Meal prepping could help.`);
  }

  // Savings rate
  const savingsRate = ((monthlyIncome - totalSpent) / monthlyIncome) * 100;
  if (savingsRate < 20) {
    suggestions.push(`💰 Your savings rate is ${savingsRate.toFixed(1)}% (recommended: 20-30%). Try the 50/30/20 rule: 50% needs, 30% wants, 20% savings.`);
  }

  // Goal suggestions
  goals.forEach(goal => {
    const remaining = goal.targetAmount - goal.savedAmount;
    const daysLeft = differenceInDays(new Date(goal.deadline), new Date());
    if (daysLeft > 0) {
      const dailyNeeded = remaining / daysLeft;
      if (dailyNeeded > monthlyIncome * 0.05) {
        suggestions.push(`🎯 "${goal.name}" needs ₹${Math.round(dailyNeeded).toLocaleString('en-IN')}/day. Consider extending deadline or increasing savings.`);
      }
    }
  });

  // Prediction warning
  const prediction = predictMonthlySpending(expenses, monthlyIncome);
  if (prediction.willExceed) {
    suggestions.push(`📊 At current pace, you'll exceed your income by ₹${prediction.exceedAmount.toLocaleString('en-IN')} this month. Cut ₹${Math.round(prediction.exceedAmount / prediction.daysRemaining).toLocaleString('en-IN')}/day to stay on track.`);
  }

  if (suggestions.length === 0) {
    suggestions.push('✅ Great financial discipline! Keep tracking your expenses for better insights.');
  }

  return suggestions;
}

// ─── Behavior Patterns ───

export function detectPatterns(expenses: Expense[]): string[] {
  const patterns: string[] = [];

  // Weekend pattern
  const weekendExpenses = expenses.filter(e => isWeekend(new Date(e.date)));
  if (weekendExpenses.length > 10) {
    const weekendFood = weekendExpenses.filter(e => e.category === 'food_dining');
    if (weekendFood.length > weekendExpenses.length * 0.5) {
      patterns.push('🍔 Weekend overspending habit — mostly on food & dining');
    }
    const weekendShopping = weekendExpenses.filter(e => e.category === 'shopping');
    if (weekendShopping.length > 3) {
      patterns.push('🛍️ Impulse shopping pattern on weekends detected');
    }
  }

  // Late night pattern
  const lateNight = expenses.filter(e => {
    const h = new Date(e.createdAt).getHours();
    return h >= 22 && e.category === 'food_dining';
  });
  if (lateNight.length >= 3) {
    patterns.push('🌙 Late-night food delivery spike after 10 PM');
  }

  // Frequency patterns
  const dailyData = getDailySpendingData(expenses, 30);
  const highSpendDays = dailyData.filter(d => d.amount > 3000);
  if (highSpendDays.length > 3) {
    patterns.push('💰 Frequent high-spend days (₹3,000+) — may indicate impulse spending');
  }

  // Category patterns
  const foodExpenses = expenses.filter(e => e.category === 'food_dining');
  if (foodExpenses.length > expenses.length * 0.4) {
    patterns.push('🍕 High food spending frequency — 40%+ transactions are food related');
  }

  // Increasing trend
  const weeklyTrend = getWeeklyTrendData(expenses);
  if (weeklyTrend.length >= 3) {
    const recent = weeklyTrend.slice(-2);
    const older = weeklyTrend.slice(0, 2);
    const recentAvg = recent.reduce((a, b) => a + b.amount, 0) / recent.length;
    const olderAvg = older.reduce((a, b) => a + b.amount, 0) / older.length;
    if (recentAvg > olderAvg * 1.3) {
      patterns.push('📈 Spending trend increasing — last 2 weeks 30%+ higher than before');
    }
  }

  return patterns.length > 0 ? patterns : ['📊 Keep tracking to detect more patterns!'];
}

// ─── Chatbot ───

export function generateChatResponse(
  query: string,
  expenses: Expense[],
  budgets: Budget[],
  goals: Goal[],
  alerts: Alert[],
  monthlyIncome: number
): string {
  const q = query.toLowerCase().trim();
  const monthlyExpenses = getMonthlyExpenses(expenses);
  const totalSpent = monthlyExpenses.reduce((a, e) => a + e.amount, 0);
  const todayExpenses = getTodayExpenses(expenses);
  const todayTotal = todayExpenses.reduce((a, e) => a + e.amount, 0);
  const breakdown = getCategoryBreakdown(monthlyExpenses, budgets);
  const prediction = predictMonthlySpending(expenses, monthlyIncome);
  const score = calculateFinancialScore(expenses, budgets, monthlyIncome);

  // Greetings
  if (q.match(/^(hi|hello|hey|good morning|good evening|namaste)/)) {
    return `👋 Namaste! I'm your FinanceGuard AI assistant. I can help you with:\n\n• 💰 Expense analysis & breakdown\n• 📊 Budget status & predictions\n• 🎯 Goal progress tracking\n• 💡 Smart savings suggestions\n• 🔍 Anomaly & pattern detection\n\nJust ask me anything about your finances!`;
  }

  // Total spend
  if (q.match(/(how much|total|spent|spend).*(month|this month)/)) {
    const topCat = breakdown[0];
    return `📊 **This Month's Spending: ₹${totalSpent.toLocaleString('en-IN')}**\n\n` +
      `• Income: ₹${monthlyIncome.toLocaleString('en-IN')}\n` +
      `• Spent: ₹${totalSpent.toLocaleString('en-IN')} (${Math.round(totalSpent / monthlyIncome * 100)}% of income)\n` +
      `• Remaining: ₹${(monthlyIncome - totalSpent).toLocaleString('en-IN')}\n` +
      `• Top category: ${topCat ? CATEGORY_CONFIG[topCat.category].emoji + ' ' + CATEGORY_CONFIG[topCat.category].label + ' (₹' + topCat.amount.toLocaleString('en-IN') + ')' : 'N/A'}\n\n` +
      `${prediction.willExceed ? '⚠️ At current pace, you\'ll exceed your income by ₹' + prediction.exceedAmount.toLocaleString('en-IN') + '!' : '✅ You\'re on track with your spending.'}`;
  }

  // Today's spend
  if (q.match(/(today|day).*(spend|spent|expense)/)) {
    return `📅 **Today's Expenses: ₹${todayTotal.toLocaleString('en-IN')}**\n\n` +
      (todayExpenses.length > 0
        ? todayExpenses.map(e => `• ${CATEGORY_CONFIG[e.category].emoji} ₹${e.amount.toLocaleString('en-IN')} - ${e.description}`).join('\n')
        : 'No expenses recorded today yet.');
  }

  // Where did I spend
  if (q.match(/(where|most|category|categories|breakdown)/)) {
    const top5 = breakdown.slice(0, 5);
    return `📊 **Spending Breakdown This Month:**\n\n` +
      top5.map((c, i) => `${i + 1}. ${CATEGORY_CONFIG[c.category].emoji} **${CATEGORY_CONFIG[c.category].label}**: ₹${c.amount.toLocaleString('en-IN')} (${c.percentage.toFixed(1)}%)`).join('\n') +
      `\n\n💡 ${breakdown[0] ? CATEGORY_CONFIG[breakdown[0].category].label + ' is your biggest expense at ' + breakdown[0].percentage.toFixed(0) + '% of total spending.' : ''}`;
  }

  // Budget
  if (q.match(/(budget|limit|remaining)/)) {
    const overBudget = breakdown.filter(c => c.budget > 0 && c.amount > c.budget);
    const underBudget = breakdown.filter(c => c.budget > 0 && c.amount <= c.budget);
    let response = `📋 **Budget Status:**\n\n`;
    if (overBudget.length > 0) {
      response += `🚨 **Over Budget:**\n` +
        overBudget.map(c => `• ${CATEGORY_CONFIG[c.category].emoji} ${CATEGORY_CONFIG[c.category].label}: ₹${c.amount.toLocaleString('en-IN')} / ₹${c.budget.toLocaleString('en-IN')} (exceeded by ₹${(c.amount - c.budget).toLocaleString('en-IN')})`).join('\n') + '\n\n';
    }
    if (underBudget.length > 0) {
      response += `✅ **Within Budget:**\n` +
        underBudget.map(c => `• ${CATEGORY_CONFIG[c.category].emoji} ${CATEGORY_CONFIG[c.category].label}: ₹${c.amount.toLocaleString('en-IN')} / ₹${c.budget.toLocaleString('en-IN')} (₹${(c.budget - c.amount).toLocaleString('en-IN')} remaining)`).join('\n');
    }
    return response;
  }

  // Save money
  if (q.match(/(save|saving|reduce|cut|how can i)/)) {
    const suggestions = generateSuggestions(expenses, budgets, goals, monthlyIncome);
    return `💡 **Smart Savings Tips for You:**\n\n` +
      suggestions.map(s => `• ${s}`).join('\n') +
      `\n\n💰 **Potential monthly savings: ₹${Math.round(totalSpent * 0.15).toLocaleString('en-IN')} - ₹${Math.round(totalSpent * 0.25).toLocaleString('en-IN')}**`;
  }

  // Goals
  if (q.match(/(goal|goals|target|saving.*for)/)) {
    if (goals.length === 0) return "You haven't set any goals yet. Go to Goals section to create one!";
    return `🎯 **Your Goals:**\n\n` +
      goals.map(g => {
        const progress = (g.savedAmount / g.targetAmount * 100).toFixed(0);
        const remaining = g.targetAmount - g.savedAmount;
        const daysLeft = differenceInDays(new Date(g.deadline), new Date());
        return `${g.emoji} **${g.name}**\n   Progress: ₹${g.savedAmount.toLocaleString('en-IN')} / ₹${g.targetAmount.toLocaleString('en-IN')} (${progress}%)\n   Remaining: ₹${remaining.toLocaleString('en-IN')} | ${daysLeft} days left\n   Daily savings needed: ₹${(daysLeft > 0 ? Math.round(remaining / daysLeft) : 0).toLocaleString('en-IN')}`;
      }).join('\n\n');
  }

  // Score
  if (q.match(/(score|health|rating|financial)/)) {
    return `📈 **Financial Health Score: ${score.score}/100**\n\n` +
      `• 💰 Savings Rate: ${score.savingsRate}/100\n` +
      `• 📊 Spending Stability: ${score.spendingStability}/100\n` +
      `• 📋 Budget Discipline: ${score.budgetDiscipline}/100\n` +
      `• 📈 Trend: ${score.trend === 'improving' ? '🟢 Improving' : score.trend === 'stable' ? '🟡 Stable' : '🔴 Declining'}\n\n` +
      (score.score >= 80 ? '🌟 Excellent! You\'re managing your finances really well!' :
        score.score >= 60 ? '👍 Good! Some areas to improve for better financial health.' :
          '⚠️ Needs attention. Focus on reducing unnecessary expenses and staying within budget.');
  }

  // Prediction
  if (q.match(/(predict|next week|next month|forecast|will i|future)/)) {
    return `🔮 **Spending Prediction:**\n\n` +
      `• Current pace: ₹${prediction.currentPace.toLocaleString('en-IN')}/month\n` +
      `• Predicted total: ₹${prediction.predictedTotal.toLocaleString('en-IN')}\n` +
      `• Monthly income: ₹${monthlyIncome.toLocaleString('en-IN')}\n` +
      `• Days remaining: ${prediction.daysRemaining}\n\n` +
      (prediction.willExceed
        ? `🚨 **You are likely to exceed your monthly budget by ₹${prediction.exceedAmount.toLocaleString('en-IN')}** at current pace!\n\n💡 Reduce daily spending by ₹${Math.round(prediction.exceedAmount / prediction.daysRemaining).toLocaleString('en-IN')} to stay on track.`
        : `✅ You're on track! Expected to save ₹${(monthlyIncome - prediction.predictedTotal).toLocaleString('en-IN')} this month.`);
  }

  // Anomalies
  if (q.match(/(anomal|unusual|strange|weird|suspicious)/)) {
    const anomalies = expenses.filter(e => e.isAnomaly);
    const unreadAlerts = alerts.filter(a => a.type === 'anomaly' && !a.read);
    return `🔍 **Anomaly Report:**\n\n` +
      `• Total anomalies detected: ${anomalies.length}\n` +
      `• Unread alerts: ${unreadAlerts.length}\n\n` +
      (anomalies.length > 0
        ? anomalies.slice(0, 5).map(a =>
          `⚠️ ₹${a.amount.toLocaleString('en-IN')} - ${a.description}\n   ${a.anomalyReason || 'Unusual pattern detected'}`
        ).join('\n\n')
        : 'No anomalies detected. Your spending looks normal!');
  }

  // Patterns
  if (q.match(/(pattern|habit|behavior|behaviour|trend)/)) {
    const patterns = detectPatterns(expenses);
    return `🧠 **Detected Patterns:**\n\n` + patterns.map(p => `• ${p}`).join('\n');
  }

  // Help
  if (q.match(/(help|what can you|features|how to)/)) {
    return `🤖 **I can help you with:**\n\n` +
      `• "How much did I spend this month?"\n` +
      `• "Where did I spend most?"\n` +
      `• "What's my budget status?"\n` +
      `• "How can I save ₹5000?"\n` +
      `• "What's my financial score?"\n` +
      `• "Predict next month spending"\n` +
      `• "Any anomalies?"\n` +
      `• "Show my spending patterns"\n` +
      `• "What's my goal progress?"\n` +
      `• "Today's expenses"\n\n` +
      `Just ask naturally! 💬`;
  }

  // Cash expenses
  if (q.match(/(cash|offline)/)) {
    const cashExpenses = expenses.filter(e => e.paymentMethod === 'cash');
    const total = cashExpenses.reduce((a, e) => a + e.amount, 0);
    return `💵 **Cash Expenses:**\n\n` +
      `• Total: ₹${total.toLocaleString('en-IN')}\n` +
      `• Count: ${cashExpenses.length} transactions\n` +
      `• % of total: ${(total / (expenses.reduce((a, e) => a + e.amount, 0) || 1) * 100).toFixed(1)}%\n\n` +
      (cashExpenses.length > 0
        ? cashExpenses.slice(0, 5).map(e => `• ₹${e.amount.toLocaleString('en-IN')} - ${e.description} (${e.date})`).join('\n')
        : 'No cash expenses recorded.');
  }

  // UPI
  if (q.match(/(upi|gpay|phonepe|paytm|online)/)) {
    const upiExpenses = expenses.filter(e => e.paymentMethod.startsWith('upi'));
    const total = upiExpenses.reduce((a, e) => a + e.amount, 0);
    return `📱 **UPI Expenses:**\n\n` +
      `• Total: ₹${total.toLocaleString('en-IN')}\n` +
      `• Count: ${upiExpenses.length} transactions\n\n` +
      `Breakdown by UPI app:\n` +
      `• GPay: ₹${expenses.filter(e => e.paymentMethod === 'upi_gpay').reduce((a, e) => a + e.amount, 0).toLocaleString('en-IN')}\n` +
      `• PhonePe: ₹${expenses.filter(e => e.paymentMethod === 'upi_phonepe').reduce((a, e) => a + e.amount, 0).toLocaleString('en-IN')}\n` +
      `• Paytm: ₹${expenses.filter(e => e.paymentMethod === 'upi_paytm').reduce((a, e) => a + e.amount, 0).toLocaleString('en-IN')}`;
  }

  // Default fallback - general financial summary
  return `📊 **Quick Financial Summary:**\n\n` +
    `💰 This month: ₹${totalSpent.toLocaleString('en-IN')} spent of ₹${monthlyIncome.toLocaleString('en-IN')}\n` +
    `📈 Financial Score: ${score.score}/100\n` +
    `🎯 Active goals: ${goals.length}\n` +
    `🔔 Unread alerts: ${alerts.filter(a => !a.read).length}\n\n` +
    `💡 Try asking:\n` +
    `• "How can I save money?"\n` +
    `• "Where did I spend most?"\n` +
    `• "What's my budget status?"\n` +
    `• "Predict my spending"\n` +
    `• "Show anomalies"`;
}
