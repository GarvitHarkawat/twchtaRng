import { useState, useEffect, useMemo } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell,
  AreaChart, Area, CartesianGrid, Legend
} from 'recharts';
import {
  TrendingUp, TrendingDown, AlertTriangle, Wallet, Calendar, Target,
  Lightbulb, Brain, ArrowUpRight, ArrowDownRight, IndianRupee, Zap
} from 'lucide-react';
import { Expense, Budget, Goal, Alert, CATEGORY_CONFIG, PAYMENT_METHOD_CONFIG } from '../types';
import {
  getMonthlyExpenses, getTodayExpenses, getWeeklyExpenses, getCategoryBreakdown,
  getDailySpendingData, calculateFinancialScore, predictMonthlySpending,
  generateSuggestions, detectPatterns, getPaymentMethodBreakdown, getWeeklyTrendData
} from '../utils/analytics';

interface DashboardProps {
  expenses: Expense[];
  budgets: Budget[];
  goals: Goal[];
  alerts: Alert[];
  monthlyIncome: number;
  onNavigate: (view: string) => void;
}

const CHART_COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4', '#f97316', '#84cc16', '#6366f1', '#14b8a6', '#e11d48'];

export default function Dashboard({ expenses, budgets, goals, alerts, monthlyIncome, onNavigate }: DashboardProps) {
  const [selectedPeriod, setSelectedPeriod] = useState<'week' | 'month'>('month');

  const monthlyExpenses = useMemo(() => getMonthlyExpenses(expenses), [expenses]);
  const todayExpenses = useMemo(() => getTodayExpenses(expenses), [expenses]);
  const weeklyExpenses = useMemo(() => getWeeklyExpenses(expenses), [expenses]);

  const totalMonthly = monthlyExpenses.reduce((a, e) => a + e.amount, 0);
  const totalToday = todayExpenses.reduce((a, e) => a + e.amount, 0);
  const totalWeekly = weeklyExpenses.reduce((a, e) => a + e.amount, 0);
  const totalSavings = monthlyIncome - totalMonthly;

  const categoryBreakdown = useMemo(() => getCategoryBreakdown(monthlyExpenses, budgets), [monthlyExpenses, budgets]);
  const dailyData = useMemo(() => getDailySpendingData(expenses, 14), [expenses]);
  const weeklyTrend = useMemo(() => getWeeklyTrendData(expenses), [expenses]);
  const paymentBreakdown = useMemo(() => getPaymentMethodBreakdown(monthlyExpenses), [monthlyExpenses]);

  const financialScore = useMemo(() =>
    calculateFinancialScore(expenses, budgets, monthlyIncome), [expenses, budgets, monthlyIncome]);

  const prediction = useMemo(() =>
    predictMonthlySpending(expenses, monthlyIncome), [expenses, monthlyIncome]);

  const suggestions = useMemo(() =>
    generateSuggestions(expenses, budgets, goals, monthlyIncome), [expenses, budgets, goals, monthlyIncome]);

  const patterns = useMemo(() => detectPatterns(expenses), [expenses]);

  const pieData = categoryBreakdown.slice(0, 8).map(c => ({
    name: CATEGORY_CONFIG[c.category].label,
    value: c.amount,
    emoji: CATEGORY_CONFIG[c.category].emoji,
    color: CATEGORY_CONFIG[c.category].color,
  }));

  const unreadAlerts = alerts.filter(a => !a.read);

  const scoreColor = financialScore.score >= 80 ? '#10b981' : financialScore.score >= 60 ? '#f59e0b' : '#ef4444';
  const scoreArc = (financialScore.score / 100) * 283;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold gradient-text">Dashboard</h1>
          <p className="text-slate-400 mt-1">Your financial overview at a glance</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setSelectedPeriod('week')}
            className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${selectedPeriod === 'week' ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-slate-800 text-slate-400 border border-slate-700'}`}
          >This Week</button>
          <button
            onClick={() => setSelectedPeriod('month')}
            className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${selectedPeriod === 'month' ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-slate-800 text-slate-400 border border-slate-700'}`}
          >This Month</button>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-card p-5 hover-card cursor-pointer" onClick={() => onNavigate('expenses')}>
          <div className="flex items-center justify-between mb-3">
            <div className="p-2 rounded-xl bg-blue-500/20"><Wallet className="w-5 h-5 text-blue-400" /></div>
            <span className="text-xs text-slate-500 font-medium">{selectedPeriod === 'month' ? 'MONTHLY' : 'WEEKLY'}</span>
          </div>
          <p className="text-2xl font-bold">₹{(selectedPeriod === 'month' ? totalMonthly : totalWeekly).toLocaleString('en-IN')}</p>
          <p className="text-sm text-slate-400 mt-1">Total Spent</p>
          <div className="flex items-center gap-1 mt-2">
            {totalMonthly > monthlyIncome * 0.8
              ? <><ArrowUpRight className="w-3 h-3 text-red-400" /><span className="text-xs text-red-400">High spending</span></>
              : <><ArrowDownRight className="w-3 h-3 text-emerald-400" /><span className="text-xs text-emerald-400">Under control</span></>
            }
          </div>
        </div>

        <div className="glass-card p-5 hover-card">
          <div className="flex items-center justify-between mb-3">
            <div className="p-2 rounded-xl bg-amber-500/20"><Calendar className="w-5 h-5 text-amber-400" /></div>
            <span className="text-xs text-slate-500 font-medium">TODAY</span>
          </div>
          <p className="text-2xl font-bold">₹{totalToday.toLocaleString('en-IN')}</p>
          <p className="text-sm text-slate-400 mt-1">Today's Expenses</p>
          <p className="text-xs text-slate-500 mt-2">{todayExpenses.length} transactions</p>
        </div>

        <div className="glass-card p-5 hover-card">
          <div className="flex items-center justify-between mb-3">
            <div className="p-2 rounded-xl bg-emerald-500/20"><Target className="w-5 h-5 text-emerald-400" /></div>
            <span className="text-xs text-slate-500 font-medium">SAVINGS</span>
          </div>
          <p className="text-2xl font-bold text-emerald-400">₹{totalSavings.toLocaleString('en-IN')}</p>
          <p className="text-sm text-slate-400 mt-1">This Month</p>
          <p className="text-xs text-slate-500 mt-2">{((totalSavings / monthlyIncome) * 100).toFixed(1)}% savings rate</p>
        </div>

        <div className="glass-card p-5 hover-card cursor-pointer" onClick={() => onNavigate('alerts')}>
          <div className="flex items-center justify-between mb-3">
            <div className="p-2 rounded-xl bg-red-500/20"><AlertTriangle className="w-5 h-5 text-red-400" /></div>
            <span className="text-xs text-slate-500 font-medium">ALERTS</span>
          </div>
          <p className="text-2xl font-bold">{unreadAlerts.length}</p>
          <p className="text-sm text-slate-400 mt-1">Unread Alerts</p>
          <p className="text-xs text-red-400 mt-2">{alerts.filter(a => a.severity === 'critical').length} critical</p>
        </div>
      </div>

      {/* Main Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Financial Score */}
        <div className="glass-card p-6">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <Zap className="w-5 h-5 text-emerald-400" />
            Financial Health Score
          </h3>
          <div className="flex flex-col items-center">
            <div className="score-circle mb-4">
              <svg width="160" height="160" viewBox="0 0 160 160">
                <circle cx="80" cy="80" r="70" fill="none" stroke="#1e293b" strokeWidth="12" />
                <circle cx="80" cy="80" r="70" fill="none" stroke={scoreColor}
                  strokeWidth="12" strokeLinecap="round"
                  strokeDasharray={`${scoreArc} 283`}
                  className="transition-all duration-1000" />
              </svg>
              <div className="score-value">
                <span className="text-4xl font-bold" style={{ color: scoreColor }}>{financialScore.score}</span>
                <span className="text-xs text-slate-400">out of 100</span>
              </div>
            </div>
            <div className="w-full space-y-3 mt-2">
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-slate-400">💰 Savings Rate</span>
                  <span className="text-emerald-400">{financialScore.savingsRate}%</span>
                </div>
                <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
                  <div className="h-full bg-emerald-500 rounded-full transition-all duration-700" style={{ width: `${Math.min(100, financialScore.savingsRate)}%` }} />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-slate-400">📊 Stability</span>
                  <span className="text-blue-400">{financialScore.spendingStability}%</span>
                </div>
                <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
                  <div className="h-full bg-blue-500 rounded-full transition-all duration-700" style={{ width: `${financialScore.spendingStability}%` }} />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-slate-400">📋 Discipline</span>
                  <span className="text-purple-400">{financialScore.budgetDiscipline}%</span>
                </div>
                <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
                  <div className="h-full bg-purple-500 rounded-full transition-all duration-700" style={{ width: `${financialScore.budgetDiscipline}%` }} />
                </div>
              </div>
            </div>
            <div className={`mt-4 px-3 py-1.5 rounded-full text-xs font-medium ${
              financialScore.trend === 'improving' ? 'bg-emerald-500/20 text-emerald-400' :
              financialScore.trend === 'stable' ? 'bg-amber-500/20 text-amber-400' :
              'bg-red-500/20 text-red-400'
            }`}>
              {financialScore.trend === 'improving' ? '📈 Improving' :
               financialScore.trend === 'stable' ? '➡️ Stable' : '📉 Declining'}
            </div>
          </div>
        </div>

        {/* Category Breakdown Pie Chart */}
        <div className="glass-card p-6">
          <h3 className="text-lg font-semibold mb-4">📊 Spending by Category</h3>
          {pieData.length > 0 ? (
            <div>
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie data={pieData} cx="50%" cy="50%" innerRadius={50} outerRadius={80}
                    paddingAngle={3} dataKey="value" stroke="none">
                    {pieData.map((entry, index) => (
                      <Cell key={index} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value: number) => [`₹${value.toLocaleString('en-IN')}`, '']}
                    contentStyle={{ background: 'rgba(15,23,42,0.95)', border: '1px solid rgba(71,85,105,0.5)', borderRadius: '12px' }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-2 mt-2 max-h-[140px] overflow-y-auto">
                {categoryBreakdown.slice(0, 6).map((cat, i) => (
                  <div key={cat.category} className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full" style={{ background: CATEGORY_CONFIG[cat.category].color }} />
                      <span className="text-slate-300">{CATEGORY_CONFIG[cat.category].emoji} {CATEGORY_CONFIG[cat.category].label}</span>
                    </div>
                    <span className="text-slate-400 font-medium">₹{cat.amount.toLocaleString('en-IN')}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="h-64 flex items-center justify-center text-slate-500">
              No expenses this month
            </div>
          )}
        </div>

        {/* Spending Prediction */}
        <div className="glass-card p-6">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            🔮 Spending Prediction
          </h3>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-slate-800/50 rounded-xl p-3 text-center">
                <p className="text-xs text-slate-400 mb-1">Current Pace</p>
                <p className="text-lg font-bold text-amber-400">₹{prediction.currentPace.toLocaleString('en-IN')}</p>
                <p className="text-xs text-slate-500">/month</p>
              </div>
              <div className="bg-slate-800/50 rounded-xl p-3 text-center">
                <p className="text-xs text-slate-400 mb-1">Predicted Total</p>
                <p className={`text-lg font-bold ${prediction.willExceed ? 'text-red-400' : 'text-emerald-400'}`}>
                  ₹{prediction.predictedTotal.toLocaleString('en-IN')}
                </p>
                <p className="text-xs text-slate-500">this month</p>
              </div>
            </div>
            <div className="bg-slate-800/50 rounded-xl p-4">
              <div className="flex justify-between mb-2">
                <span className="text-sm text-slate-400">Income: ₹{monthlyIncome.toLocaleString('en-IN')}</span>
                <span className="text-sm text-slate-400">{prediction.daysRemaining} days left</span>
              </div>
              <div className="h-4 bg-slate-700 rounded-full overflow-hidden relative">
                <div className="h-full bg-emerald-500/40 rounded-full" style={{ width: '100%' }} />
                <div className={`h-full rounded-full transition-all duration-700 absolute top-0 left-0 ${
                  prediction.willExceed ? 'bg-red-500' : 'bg-emerald-500'
                }`} style={{ width: `${Math.min(100, (prediction.predictedTotal / monthlyIncome) * 100)}%` }} />
              </div>
              <div className="flex justify-between mt-1">
                <span className="text-xs text-slate-500">₹0</span>
                <span className="text-xs text-slate-500">₹{monthlyIncome.toLocaleString('en-IN')}</span>
              </div>
            </div>
            {prediction.willExceed ? (
              <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-3 animate-shake">
                <p className="text-red-400 text-sm font-medium">🚨 Budget Overshoot Warning!</p>
                <p className="text-slate-400 text-xs mt-1">
                  You'll exceed by ₹{prediction.exceedAmount.toLocaleString('en-IN')}. Reduce ₹{Math.round(prediction.exceedAmount / prediction.daysRemaining).toLocaleString('en-IN')}/day.
                </p>
              </div>
            ) : (
              <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-3">
                <p className="text-emerald-400 text-sm font-medium">✅ On Track!</p>
                <p className="text-slate-400 text-xs mt-1">
                  Expected savings: ₹{(monthlyIncome - prediction.predictedTotal).toLocaleString('en-IN')}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Daily Spending Chart */}
      <div className="glass-card p-6">
        <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
          📈 Daily Spending (Last 14 Days)
        </h3>
        <ResponsiveContainer width="100%" height={280}>
          <BarChart data={dailyData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
            <XAxis dataKey="date" stroke="#64748b" fontSize={11} tickLine={false} />
            <YAxis stroke="#64748b" fontSize={11} tickLine={false} tickFormatter={(v) => `₹${v}`} />
            <Tooltip
              formatter={(value: number) => [`₹${value.toLocaleString('en-IN')}`, 'Spent']}
              labelFormatter={(label) => `📅 ${label}`}
              contentStyle={{ background: 'rgba(15,23,42,0.95)', border: '1px solid rgba(71,85,105,0.5)', borderRadius: '12px', color: '#f1f5f9' }}
            />
            <Bar dataKey="amount" radius={[6, 6, 0, 0]} maxBarSize={40}>
              {dailyData.map((entry, index) => (
                <Cell key={index} fill={entry.isWeekend ? '#f59e0b' : entry.amount > 3000 ? '#ef4444' : '#10b981'} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
        <div className="flex gap-4 mt-3 text-xs text-slate-500">
          <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-emerald-500 inline-block" /> Weekday</span>
          <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-amber-500 inline-block" /> Weekend</span>
          <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-red-500 inline-block" /> High Spend (₹3,000+)</span>
        </div>
      </div>

      {/* Bottom Row: Suggestions + Patterns + Payment Methods */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Smart Suggestions */}
        <div className="glass-card p-6">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <Lightbulb className="w-5 h-5 text-amber-400" />
            Smart Suggestions
          </h3>
          <div className="space-y-3">
            {suggestions.slice(0, 4).map((s, i) => (
              <div key={i} className="bg-slate-800/50 rounded-xl p-3 hover-card">
                <p className="text-sm text-slate-300 leading-relaxed">{s}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Behavior Patterns */}
        <div className="glass-card p-6">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <Brain className="w-5 h-5 text-purple-400" />
            Detected Patterns
          </h3>
          <div className="space-y-3">
            {patterns.map((p, i) => (
              <div key={i} className="bg-slate-800/50 rounded-xl p-3 border-l-3 border-purple-500">
                <p className="text-sm text-slate-300">{p}</p>
              </div>
            ))}
          </div>
          <div className="mt-4 bg-slate-800/50 rounded-xl p-3">
            <h4 className="text-sm font-medium text-slate-300 mb-2">UPI vs Cash vs Card</h4>
            <div className="space-y-2">
              {paymentBreakdown.map(pm => (
                <div key={pm.method} className="flex items-center justify-between text-xs">
                  <span className="text-slate-400">
                    {PAYMENT_METHOD_CONFIG[pm.method as keyof typeof PAYMENT_METHOD_CONFIG]?.emoji}{' '}
                    {PAYMENT_METHOD_CONFIG[pm.method as keyof typeof PAYMENT_METHOD_CONFIG]?.label || pm.method}
                  </span>
                  <span className="text-slate-300 font-medium">₹{pm.amount.toLocaleString('en-IN')}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Recent Alerts */}
        <div className="glass-card p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold flex items-center gap-2">
              🔔 Recent Alerts
            </h3>
            <button onClick={() => onNavigate('alerts')} className="text-xs text-emerald-400 hover:text-emerald-300">
              View All →
            </button>
          </div>
          <div className="space-y-3">
            {alerts.slice(0, 4).map(alert => (
              <div key={alert.id} className={`rounded-xl p-3 border-l-3 ${
                alert.severity === 'critical' ? 'bg-red-500/10 border-red-500' :
                alert.severity === 'high' ? 'bg-orange-500/10 border-orange-500' :
                alert.severity === 'medium' ? 'bg-amber-500/10 border-amber-500' :
                'bg-blue-500/10 border-blue-500'
              }`}>
                <p className="text-sm font-medium text-slate-200">{alert.title}</p>
                <p className="text-xs text-slate-400 mt-1 line-clamp-2">{alert.message}</p>
              </div>
            ))}
          </div>

          {/* Goals Quick View */}
          <div className="mt-4 pt-4 border-t border-slate-700">
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-sm font-semibold text-slate-300">🎯 Goals Progress</h4>
              <button onClick={() => onNavigate('goals')} className="text-xs text-emerald-400 hover:text-emerald-300">
                View All →
              </button>
            </div>
            {goals.slice(0, 2).map(goal => (
              <div key={goal.id} className="mb-3">
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-slate-300">{goal.emoji} {goal.name}</span>
                  <span className="text-slate-400">{Math.round(goal.savedAmount / goal.targetAmount * 100)}%</span>
                </div>
                <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
                  <div className="progress-bar h-full" style={{ width: `${(goal.savedAmount / goal.targetAmount) * 100}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Weekly Trend */}
      <div className="glass-card p-6">
        <h3 className="text-lg font-semibold mb-4">📉 Weekly Spending Trend</h3>
        <ResponsiveContainer width="100%" height={200}>
          <AreaChart data={weeklyTrend}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
            <XAxis dataKey="label" stroke="#64748b" fontSize={12} />
            <YAxis stroke="#64748b" fontSize={11} tickFormatter={(v) => `₹${v}`} />
            <Tooltip
              formatter={(value: number) => [`₹${value.toLocaleString('en-IN')}`, 'Weekly Spend']}
              contentStyle={{ background: 'rgba(15,23,42,0.95)', border: '1px solid rgba(71,85,105,0.5)', borderRadius: '12px', color: '#f1f5f9' }}
            />
            <defs>
              <linearGradient id="colorAmount" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
              </linearGradient>
            </defs>
            <Area type="monotone" dataKey="amount" stroke="#10b981" strokeWidth={2}
              fill="url(#colorAmount)" />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
