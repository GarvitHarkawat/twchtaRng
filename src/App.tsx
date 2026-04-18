import { useState, useEffect, useCallback } from 'react';
import {
  LayoutDashboard, PlusCircle, Receipt, Target, Bell, Settings,
  Menu, X, CheckCheck, AlertTriangle, TrendingUp, Shield,
  ChevronRight, Sparkles, LogOut, IndianRupee
} from 'lucide-react';
import { store } from './store';
import { Expense, Budget, Goal, Alert, CATEGORY_CONFIG, ExpenseCategory } from './types';
import Dashboard from './components/Dashboard';
import AddExpense from './components/AddExpense';
import ExpenseList from './components/ExpenseList';
import BudgetGoals from './components/BudgetGoals';
import Chatbot from './components/Chatbot';

type View = 'dashboard' | 'add_expense' | 'expenses' | 'budget_goals' | 'alerts' | 'settings';

export default function App() {
  const [activeView, setActiveView] = useState<View>('dashboard');
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [monthlyIncome, setMonthlyIncome] = useState(45000);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [editIncome, setEditIncome] = useState(false);
  const [incomeValue, setIncomeValue] = useState('');
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'warning' } | null>(null);
  const [paymentPopup, setPaymentPopup] = useState<{ amount: number; message: string } | null>(null);

  const loadData = useCallback(() => {
    setExpenses(store.getExpenses());
    setBudgets(store.getBudgets());
    setGoals(store.getGoals());
    setAlerts(store.getAlerts());
    setMonthlyIncome(store.getMonthlyIncome());
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    const interval = setInterval(() => {
      const amount = Math.floor(Math.random() * 500) + 50;
      const categories: ExpenseCategory[] = ['food_dining', 'shopping', 'transport', 'groceries'];
      const category = categories[Math.floor(Math.random() * categories.length)];

      store.addExpense({
        amount,
        category,
        description: 'Auto Mock Payment',
        date: new Date().toISOString().split('T')[0],
        paymentMethod: 'upi_gpay'
      });

      loadData();

      setPaymentPopup({ amount, message: `New Payment of ₹${amount} made!` });
      setTimeout(() => setPaymentPopup(null), 5000);

    }, 10000); // 30 seconds

    return () => clearInterval(interval);
  }, [loadData]);

  const unreadAlerts = alerts.filter(a => !a.read);

  const showToast = (message: string, type: 'success' | 'error' | 'warning' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleNavigate = (view: string) => {
    setActiveView(view as View);
    setSidebarOpen(false);
  };

  const handleMarkAllRead = () => {
    store.markAllAlertsRead();
    loadData();
    showToast('All alerts marked as read');
  };

  const handleUpdateIncome = () => {
    const val = parseInt(incomeValue);
    if (val > 0) {
      store.setMonthlyIncome(val);
      setMonthlyIncome(val);
      setEditIncome(false);
      showToast(`Monthly income updated to ₹${val.toLocaleString('en-IN')}`);
    }
  };

  const handleResetData = () => {
    if (confirm('This will reset all data and load fresh sample data. Continue?')) {
      localStorage.clear();
      loadData();
      showToast('Data reset successfully!', 'warning');
    }
  };

  const navItems = [
    { id: 'dashboard' as View, label: 'Dashboard', icon: LayoutDashboard, color: 'text-emerald-400' },
    { id: 'add_expense' as View, label: 'Add Expense', icon: PlusCircle, color: 'text-blue-400' },
    { id: 'expenses' as View, label: 'Expense History', icon: Receipt, color: 'text-purple-400' },
    { id: 'budget_goals' as View, label: 'Budget & Goals', icon: Target, color: 'text-amber-400' },
    { id: 'alerts' as View, label: 'Alerts & Insights', icon: Bell, color: 'text-red-400' },
    { id: 'settings' as View, label: 'Settings', icon: Settings, color: 'text-slate-400' },
  ];

  const totalMonthlySpend = expenses.filter(e => {
    const d = new Date(e.date);
    const now = new Date();
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  }).reduce((a, e) => a + e.amount, 0);

  const renderContent = () => {
    switch (activeView) {
      case 'dashboard':
        return <Dashboard expenses={expenses} budgets={budgets} goals={goals} alerts={alerts} monthlyIncome={monthlyIncome} onNavigate={handleNavigate} />;
      case 'add_expense':
        return <AddExpense onAdd={() => { loadData(); showToast('Expense added successfully!'); }} />;
      case 'expenses':
        return <ExpenseList expenses={expenses} onRefresh={loadData} />;
      case 'budget_goals':
        return <BudgetGoals expenses={expenses} budgets={budgets} goals={goals} monthlyIncome={monthlyIncome} onRefresh={loadData} />;
      case 'alerts':
        return (
          <div className="space-y-6 animate-fade-in">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold gradient-text">Alerts & Insights</h1>
                <p className="text-slate-400 mt-1">{unreadAlerts.length} unread alerts</p>
              </div>
              <button onClick={handleMarkAllRead} className="px-4 py-2 rounded-xl bg-slate-800 border border-slate-700 text-slate-300 text-sm hover:border-emerald-500/30 flex items-center gap-2">
                <CheckCheck className="w-4 h-4" /> Mark All Read
              </button>
            </div>

            {/* Anomaly Alerts */}
            <div className="glass-card p-6">
              <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-red-400" />
                Anomaly Alerts ({alerts.filter(a => a.type === 'anomaly').length})
              </h3>
              <div className="space-y-3">
                {alerts.filter(a => a.type === 'anomaly').map(alert => (
                  <AlertCard key={alert.id} alert={alert} onRead={() => { store.markAlertRead(alert.id); loadData(); }} />
                ))}
                {alerts.filter(a => a.type === 'anomaly').length === 0 && (
                  <p className="text-slate-500 text-sm text-center py-4">No anomaly alerts 🎉</p>
                )}
              </div>
            </div>

            {/* Budget Alerts */}
            <div className="glass-card p-6">
              <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-amber-400" />
                Budget Alerts ({alerts.filter(a => a.type === 'budget_exceeded').length})
              </h3>
              <div className="space-y-3">
                {alerts.filter(a => a.type === 'budget_exceeded').map(alert => (
                  <AlertCard key={alert.id} alert={alert} onRead={() => { store.markAlertRead(alert.id); loadData(); }} />
                ))}
                {alerts.filter(a => a.type === 'budget_exceeded').length === 0 && (
                  <p className="text-slate-500 text-sm text-center py-4">No budget alerts</p>
                )}
              </div>
            </div>

            {/* Predictions */}
            <div className="glass-card p-6">
              <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-purple-400" />
                AI Predictions & Suggestions ({alerts.filter(a => a.type === 'prediction' || a.type === 'suggestion').length})
              </h3>
              <div className="space-y-3">
                {alerts.filter(a => a.type === 'prediction' || a.type === 'suggestion').map(alert => (
                  <AlertCard key={alert.id} alert={alert} onRead={() => { store.markAlertRead(alert.id); loadData(); }} />
                ))}
              </div>
            </div>

            {/* Achievements */}
            <div className="glass-card p-6">
              <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                🏆 Achievements ({alerts.filter(a => a.type === 'achievement').length})
              </h3>
              <div className="space-y-3">
                {alerts.filter(a => a.type === 'achievement').map(alert => (
                  <AlertCard key={alert.id} alert={alert} onRead={() => { store.markAlertRead(alert.id); loadData(); }} />
                ))}
              </div>
            </div>
          </div>
        );
      case 'settings':
        return (
          <div className="space-y-6 animate-fade-in max-w-2xl">
            <div>
              <h1 className="text-3xl font-bold gradient-text">Settings</h1>
              <p className="text-slate-400 mt-1">Manage your preferences</p>
            </div>

            {/* Monthly Income */}
            <div className="glass-card p-6">
              <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <IndianRupee className="w-5 h-5 text-emerald-400" />
                Monthly Income
              </h3>
              {editIncome ? (
                <div className="flex gap-3">
                  <input
                    type="number"
                    value={incomeValue}
                    onChange={e => setIncomeValue(e.target.value)}
                    placeholder={monthlyIncome.toString()}
                    className="flex-1 bg-slate-800/50 border border-slate-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-emerald-500"
                  />
                  <button onClick={handleUpdateIncome} className="bg-emerald-500 hover:bg-emerald-400 text-white px-6 py-3 rounded-xl font-medium">Save</button>
                  <button onClick={() => setEditIncome(false)} className="bg-slate-700 hover:bg-slate-600 text-white px-4 py-3 rounded-xl">Cancel</button>
                </div>
              ) : (
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-3xl font-bold text-emerald-400">₹{monthlyIncome.toLocaleString('en-IN')}</p>
                    <p className="text-sm text-slate-500 mt-1">Per month</p>
                  </div>
                  <button onClick={() => { setEditIncome(true); setIncomeValue(monthlyIncome.toString()); }} className="px-4 py-2 rounded-xl bg-slate-800 border border-slate-700 text-slate-300 text-sm hover:border-emerald-500/30">
                    Edit
                  </button>
                </div>
              )}
            </div>

            {/* Data Management */}
            <div className="glass-card p-6">
              <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <Shield className="w-5 h-5 text-blue-400" />
                Data Management
              </h3>
              <div className="space-y-3">
                <div className="flex items-center justify-between p-3 bg-slate-800/50 rounded-xl">
                  <div>
                    <p className="text-sm font-medium text-slate-300">Total Expenses</p>
                    <p className="text-xs text-slate-500">{expenses.length} records</p>
                  </div>
                  <span className="text-emerald-400 font-bold">₹{expenses.reduce((a, e) => a + e.amount, 0).toLocaleString('en-IN')}</span>
                </div>
                <div className="flex items-center justify-between p-3 bg-slate-800/50 rounded-xl">
                  <div>
                    <p className="text-sm font-medium text-slate-300">Active Budgets</p>
                    <p className="text-xs text-slate-500">{budgets.length} categories</p>
                  </div>
                  <span className="text-blue-400 font-bold">₹{budgets.reduce((a, b) => a + b.limit, 0).toLocaleString('en-IN')}</span>
                </div>
                <div className="flex items-center justify-between p-3 bg-slate-800/50 rounded-xl">
                  <div>
                    <p className="text-sm font-medium text-slate-300">Savings Goals</p>
                    <p className="text-xs text-slate-500">{goals.length} active goals</p>
                  </div>
                  <span className="text-amber-400 font-bold">₹{goals.reduce((a, g) => a + g.targetAmount, 0).toLocaleString('en-IN')}</span>
                </div>
              </div>
              <button onClick={handleResetData} className="w-full mt-4 py-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm font-medium hover:bg-red-500/20 transition-all">
                Reset All Data (Load Sample Data)
              </button>
            </div>

            {/* About */}
            <div className="glass-card p-6">
              <h3 className="text-lg font-semibold mb-4">About FinanceGuard</h3>
              <div className="space-y-2 text-sm text-slate-400">
                <p>🛡️ <strong className="text-white">FinanceGuard</strong> — Personal Expense Anomaly & Budget Alert System</p>
                <p>📊 Smart expense tracking with AI-powered anomaly detection</p>
                <p>🔔 Real-time alerts for unusual spending patterns</p>
                <p>💡 Personalized budgeting suggestions based on your habits</p>
                <p>🎯 Goal-based savings with progress tracking</p>
                <p>🎤 Voice-powered expense logging</p>
                <p>📱 UPI payment detection simulation</p>
                <p className="text-xs text-slate-600 mt-4">All data is stored locally in your browser. No data is sent to any server.</p>
              </div>
            </div>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div className="flex h-screen bg-slate-950 overflow-hidden">
      {/* Mobile Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/50 z-40 md:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Sidebar */}
      <aside className={`sidebar fixed md:relative z-50 md:z-auto w-72 h-full bg-slate-900/95 backdrop-blur-xl border-r border-slate-800 flex flex-col transition-transform duration-300 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}`}>
        {/* Logo */}
        <div className="p-5 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center text-white font-bold text-lg">
              ₹
            </div>
            <div>
              <h1 className="font-bold text-white text-lg">FinanceGuard</h1>
              <p className="text-xs text-slate-500">Smart Expense Tracker</p>
            </div>
          </div>
        </div>

        {/* Quick Stats */}
        <div className="px-4 py-3 border-b border-slate-800">
          <div className="grid grid-cols-2 gap-2">
            <div className="bg-slate-800/50 rounded-lg p-2 text-center">
              <p className="text-xs text-slate-500">Spent</p>
              <p className="text-sm font-bold text-amber-400">₹{totalMonthlySpend > 9999 ? `${(totalMonthlySpend / 1000).toFixed(1)}k` : totalMonthlySpend.toLocaleString('en-IN')}</p>
            </div>
            <div className="bg-slate-800/50 rounded-lg p-2 text-center">
              <p className="text-xs text-slate-500">Saved</p>
              <p className="text-sm font-bold text-emerald-400">₹{monthlyIncome - totalMonthlySpend > 9999 ? `${((monthlyIncome - totalMonthlySpend) / 1000).toFixed(1)}k` : Math.max(0, monthlyIncome - totalMonthlySpend).toLocaleString('en-IN')}</p>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map(item => {
            const Icon = item.icon;
            const isActive = activeView === item.id;
            const badge = item.id === 'alerts' ? unreadAlerts.length : 0;

            return (
              <button
                key={item.id}
                onClick={() => { setActiveView(item.id); setSidebarOpen(false); }}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${isActive
                  ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                  : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200 border border-transparent'
                  }`}
              >
                <Icon className={`w-5 h-5 ${isActive ? 'text-emerald-400' : item.color}`} />
                <span className="flex-1 text-left">{item.label}</span>
                {badge > 0 && (
                  <span className="px-2 py-0.5 bg-red-500 text-white text-xs rounded-full font-bold">{badge}</span>
                )}
                {isActive && <ChevronRight className="w-4 h-4" />}
              </button>
            );
          })}
        </nav>

        {/* User Card */}
        <div className="p-4 border-t border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-violet-500 to-indigo-500 flex items-center justify-center text-white font-bold">
              U
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-white truncate">User</p>
              <p className="text-xs text-slate-500">₹{monthlyIncome.toLocaleString('en-IN')}/month</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Top Bar */}
        <header className="h-16 bg-slate-900/80 backdrop-blur-xl border-b border-slate-800 flex items-center justify-between px-4 md:px-6 shrink-0">
          <div className="flex items-center gap-3">
            <button onClick={() => setSidebarOpen(true)} className="md:hidden p-2 rounded-lg hover:bg-slate-800 text-slate-400">
              <Menu className="w-5 h-5" />
            </button>
            <div className="hidden md:flex items-center gap-2 text-sm text-slate-400">
              <LayoutDashboard className="w-4 h-4" />
              <span>{navItems.find(n => n.id === activeView)?.label || 'Dashboard'}</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Notification Bell */}
            <div className="relative">
              <button
                onClick={() => setShowNotifications(!showNotifications)}
                className="p-2 rounded-xl hover:bg-slate-800 text-slate-400 hover:text-white transition-all relative"
              >
                <Bell className="w-5 h-5" />
                {unreadAlerts.length > 0 && <span className="notification-badge">{unreadAlerts.length}</span>}
              </button>

              {showNotifications && (
                <div className="absolute right-0 top-12 w-80 glass-card p-4 animate-slide-in-up z-50 shadow-2xl">
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="font-semibold text-sm">Notifications</h4>
                    <button onClick={handleMarkAllRead} className="text-xs text-emerald-400">Mark all read</button>
                  </div>
                  <div className="space-y-2 max-h-[300px] overflow-y-auto">
                    {unreadAlerts.length === 0 ? (
                      <p className="text-sm text-slate-500 text-center py-4">All caught up! 🎉</p>
                    ) : (
                      unreadAlerts.slice(0, 5).map(alert => (
                        <div
                          key={alert.id}
                          onClick={() => { store.markAlertRead(alert.id); loadData(); }}
                          className={`p-3 rounded-xl cursor-pointer hover:bg-slate-700/50 transition-all ${alert.severity === 'critical' ? 'bg-red-500/10 border-l-2 border-red-500' :
                            alert.severity === 'high' ? 'bg-orange-500/10 border-l-2 border-orange-500' :
                              'bg-slate-800/50 border-l-2 border-slate-600'
                            }`}
                        >
                          <p className="text-xs font-medium text-white">{alert.title}</p>
                          <p className="text-xs text-slate-400 mt-1 line-clamp-1">{alert.message}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Content */}
        <div className="flex-1 overflow-y-auto p-4 md:p-8">
          {renderContent()}
        </div>
      </main>

      {/* Chatbot */}
      <Chatbot expenses={expenses} budgets={budgets} goals={goals} alerts={alerts} monthlyIncome={monthlyIncome} />

      {/* Toast */}
      {toast && (
        <div className={`fixed top-6 right-6 z-[60] px-6 py-3 rounded-xl shadow-2xl animate-slide-in-right font-medium text-sm ${toast.type === 'success' ? 'bg-emerald-500 text-white' :
          toast.type === 'error' ? 'bg-red-500 text-white' :
            'bg-amber-500 text-white'
          }`}>
          {toast.type === 'success' ? '✅ ' : toast.type === 'error' ? '❌ ' : '⚠️ '}{toast.message}
        </div>
      )}

      {/* Highlighted Payment Popup */}
      {activeView === 'dashboard' && paymentPopup && (
        <div className="fixed top-10 left-0 right-0 flex justify-center z-[70] pointer-events-none animate-slide-in-up">
          <div className="bg-gradient-to-br from-emerald-500 to-teal-600 p-6 rounded-2xl shadow-[0_10px_40px_rgba(16,185,129,0.6)] transform animate-bounce text-center border-2 border-white pointer-events-auto max-w-sm w-full mx-4">
            <h2 className="text-3xl md:text-4xl font-black text-white mb-2 uppercase tracking-wider drop-shadow-lg">Payment Made!</h2>
            <p className="text-5xl font-bold text-yellow-300 drop-shadow-md">₹{paymentPopup.amount}</p>
            <p className="text-white mt-4 font-medium opacity-90">{paymentPopup.message}</p>
          </div>
        </div>
      )}
    </div>
  );
}

// Alert Card Component
function AlertCard({ alert, onRead }: { alert: Alert; onRead: () => void }) {
  const severityStyles = {
    critical: 'bg-red-500/10 border-red-500/30 hover:bg-red-500/20',
    high: 'bg-orange-500/10 border-orange-500/30 hover:bg-orange-500/20',
    medium: 'bg-amber-500/10 border-amber-500/30 hover:bg-amber-500/20',
    low: 'bg-blue-500/10 border-blue-500/30 hover:bg-blue-500/20',
  };

  const severityIcons = {
    critical: '🚨',
    high: '⚠️',
    medium: '💡',
    low: 'ℹ️',
  };

  const typeIcons = {
    anomaly: '🔍',
    budget_exceeded: '💰',
    prediction: '🔮',
    suggestion: '💡',
    achievement: '🏆',
  };

  return (
    <div
      className={`rounded-xl p-4 border transition-all cursor-pointer ${severityStyles[alert.severity]} ${!alert.read ? 'ring-1 ring-white/10' : 'opacity-70'}`}
      onClick={() => { if (!alert.read) onRead(); }}
    >
      <div className="flex items-start gap-3">
        <span className="text-xl">{typeIcons[alert.type]} {severityIcons[alert.severity]}</span>
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <h4 className="font-medium text-white">{alert.title}</h4>
            {!alert.read && <span className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse" />}
          </div>
          <p className="text-sm text-slate-300 mt-1 leading-relaxed">{alert.message}</p>
          <div className="flex items-center gap-3 mt-2">
            <span className="text-xs text-slate-500">
              {new Date(alert.timestamp).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
            </span>
            <span className={`text-xs px-2 py-0.5 rounded-full ${alert.severity === 'critical' ? 'bg-red-500/20 text-red-400' :
              alert.severity === 'high' ? 'bg-orange-500/20 text-orange-400' :
                alert.severity === 'medium' ? 'bg-amber-500/20 text-amber-400' :
                  'bg-blue-500/20 text-blue-400'
              }`}>
              {alert.severity.toUpperCase()}
            </span>
            {alert.actionRequired && (
              <span className="text-xs px-2 py-0.5 rounded-full bg-red-500/20 text-red-400 animate-pulse">
                ACTION REQUIRED
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
