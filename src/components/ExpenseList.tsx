import { useState, useMemo } from 'react';
import { Search, Filter, Trash2, AlertTriangle, Calendar, ChevronDown, ChevronUp } from 'lucide-react';
import { Expense, CATEGORY_CONFIG, PAYMENT_METHOD_CONFIG, ExpenseCategory } from '../types';
import { store } from '../store';
import { format } from 'date-fns';

interface ExpenseListProps {
  expenses: Expense[];
  onRefresh: () => void;
}

export default function ExpenseList({ expenses, onRefresh }: ExpenseListProps) {
  const [search, setSearch] = useState('');
  const [filterCategory, setFilterCategory] = useState<ExpenseCategory | 'all'>('all');
  const [filterPayment, setFilterPayment] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'date' | 'amount'>('date');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [showAnomaliesOnly, setShowAnomaliesOnly] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    let result = [...expenses];

    if (search) {
      const s = search.toLowerCase();
      result = result.filter(e =>
        e.description.toLowerCase().includes(s) ||
        CATEGORY_CONFIG[e.category].label.toLowerCase().includes(s) ||
        e.amount.toString().includes(s)
      );
    }

    if (filterCategory !== 'all') {
      result = result.filter(e => e.category === filterCategory);
    }

    if (filterPayment !== 'all') {
      result = result.filter(e => e.paymentMethod === filterPayment);
    }

    if (showAnomaliesOnly) {
      result = result.filter(e => e.isAnomaly);
    }

    result.sort((a, b) => {
      const mul = sortOrder === 'desc' ? -1 : 1;
      if (sortBy === 'date') return mul * (new Date(a.date).getTime() - new Date(b.date).getTime());
      return mul * (a.amount - b.amount);
    });

    return result;
  }, [expenses, search, filterCategory, filterPayment, sortBy, sortOrder, showAnomaliesOnly]);

  const totalFiltered = filtered.reduce((a, e) => a + e.amount, 0);
  const anomalyCount = filtered.filter(e => e.isAnomaly).length;

  const handleDelete = (id: string) => {
    if (confirm('Are you sure you want to delete this expense?')) {
      store.deleteExpense(id);
      onRefresh();
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-3xl font-bold gradient-text">Expense History</h1>
        <p className="text-slate-400 mt-1">All your transactions in one place</p>
      </div>

      {/* Stats Bar */}
      <div className="grid grid-cols-3 gap-4">
        <div className="glass-card p-4 text-center">
          <p className="text-2xl font-bold">{filtered.length}</p>
          <p className="text-xs text-slate-400 mt-1">Transactions</p>
        </div>
        <div className="glass-card p-4 text-center">
          <p className="text-2xl font-bold text-emerald-400">₹{totalFiltered.toLocaleString('en-IN')}</p>
          <p className="text-xs text-slate-400 mt-1">Total Amount</p>
        </div>
        <div className="glass-card p-4 text-center">
          <p className="text-2xl font-bold text-red-400">{anomalyCount}</p>
          <p className="text-xs text-slate-400 mt-1">Anomalies</p>
        </div>
      </div>

      {/* Filters */}
      <div className="glass-card p-4">
        <div className="flex flex-wrap gap-3 items-center">
          {/* Search */}
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search expenses..."
              className="w-full bg-slate-800/50 border border-slate-700 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
            />
          </div>

          {/* Category Filter */}
          <select
            value={filterCategory}
            onChange={e => setFilterCategory(e.target.value as any)}
            className="bg-slate-800/50 border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500"
          >
            <option value="all">All Categories</option>
            {Object.entries(CATEGORY_CONFIG).map(([key, val]) => (
              <option key={key} value={key}>{val.emoji} {val.label}</option>
            ))}
          </select>

          {/* Payment Filter */}
          <select
            value={filterPayment}
            onChange={e => setFilterPayment(e.target.value)}
            className="bg-slate-800/50 border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500"
          >
            <option value="all">All Payments</option>
            {Object.entries(PAYMENT_METHOD_CONFIG).map(([key, val]) => (
              <option key={key} value={key}>{val.emoji} {val.label}</option>
            ))}
          </select>

          {/* Anomaly Toggle */}
          <button
            onClick={() => setShowAnomaliesOnly(!showAnomaliesOnly)}
            className={`px-4 py-2.5 rounded-xl text-sm font-medium transition-all border ${
              showAnomaliesOnly
                ? 'bg-red-500/20 border-red-500/30 text-red-400'
                : 'bg-slate-800/50 border-slate-700 text-slate-400 hover:border-slate-600'
            }`}
          >
            <AlertTriangle className="w-4 h-4 inline mr-1" />
            Anomalies {showAnomaliesOnly ? 'Only' : ''}
          </button>

          {/* Sort */}
          <button
            onClick={() => {
              if (sortBy === 'date') setSortOrder(sortOrder === 'desc' ? 'asc' : 'desc');
              else { setSortBy('date'); setSortOrder('desc'); }
            }}
            className="bg-slate-800/50 border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-slate-400 hover:border-slate-600 flex items-center gap-1"
          >
            <Calendar className="w-4 h-4" />
            Date {sortBy === 'date' && (sortOrder === 'desc' ? <ChevronDown className="w-3 h-3" /> : <ChevronUp className="w-3 h-3" />)}
          </button>
        </div>
      </div>

      {/* Expense List */}
      <div className="space-y-2">
        {filtered.length === 0 ? (
          <div className="glass-card p-12 text-center">
            <p className="text-4xl mb-3">📭</p>
            <p className="text-slate-400">No expenses found</p>
            <p className="text-sm text-slate-500 mt-1">Try adjusting your filters</p>
          </div>
        ) : (
          filtered.map(expense => (
            <div
              key={expense.id}
              className={`glass-card p-4 hover-card cursor-pointer transition-all ${
                expense.isAnomaly ? 'border-l-4 border-l-red-500' : ''
              }`}
              onClick={() => setExpandedId(expandedId === expense.id ? null : expense.id)}
            >
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center text-lg"
                  style={{ background: CATEGORY_CONFIG[expense.category].color + '20' }}>
                  {CATEGORY_CONFIG[expense.category].emoji}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-medium text-white truncate">{expense.description}</p>
                    {expense.isAnomaly && (
                      <span className="shrink-0 px-2 py-0.5 bg-red-500/20 text-red-400 text-xs rounded-full font-medium">
                        ⚠️ Anomaly
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-slate-400">
                    {CATEGORY_CONFIG[expense.category].label} • {PAYMENT_METHOD_CONFIG[expense.paymentMethod].emoji} {PAYMENT_METHOD_CONFIG[expense.paymentMethod].label}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="font-bold text-white">₹{expense.amount.toLocaleString('en-IN')}</p>
                  <p className="text-xs text-slate-500">{format(new Date(expense.date), 'dd MMM yyyy')}</p>
                </div>
                <button
                  onClick={(e) => { e.stopPropagation(); handleDelete(expense.id); }}
                  className="p-2 rounded-lg hover:bg-red-500/20 text-slate-500 hover:text-red-400 transition-all shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              {/* Expanded details */}
              {expandedId === expense.id && (
                <div className="mt-3 pt-3 border-t border-slate-700 animate-fade-in">
                  {expense.isAnomaly && expense.anomalyReason && (
                    <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-3 mb-3">
                      <p className="text-sm text-red-400 font-medium">⚠️ {expense.anomalyReason}</p>
                    </div>
                  )}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                    <div>
                      <span className="text-slate-500">Category</span>
                      <p className="text-slate-300">{CATEGORY_CONFIG[expense.category].label}</p>
                    </div>
                    <div>
                      <span className="text-slate-500">Payment</span>
                      <p className="text-slate-300">{PAYMENT_METHOD_CONFIG[expense.paymentMethod].label}</p>
                    </div>
                    <div>
                      <span className="text-slate-500">Date</span>
                      <p className="text-slate-300">{format(new Date(expense.date), 'EEEE, dd MMMM yyyy')}</p>
                    </div>
                    <div>
                      <span className="text-slate-500">Added</span>
                      <p className="text-slate-300">{format(new Date(expense.createdAt), 'hh:mm a, dd MMM')}</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {filtered.length > 0 && (
        <div className="text-center text-sm text-slate-500">
          Showing {filtered.length} of {expenses.length} expenses
        </div>
      )}
    </div>
  );
}
