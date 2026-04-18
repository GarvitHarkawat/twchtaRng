import { useState, useRef, useEffect } from 'react';
import {
  Plus, Mic, MicOff, X, Zap, IndianRupee, Camera, FileText, CheckCircle
} from 'lucide-react';
import { Expense, CATEGORY_CONFIG, PAYMENT_METHOD_CONFIG, ExpenseCategory, PaymentMethod } from '../types';
import { store, genId } from '../store';

interface AddExpenseProps {
  onAdd: () => void;
}

const QUICK_ENTRIES = [
  { label: '☕ Chai & Snacks', amount: 50, category: 'food_dining' as ExpenseCategory, desc: 'Chai & snacks' },
  { label: '🚗 Auto/Cab', amount: 100, category: 'transport' as ExpenseCategory, desc: 'Auto/Cab ride' },
  { label: '🍕 Food Delivery', amount: 300, category: 'food_dining' as ExpenseCategory, desc: 'Food delivery (Swiggy/Zomato)' },
  { label: '🛒 Daily Grocery', amount: 200, category: 'groceries' as ExpenseCategory, desc: 'Daily grocery items' },
  { label: '⛽ Petrol', amount: 500, category: 'transport' as ExpenseCategory, desc: 'Petrol/Fuel' },
  { label: '💊 Medicine', amount: 300, category: 'health_medical' as ExpenseCategory, desc: 'Medicine/Pharmacy' },
];

