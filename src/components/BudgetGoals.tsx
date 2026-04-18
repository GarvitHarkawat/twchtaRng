import { useState, useMemo } from 'react';
import { Target, Plus, Trash2, Pencil, CheckCircle, AlertTriangle, TrendingUp } from 'lucide-react';
import { Budget, Goal, Expense, CATEGORY_CONFIG, ExpenseCategory } from '../types';
import { store } from '../store';
import { getCategoryBreakdown, getMonthlyExpenses, generateSuggestions } from '../utils/analytics';
import { differenceInDays } from 'date-fns';

interface BudgetGoalsProps {
  expenses: Expense[];
  budgets: Budget[];
  goals: Goal[];
  monthlyIncome: number;
  onRefresh: () => void;
}

const GOAL_EMOJIS = ['💻', '✈️', '🏦', '🏠', '🚗', '📱', '🎓', '💍', '🎮', '🏋️', '🎵', '📸'];

export default function BudgetGoals({ expenses, budgets, goals, monthlyIncome, onRefresh }: BudgetGoalsProps) {
  const [activeTab, setActiveTab] = useState<'budgets' | 'goals'>('budgets');
  const [showAddBudget, setShowAddBudget] = useState(false);
  const [showAddGoal, setShowAddGoal] = useState(false);
  const [editingBudget, setEditingBudget] = useState<string | null>(null);
  const [editLimit, setEditLimit] = useState('');

  // Budget form
  const [newBudgetCat, setNewBudgetCat] = useState<ExpenseCategory>('food_dining');
  const [newBudgetLimit, setNewBudgetLimit] = useState('');

  // Goal form
  const [goalName, setGoalName] = useState('');
  const [goalAmount, setGoalAmount] = useState('');
  const [goalDeadline, setGoalDeadline] = useState('');
  const [goalEmoji, setGoalEmoji] = useState('🎯');
  const [goalAddAmount, setGoalAddAmount] = useState('');

  const monthlyExpenses = useMemo(() => getMonthlyExpenses(expenses), [expenses]);
  const breakdown = useMemo(() => getCategoryBreakdown(monthlyExpenses, budgets), [monthlyExpenses, budgets]);
  const suggestions = useMemo(() => generateSuggestions(expenses, budgets, goals, monthlyIncome), [expenses, budgets, goals, monthlyIncome]);

  const totalBudget = budgets.reduce((a, b) => a + b.limit, 0);
  const totalSpent = breakdown.reduce((a, b) => a + b.amount, 0);

  const handleAddBudget = () => {
    if (!newBudgetLimit || parseFloat(newBudgetLimit) <= 0) return;
    const existing = budgets.find(b => b.category === newBudgetCat);
    let updated: Budget[];
    if (existing) {
      updated = budgets.map(b => b.category === newBudgetCat ? { ...b, limit: parseFloat(newBudgetLimit) } : b);
    } else {
      updated = [...budgets, { category: newBudgetCat, limit: parseFloat(newBudgetLimit), period: 'monthly' as const }];
    }
    store.setBudgets(updated);
    setShowAddBudget(false);
    setNewBudgetLimit('');
    onRefresh();
  };

  const handleDeleteBudget = (cat: ExpenseCategory) => {
    store.setBudgets(budgets.filter(b => b.category !== cat));
    onRefresh();
  };

  const handleUpdateBudget = (cat: ExpenseCategory) => {
    if (!editLimit) return;
    const updated = budgets.map(b => b.category === cat ? { ...b, limit: parseFloat(editLimit) } : b);
    store.setBudgets(updated);
    setEditingBudget(null);
    onRefresh();
  };

  const handleAddGoal = () => {
    if (!goalName || !goalAmount || !goalDeadline) return;
    store.addGoal({
      name: goalName,
      targetAmount: parseFloat(goalAmount),
      savedAmount: 0,
      deadline: goalDeadline,
      emoji: goalEmoji,
    });
    setShowAddGoal(false);
    setGoalName('');
    setGoalAmount('');
    setGoalDeadline('');
    onRefresh();
  };

  const handleAddToGoal = (id: string) => {
    if (!goalAddAmount || parseFloat(goalAddAmount) <= 0) return;
    const goal = goals.find(g => g.id === id);
    if (goal) {
      store.updateGoal(id, { savedAmount: Math.min(goal.targetAmount, goal.savedAmount + parseFloat(goalAddAmount)) });
    }
    setGoalAddAmount('');
    onRefresh();
  };

  const handleDeleteGoal = (id: string) => {
    store.deleteGoal(id);
    onRefresh();
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-3xl font-bold gradient-text">Budget & Goals</h1>
        <p className="text-slate-400 mt-1">Manage your budgets and savings goals</p>
      </div>

      {/* Tab Switcher */}
      <div className="flex gap-2">
        <button
          onClick={() => setActiveTab('budgets')}
          className={`px-6 py-3 rounded-xl text-sm font-medium transition-all ${
            activeTab === 'budgets' ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-slate-800 text-slate-400 border border-slate-700'
          }`}
        >📋 Budgets</button>
        <button
          onClick={() => setActiveTab('goals')}
          className={`px-6 py-3 rounded-xl text-sm font-medium transition-all ${
            activeTab === 'goals' ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-slate-800 text-slate-400 border border-slate-700'
          }`}
        >🎯 Savings Goals</button>
      </div>

      {activeTab === 'budgets' && (
        <>
          {/* Overview */}
          <div className="grid grid-cols-3 gap-4">
            <div className="glass-card p-4 text-center">
              <p className="text-2xl font-bold">₹{totalBudget.toLocaleString('en-IN')}</p>
              <p className="text-xs text-slate-400 mt-1">Total Budget</p>
            </div>
            <div className="glass-card p-4 text-center">
              <p className="text-2xl font-bold text-amber-400">₹{totalSpent.toLocaleString('en-IN')}</p>
              <p className="text-xs text-slate-400 mt-1">Total Spent</p>
            </div>
            <div className="glass-card p-4 text-center">
              <p className={`text-2xl font-bold ${totalBudget - totalSpent >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                ₹{Math.abs(totalBudget - totalSpent).toLocaleString('en-IN')}
              </p>
              <p className="text-xs text-slate-400 mt-1">{totalBudget - totalSpent >= 0 ? 'Remaining' : 'Over Budget'}</p>
            </div>
          </div>

          {/* Auto Budget Suggestions */}
          {suggestions.length > 0 && (
            <div className="glass-card p-4">
              <h3 className="text-sm font-semibold text-amber-400 mb-2 flex items-center gap-1">
                <TrendingUp className="w-4 h-4" /> AI Budget Suggestions
              </h3>
              <div className="space-y-2">
                {suggestions.slice(0, 3).map((s, i) => (
                  <p key={i} className="text-xs text-slate-400">• {s}</p>
                ))}
              </div>
            </div>
          )}

          {/* Budget Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {budgets.map(budget => {
              const catData = breakdown.find(c => c.category === budget.category);
              const spent = catData?.amount || 0;
              const pct = Math.min(100, (spent / budget.limit) * 100);
              const isOver = spent > budget.limit;
              const remaining = budget.limit - spent;

              return (
                <div key={budget.category} className={`glass-card p-5 hover-card ${isOver ? 'border-l-4 border-l-red-500' : ''}`}>
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <span className="text-xl">{CATEGORY_CONFIG[budget.category].emoji}</span>
                      <div>
                        <h4 className="font-medium text-white">{CATEGORY_CONFIG[budget.category].label}</h4>
                        <p className="text-xs text-slate-500">{budget.period}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      {editingBudget === budget.category ? (
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            value={editLimit}
                            onChange={e => setEditLimit(e.target.value)}
                            className="w-20 bg-slate-800 border border-slate-600 rounded-lg px-2 py-1 text-sm text-white"
                          />
                          <button onClick={() => handleUpdateBudget(budget.category)} className="p-1 rounded-lg bg-emerald-500/20 text-emerald-400">
                            <CheckCircle className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <>
                          <button
                            onClick={() => { setEditingBudget(budget.category); setEditLimit(budget.limit.toString()); }}
                            className="p-1.5 rounded-lg hover:bg-slate-700 text-slate-400"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDeleteBudget(budget.category)}
                            className="p-1.5 rounded-lg hover:bg-red-500/20 text-slate-400 hover:text-red-400"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="flex justify-between text-sm mb-2">
                    <span className="text-slate-400">₹{spent.toLocaleString('en-IN')} spent</span>
                    <span className="text-slate-400">₹{budget.limit.toLocaleString('en-IN')} limit</span>
                  </div>

                  <div className="h-3 bg-slate-700 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-700 ${
                        isOver ? 'bg-red-500' : pct > 80 ? 'bg-amber-500' : 'bg-emerald-500'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>

                  <div className="flex justify-between mt-2">
                    <span className={`text-xs font-medium ${isOver ? 'text-red-400' : 'text-emerald-400'}`}>
                      {isOver ? `Over by ₹${Math.abs(remaining).toLocaleString('en-IN')}` : `₹${remaining.toLocaleString('en-IN')} remaining`}
                    </span>
                    <span className={`text-xs ${isOver ? 'text-red-400' : 'text-slate-500'}`}>
                      {pct.toFixed(0)}%
                    </span>
                  </div>

                  {isOver && (
                    <div className="mt-2 bg-red-500/10 border border-red-500/20 rounded-lg p-2">
                      <p className="text-xs text-red-400 flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3" /> Budget exceeded! Consider reducing {CATEGORY_CONFIG[budget.category].label.toLowerCase()} expenses.
                      </p>
                    </div>
                  )}
                </div>
              );
            })}

            {/* Add Budget */}
            <button
              onClick={() => setShowAddBudget(true)}
              className="glass-card p-5 hover-card flex items-center justify-center gap-2 text-slate-400 hover:text-emerald-400 border-dashed border-2 border-slate-700 hover:border-emerald-500/30"
            >
              <Plus className="w-5 h-5" /> Add Budget
            </button>
          </div>

          {/* Add Budget Modal */}
          {showAddBudget && (
            <div className="fixed inset-0 flex items-center justify-center z-50 bg-black/50 animate-fade-in">
              <div className="glass-card p-6 w-full max-w-md animate-slide-in-up">
                <h3 className="text-lg font-bold mb-4">Add New Budget</h3>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm text-slate-400 mb-1">Category</label>
                    <select
                      value={newBudgetCat}
                      onChange={e => setNewBudgetCat(e.target.value as ExpenseCategory)}
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-white"
                    >
                      {Object.entries(CATEGORY_CONFIG).map(([k, v]) => (
                        <option key={k} value={k}>{v.emoji} {v.label}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm text-slate-400 mb-1">Monthly Limit (₹)</label>
                    <input
                      type="number"
                      value={newBudgetLimit}
                      onChange={e => setNewBudgetLimit(e.target.value)}
                      placeholder="5000"
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-white"
                    />
                  </div>
                  <div className="flex gap-3">
                    <button onClick={handleAddBudget} className="flex-1 bg-emerald-500 hover:bg-emerald-400 text-white font-medium py-3 rounded-xl">
                      Add Budget
                    </button>
                    <button onClick={() => setShowAddBudget(false)} className="flex-1 bg-slate-700 hover:bg-slate-600 text-white py-3 rounded-xl">
                      Cancel
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {activeTab === 'goals' && (
        <>
          {/* Goals List */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {goals.map(goal => {
              const progress = Math.min(100, (goal.savedAmount / goal.targetAmount) * 100);
              const remaining = goal.targetAmount - goal.savedAmount;
              const daysLeft = differenceInDays(new Date(goal.deadline), new Date());
              const dailyNeeded = daysLeft > 0 ? remaining / daysLeft : 0;
              const isCompleted = goal.savedAmount >= goal.targetAmount;

              return (
                <div key={goal.id} className={`glass-card p-5 hover-card ${isCompleted ? 'border-emerald-500/30' : ''}`}>
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <span className="text-3xl animate-float">{goal.emoji}</span>
                      <div>
                        <h4 className="font-bold text-white text-lg">{goal.name}</h4>
                        <p className="text-xs text-slate-500">
                          {isCompleted ? '🎉 Completed!' : `${daysLeft} days remaining`}
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => handleDeleteGoal(goal.id)}
                      className="p-1.5 rounded-lg hover:bg-red-500/20 text-slate-500 hover:text-red-400"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="mb-3">
                    <div className="flex justify-between text-sm mb-2">
                      <span className="text-emerald-400 font-bold">₹{goal.savedAmount.toLocaleString('en-IN')}</span>
                      <span className="text-slate-400">₹{goal.targetAmount.toLocaleString('en-IN')}</span>
                    </div>
                    <div className="h-4 bg-slate-700 rounded-full overflow-hidden">
                      <div className="progress-bar h-full" style={{ width: `${progress}%` }} />
                    </div>
                    <div className="flex justify-between mt-1">
                      <span className="text-xs text-slate-500">{progress.toFixed(0)}% complete</span>
                      <span className="text-xs text-slate-500">₹{remaining.toLocaleString('en-IN')} to go</span>
                    </div>
                  </div>

                  {!isCompleted && (
                    <div className="bg-slate-800/50 rounded-xl p-3 space-y-2">
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-400">Daily savings needed</span>
                        <span className="text-amber-400 font-medium">₹{Math.round(dailyNeeded).toLocaleString('en-IN')}/day</span>
                      </div>
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-400">Deadline</span>
                        <span className="text-slate-300">{new Date(goal.deadline).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</span>
                      </div>
                      <div className="flex gap-2 mt-2">
                        <input
                          type="number"
                          placeholder="Add amount"
                          value={goalAddAmount}
                          onChange={e => setGoalAddAmount(e.target.value)}
                          className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
                        />
                        <button
                          onClick={() => handleAddToGoal(goal.id)}
                          className="bg-emerald-500 hover:bg-emerald-400 text-white px-4 py-2 rounded-lg text-sm font-medium"
                        >
                          Add ₹
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}

            {/* Add Goal */}
            <button
              onClick={() => setShowAddGoal(true)}
              className="glass-card p-5 hover-card flex items-center justify-center gap-2 text-slate-400 hover:text-emerald-400 border-dashed border-2 border-slate-700 hover:border-emerald-500/30 min-h-[200px]"
            >
              <Plus className="w-5 h-5" /> Add New Goal
            </button>
          </div>

          {/* Add Goal Modal */}
          {showAddGoal && (
            <div className="fixed inset-0 flex items-center justify-center z-50 bg-black/50 animate-fade-in">
              <div className="glass-card p-6 w-full max-w-md animate-slide-in-up">
                <h3 className="text-lg font-bold mb-4">🎯 Create Savings Goal</h3>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm text-slate-400 mb-1">Emoji</label>
                    <div className="flex gap-2 flex-wrap">
                      {GOAL_EMOJIS.map(emoji => (
                        <button
                          key={emoji}
                          onClick={() => setGoalEmoji(emoji)}
                          className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg transition-all ${
                            goalEmoji === emoji ? 'bg-emerald-500/20 border border-emerald-500/50 scale-110' : 'bg-slate-800 border border-slate-700'
                          }`}
                        >{emoji}</button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm text-slate-400 mb-1">Goal Name</label>
                    <input
                      type="text"
                      value={goalName}
                      onChange={e => setGoalName(e.target.value)}
                      placeholder="e.g., Buy Laptop, Travel Fund"
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-sm text-slate-400 mb-1">Target Amount (₹)</label>
                    <input
                      type="number"
                      value={goalAmount}
                      onChange={e => setGoalAmount(e.target.value)}
                      placeholder="50000"
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-sm text-slate-400 mb-1">Target Date</label>
                    <input
                      type="date"
                      value={goalDeadline}
                      onChange={e => setGoalDeadline(e.target.value)}
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-white"
                    />
                  </div>
                  <div className="flex gap-3">
                    <button onClick={handleAddGoal} className="flex-1 bg-emerald-500 hover:bg-emerald-400 text-white font-medium py-3 rounded-xl">
                      Create Goal
                    </button>
                    <button onClick={() => setShowAddGoal(false)} className="flex-1 bg-slate-700 hover:bg-slate-600 text-white py-3 rounded-xl">
                      Cancel
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
