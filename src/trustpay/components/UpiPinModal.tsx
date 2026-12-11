import { useEffect, useState } from 'react';
import { Delete, Eye, EyeOff, Lock, ShieldCheck, X } from 'lucide-react';
import { formatINR } from '../data';
import { BankAccount } from '../types';

interface UpiPinModalProps {
  title: string;
  subtitle: string;
  amount?: number;
  account: BankAccount;
  expectedPin: string;
  onSuccess: () => void;
  onCancel: () => void;
}

export function UpiPinModal({
  title,
  subtitle,
  amount,
  account,
  expectedPin,
  onSuccess,
  onCancel,
}: UpiPinModalProps) {
  const [pin, setPin] = useState('');
  const [showDigits, setShowDigits] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleDigit = (d: string) => {
    setError(null);
    setPin((prev) => (prev.length < 4 ? prev + d : prev));
  };

  const handleBackspace = () => {
    setError(null);
    setPin((prev) => prev.slice(0, -1));
  };

  const handleSubmit = () => {
    if (pin.length < 4) {
      setError('Enter your 4-digit TrustPay UPI PIN');
      return;
    }
    if (pin !== expectedPin) {
      setError(`Incorrect UPI PIN. Demo PIN is ${expectedPin}`);
      setPin('');
      return;
    }
    onSuccess();
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key >= '0' && e.key <= '9') {
        handleDigit(e.key);
      } else if (e.key === 'Backspace') {
        handleBackspace();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (pin.length === 4) {
          if (pin === expectedPin) {
            onSuccess();
          } else {
            setError(`Incorrect UPI PIN. Demo PIN is ${expectedPin}`);
            setPin('');
          }
        }
      } else if (e.key === 'Escape') {
        onCancel();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [expectedPin, onCancel, onSuccess, pin]);

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onCancel}
    >
      <div
        className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-3xl overflow-hidden shadow-2xl border border-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top PhonePe Purple Security Strip */}
        <div className="bg-[#5F259F] text-white px-5 py-4 flex items-center justify-between">
          <div>
            <p className="text-xs text-purple-200 font-medium">
              {account.bankName} · {account.maskedNumber}
            </p>
            <h3 className="text-base font-bold">{title}</h3>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close PIN screen"
            className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Summary Strip */}
        <div className="px-5 py-3 bg-[#F3ECFA] border-b border-purple-100 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs text-slate-500">To</p>
            <p className="text-sm font-semibold text-slate-900 truncate">{subtitle}</p>
          </div>
          {typeof amount === 'number' && (
            <div className="text-right shrink-0">
              <p className="text-xs text-slate-500">Amount</p>
              <p className="text-lg font-extrabold text-[#5F259F] font-mono tabular-nums">
                {formatINR(amount)}
              </p>
            </div>
          )}
        </div>

        {/* PIN Input Indicators */}
        <div className="px-6 pt-6 pb-4 text-center space-y-4">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700">
              <Lock className="w-3.5 h-3.5 text-[#5F259F]" />
              Enter 4-Digit UPI PIN
            </span>
            <button
              type="button"
              onClick={() => setShowDigits((s) => !s)}
              className="text-xs font-semibold text-[#5F259F] inline-flex items-center gap-1"
            >
              {showDigits ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              <span>{showDigits ? 'Hide' : 'Show'}</span>
            </button>
          </div>

          <div className="flex items-center justify-center gap-4">
            {[0, 1, 2, 3].map((idx) => {
              const char = pin[idx];
              const filled = Boolean(char);
              return (
                <div
                  key={idx}
                  className={`w-12 h-13 rounded-xl border-2 flex items-center justify-center text-xl font-bold font-mono tabular-nums transition-colors ${
                    filled
                      ? 'border-[#5F259F] bg-[#F3ECFA] text-[#5F259F]'
                      : 'border-slate-200 bg-slate-50 text-slate-400'
                  }`}
                >
                  {filled ? (showDigits ? char : '●') : ''}
                </div>
              );
            })}
          </div>

          {error ? (
            <p className="text-xs font-semibold text-rose-600">{error}</p>
          ) : (
            <p className="text-xs text-slate-500">
              Demo UPI PIN: <strong className="font-mono text-slate-700">{expectedPin}</strong>
            </p>
          )}
        </div>

        {/* Numeric Keypad */}
        <div className="bg-slate-50 border-t border-slate-200 p-4 grid grid-cols-3 gap-2.5">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
            <button
              key={digit}
              type="button"
              onClick={() => handleDigit(digit)}
              className="h-12 rounded-xl bg-white hover:bg-purple-50 active:scale-[0.98] border border-slate-200 text-lg font-bold text-slate-900 font-mono tabular-nums transition-all"
            >
              {digit}
            </button>
          ))}
          <button
            type="button"
            onClick={handleBackspace}
            aria-label="Delete digit"
            className="h-12 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-700"
          >
            <Delete className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => handleDigit('0')}
            className="h-12 rounded-xl bg-white hover:bg-purple-50 active:scale-[0.98] border border-slate-200 text-lg font-bold text-slate-900 font-mono tabular-nums transition-all"
          >
            0
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            className="h-12 rounded-xl bg-[#5F259F] hover:bg-[#451878] active:scale-[0.98] text-white font-bold text-sm uppercase tracking-wide flex items-center justify-center gap-1.5 transition-all"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Confirm</span>
          </button>
        </div>
      </div>
    </div>
  );
}