export default function AddExpense({ onAdd }: AddExpenseProps) {
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('food_dining');
  const [description, setDescription] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('upi_gpay');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [isListening, setIsListening] = useState(false);
  const [voiceText, setVoiceText] = useState('');
  const [showSuccess, setShowSuccess] = useState(false);
  const [showUPIPopup, setShowUPIPopup] = useState(false);
  const [upiApp, setUpiApp] = useState('');
  const recognitionRef = useRef<any>(null);

  const handleVoiceInput = () => {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      alert('Voice recognition not supported in this browser. Try Chrome!');
      return;
    }

    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.lang = 'en-IN';
    recognition.interimResults = false;
    recognitionRef.current = recognition;

    recognition.onstart = () => setIsListening(true);

    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setVoiceText(transcript);
      parseVoiceInput(transcript);
      setIsListening(false);
    };

    recognition.onerror = () => setIsListening(false);
    recognition.onend = () => setIsListening(false);
    recognition.start();
  };

  const parseVoiceInput = (text: string) => {
    const lower = text.toLowerCase();
    // Extract amount
    const amountMatch = lower.match(/(\d+)\s*(rupees?|rs\.?|₹|bucks?|rupaye)?/i) ||
                        lower.match(/(rupees?|rs\.?|₹)\s*(\d+)/i);
    if (amountMatch) {
      const num = amountMatch[1] || amountMatch[2];
      setAmount(num);
    }

    // Extract category
    if (lower.match(/lunch|dinner|breakfast|food|restaurant|chai|snack|pizza|biryani|dosa|samosa/)) {
      setCategory('food_dining');
      if (!description) setDescription(text.replace(/\d+|rupees?|rs\.?|₹|for|add/gi, '').trim());
    } else if (lower.match(/grocery|vegetable|sabzi|fruit|atta|rice|dal/)) {
      setCategory('groceries');
      if (!description) setDescription(text.replace(/\d+|rupees?|rs\.?|₹|for|add/gi, '').trim());
    } else if (lower.match(/uber|ola|auto|cab|metro|bus|petrol|diesel|transport|rapido/)) {
      setCategory('transport');
      if (!description) setDescription(text.replace(/\d+|rupees?|rs\.?|₹|for|add/gi, '').trim());
    } else if (lower.match(/shopping|clothes|amazon|flipkart|myntra|buy|purchase/)) {
      setCategory('shopping');
      if (!description) setDescription(text.replace(/\d+|rupees?|rs\.?|₹|for|add/gi, '').trim());
    } else if (lower.match(/movie|entertainment|game|netflix|party/)) {
      setCategory('entertainment');
      if (!description) setDescription(text.replace(/\d+|rupees?|rs\.?|₹|for|add/gi, '').trim());
    } else if (lower.match(/medicine|doctor|hospital|pharmacy|medical/)) {
      setCategory('health_medical');
      if (!description) setDescription(text.replace(/\d+|rupees?|rs\.?|₹|for|add/gi, '').trim());
    } else {
      if (!description) setDescription(text.replace(/\d+|rupees?|rs\.?|₹|for|add/gi, '').trim());
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || parseFloat(amount) <= 0) return;

    store.addExpense({
      amount: parseFloat(amount),
      category,
      description: description || CATEGORY_CONFIG[category].label,
      date,
      paymentMethod,
    });

    setShowSuccess(true);
    setTimeout(() => {
      setShowSuccess(false);
      setAmount('');
      setDescription('');
      onAdd();
    }, 1500);
  };

  const handleQuickEntry = (entry: typeof QUICK_ENTRIES[0]) => {
    setAmount(entry.amount.toString());
    setCategory(entry.category);
    setDescription(entry.desc);
  };

  const simulateUPI = (app: string) => {
    setUpiApp(app);
    setShowUPIPopup(true);
    setTimeout(() => setShowUPIPopup(false), 3000);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-3xl font-bold gradient-text">Add Expense</h1>
        <p className="text-slate-400 mt-1">Track your spending — every rupee counts!</p>
      </div>

      {/* Success Overlay */}
      {showSuccess && (
        <div className="fixed inset-0 flex items-center justify-center z-50 bg-black/50 animate-fade-in">
          <div className="glass-card p-8 text-center animate-bounce-in">
            <CheckCircle className="w-16 h-16 text-emerald-400 mx-auto mb-4" />
            <h3 className="text-xl font-bold text-emerald-400">Expense Added!</h3>
            <p className="text-slate-400 mt-2">₹{parseFloat(amount).toLocaleString('en-IN')} recorded successfully</p>
          </div>
        </div>
      )}

      {/* UPI Popup Simulation */}
      {showUPIPopup && (
        <div className="fixed inset-0 flex items-center justify-center z-50 bg-black/50 animate-fade-in">
          <div className="glass-card p-6 w-80 animate-slide-in-up">
            <div className="text-center mb-4">
              <div className="w-12 h-12 rounded-full bg-emerald-500/20 flex items-center justify-center mx-auto mb-2">
                <span className="text-2xl">📱</span>
              </div>
              <h3 className="font-bold text-lg">{upiApp}</h3>
              <p className="text-sm text-slate-400">Payment Received</p>
            </div>
            <div className="bg-slate-800/50 rounded-xl p-4 text-center mb-4">
              <p className="text-3xl font-bold text-emerald-400">₹{amount ? parseFloat(amount).toLocaleString('en-IN') : '0'}</p>
              <p className="text-xs text-slate-400 mt-1">Auto-detected from {upiApp}</p>
            </div>
            <p className="text-center text-xs text-slate-500">This simulates auto-reading bank SMS/UPI notifications</p>
            <button onClick={() => setShowUPIPopup(false)} className="w-full mt-4 py-2 rounded-xl bg-slate-700 text-slate-300 text-sm hover:bg-slate-600">
              Close
            </button>
          </div>
        </div>
      )}

      {/* Voice Input Section */}
      <div className="glass-card p-6">
        <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
          🎤 Voice Expense Logging
        </h3>
        <p className="text-sm text-slate-400 mb-4">
          Say something like: "Add ₹200 for lunch" or "₹500 groceries from BigBasket"
        </p>
        <div className="flex items-center gap-4">
          <button
            onClick={handleVoiceInput}
            className={`w-16 h-16 rounded-full flex items-center justify-center text-white transition-all ${
              isListening ? 'voice-active scale-110' : 'bg-emerald-500 hover:bg-emerald-400 hover:scale-105'
            }`}
          >
            {isListening ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
          </button>
          <div className="flex-1">
            {isListening && (
              <div className="flex items-center gap-2">
                <div className="flex gap-1">
                  <div className="w-1 h-4 bg-emerald-400 rounded-full animate-pulse" />
                  <div className="w-1 h-6 bg-emerald-400 rounded-full animate-pulse" style={{ animationDelay: '0.1s' }} />
                  <div className="w-1 h-8 bg-emerald-400 rounded-full animate-pulse" style={{ animationDelay: '0.2s' }} />
                  <div className="w-1 h-6 bg-emerald-400 rounded-full animate-pulse" style={{ animationDelay: '0.3s' }} />
                  <div className="w-1 h-4 bg-emerald-400 rounded-full animate-pulse" style={{ animationDelay: '0.4s' }} />
                </div>
                <span className="text-emerald-400 text-sm ml-2">Listening...</span>
              </div>
            )}
            {voiceText && (
              <div className="bg-slate-800/50 rounded-xl p-3 mt-2">
                <p className="text-sm text-slate-300">"{voiceText}"</p>
                <p className="text-xs text-emerald-400 mt-1">✅ Voice recognized and fields filled automatically</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Quick Entries */}
      <div className="glass-card p-6">
        <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <Zap className="w-5 h-5 text-amber-400" />
          Quick Add
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {QUICK_ENTRIES.map((entry, i) => (
            <button
              key={i}
              onClick={() => handleQuickEntry(entry)}
              className="bg-slate-800/50 hover:bg-slate-700/50 border border-slate-700 hover:border-emerald-500/30 rounded-xl p-3 text-left transition-all"
            >
              <p className="text-sm font-medium text-slate-200">{entry.label}</p>
              <p className="text-xs text-slate-500 mt-1">₹{entry.amount}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Main Form */}
      <div className="glass-card p-6">
        <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <FileText className="w-5 h-5 text-blue-400" />
          Expense Details
        </h3>
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Amount */}
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Amount (₹)</label>
            <div className="relative">
              <IndianRupee className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input
                type="number"
                value={amount}
                onChange={e => setAmount(e.target.value)}
                placeholder="0"
                className="w-full bg-slate-800/50 border border-slate-700 rounded-xl pl-12 pr-4 py-3.5 text-xl font-bold text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/20"
                required
                min="1"
                step="0.01"
              />
            </div>
          </div>

          {/* Category */}
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Category</label>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
              {(Object.keys(CATEGORY_CONFIG) as ExpenseCategory[]).map(cat => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`p-2.5 rounded-xl text-sm font-medium transition-all border ${
                    category === cat
                      ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-400'
                      : 'bg-slate-800/50 border-slate-700 text-slate-400 hover:border-slate-600'
                  }`}
                >
                  {CATEGORY_CONFIG[cat].emoji} {CATEGORY_CONFIG[cat].label}
                </button>
              ))}
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Description</label>
            <input
              type="text"
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="What was this expense for?"
              className="w-full bg-slate-800/50 border border-slate-700 rounded-xl px-4 py-3 text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/20"
            />
          </div>

          {/* Payment Method */}
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Payment Method</label>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
              {(Object.keys(PAYMENT_METHOD_CONFIG) as PaymentMethod[]).map(pm => (
                <button
                  key={pm}
                  type="button"
                  onClick={() => setPaymentMethod(pm)}
                  className={`p-2.5 rounded-xl text-sm font-medium transition-all border ${
                    paymentMethod === pm
                      ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-400'
                      : 'bg-slate-800/50 border-slate-700 text-slate-400 hover:border-slate-600'
                  }`}
                >
                  {PAYMENT_METHOD_CONFIG[pm].emoji} {PAYMENT_METHOD_CONFIG[pm].label}
                </button>
              ))}
            </div>
          </div>

          {/* Date */}
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Date</label>
            <input
              type="date"
              value={date}
              onChange={e => setDate(e.target.value)}
              className="w-full bg-slate-800/50 border border-slate-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/20"
            />
          </div>

          {/* Submit */}
          <button
            type="submit"
            className="w-full bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-white font-bold py-4 rounded-xl text-lg transition-all hover:shadow-lg hover:shadow-emerald-500/20 flex items-center justify-center gap-2"
          >
            <Plus className="w-5 h-5" />
            Add Expense — ₹{amount ? parseFloat(amount).toLocaleString('en-IN') : '0'}
          </button>
        </form>
      </div>

      {/* Simulate UPI Detection */}
      <div className="glass-card p-6">
        <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
          📱 Simulate UPI Payment Detection
        </h3>
        <p className="text-sm text-slate-400 mb-4">
          In a real app, this would auto-read bank SMS/UPI notifications. Click to simulate:
        </p>
        <div className="flex gap-3">
          <button onClick={() => simulateUPI('Google Pay')} className="flex-1 bg-slate-800/50 hover:bg-blue-500/20 border border-slate-700 hover:border-blue-500/30 rounded-xl p-3 text-center transition-all">
            <span className="text-2xl">📱</span>
            <p className="text-sm font-medium mt-1">GPay</p>
          </button>
          <button onClick={() => simulateUPI('PhonePe')} className="flex-1 bg-slate-800/50 hover:bg-purple-500/20 border border-slate-700 hover:border-purple-500/30 rounded-xl p-3 text-center transition-all">
            <span className="text-2xl">💜</span>
            <p className="text-sm font-medium mt-1">PhonePe</p>
          </button>
          <button onClick={() => simulateUPI('Paytm')} className="flex-1 bg-slate-800/50 hover:bg-cyan-500/20 border border-slate-700 hover:border-cyan-500/30 rounded-xl p-3 text-center transition-all">
            <span className="text-2xl">💙</span>
            <p className="text-sm font-medium mt-1">Paytm</p>
          </button>
        </div>
      </div>
    </div>
  );
}
