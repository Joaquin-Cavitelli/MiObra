import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CheckCircle2, X } from 'lucide-react';
import { getTodayIso } from '../lib/formatters';
import { CurrencyCode, Expense } from '../types/obra';

interface MarkPaidModalProps {
  expense: Expense | null;
  currency: CurrencyCode;
  onClose: () => void;
  onConfirm: (expense: Expense, finalAmount: number, paidDate: string) => Promise<void>;
}

export function MarkPaidModal({ expense, currency, onClose, onConfirm }: MarkPaidModalProps) {
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(getTodayIso());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (expense) {
      setAmount(String(expense.amount));
      setDate(getTodayIso());
      setError(null);
    }
  }, [expense]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const parsed = Number(amount.replace(',', '.'));
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setError('Ingresa un monto válido mayor a cero.');
      return;
    }

    if (!expense) return;
    setSaving(true);
    try {
      await onConfirm(expense, parsed, date);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo registrar el pago.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AnimatePresence>
      {expense && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#202426]/35 backdrop-blur-[2px] p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="mark-paid-title"
        >
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="bg-white w-full sm:max-w-md rounded-t-[24px] sm:rounded-[24px] border border-[#EDF0F1] shadow-[0_8px_24px_rgba(0,0,0,0.08)] overflow-hidden"
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#EDF0F1]">
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-full bg-[#E3F1EC] text-[#429D80] flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-4 h-4" strokeWidth={1.75} />
                </span>
                <h2 id="mark-paid-title" className="text-[17px] font-semibold text-[#202426]">
                  Confirmar pago realizado
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Cerrar"
                className="w-9 h-9 text-[#747E80] hover:text-[#202426] bg-[#F8FAFB] hover:bg-[#EDF0F1] rounded-[10px] transition-colors flex items-center justify-center shrink-0"
              >
                <X className="w-4 h-4" strokeWidth={1.75} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] space-y-4">
              <div className="pb-3 border-b border-[#EDF0F1]">
                <p className="text-sm font-medium text-[#202426]">{expense.title}</p>
                <p className="text-xs text-[#747E80] mt-0.5">
                  {expense.stage}
                  <span aria-hidden="true"> · </span>
                  {expense.category}
                  {expense.vendor ? ` · ${expense.vendor}` : ''}
                </p>
              </div>

              {error && (
                <div className="p-3 bg-[#DF7777]/12 border border-[#DF7777]/30 rounded-[12px] text-xs text-[#B64545]">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="paid-amount" className="block text-xs font-medium text-[#747E80]">
                    Monto abonado ({currency})
                  </label>
                  <input
                    id="paid-amount"
                    type="number"
                    inputMode="decimal"
                    required
                    min="0.01"
                    step="any"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full px-3.5 py-2.5 min-h-[44px] text-base sm:text-sm font-semibold font-mono tabular-nums bg-[#F8FAFB] border border-[#EDF0F1] rounded-[12px] focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#429D80]/15 focus:border-[#429D80]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="paid-date" className="block text-xs font-medium text-[#747E80]">
                    Fecha de pago
                  </label>
                  <input
                    id="paid-date"
                    type="date"
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 min-h-[44px] text-base sm:text-sm font-mono tabular-nums bg-[#F8FAFB] border border-[#EDF0F1] rounded-[12px] focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#429D80]/15 focus:border-[#429D80]"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 h-[42px] text-sm font-medium text-[#202426] bg-[#F8FAFB] border border-[#EDF0F1] rounded-[10px] hover:bg-[#EDF0F1] transition-all active:scale-[0.98]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 h-[42px] text-sm font-semibold text-white bg-[#429D80] hover:bg-[#287F66] rounded-[10px] transition-all active:scale-[0.98] disabled:opacity-50"
                >
                  {saving ? 'Confirmando...' : 'Marcar como pagado'}
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
