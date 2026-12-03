import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Trash2, Wallet, X } from 'lucide-react';
import { getTodayIso } from '../lib/formatters';
import {
  CurrencyCode,
  VALIDATION_LIMITS,
  WalletEntry,
  WalletEntryInput,
} from '../types/obra';

interface WalletModalProps {
  open: boolean;
  currency: CurrencyCode;
  editingEntry: WalletEntry | null;
  onClose: () => void;
  onSave: (data: WalletEntryInput) => Promise<void>;
  onDelete?: (entryId: string) => Promise<void>;
}

export function WalletModal({
  open,
  currency,
  editingEntry,
  onClose,
  onSave,
  onDelete,
}: WalletModalProps) {
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(getTodayIso());
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      if (editingEntry) {
        setTitle(editingEntry.title);
        setAmount(String(editingEntry.amount));
        setDate(editingEntry.date);
        setNotes(editingEntry.notes);
      } else {
        setTitle('');
        setAmount('');
        setDate(getTodayIso());
        setNotes('');
      }
      setConfirmDelete(false);
      setError(null);
    }
  }, [open, editingEntry]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError('Describe brevemente el origen del dinero (ej: Ahorro mensual).');
      return;
    }

    const parsedAmount = Number(amount.replace(',', '.'));
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setError('Ingresa un monto válido mayor a cero.');
      return;
    }

    if (!VALIDATION_LIMITS.DATE_REGEX.test(date)) {
      setError('Selecciona una fecha válida.');
      return;
    }

    setSaving(true);
    try {
      await onSave({
        title: trimmedTitle,
        amount: parsedAmount,
        date,
        notes: notes.trim(),
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar el ingreso.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!editingEntry || !onDelete) return;
    setSaving(true);
    setError(null);
    try {
      await onDelete(editingEntry.id);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo eliminar el ingreso.');
      setSaving(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/40 backdrop-blur-[2px] p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="wallet-modal-title"
        >
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="bg-white w-full sm:max-w-md rounded-t-2xl sm:rounded-xl border border-slate-200 shadow-xl overflow-hidden"
          >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div className="flex items-center gap-2">
            <Wallet className="w-4 h-4 text-blue-700" />
            <h2 id="wallet-modal-title" className="text-base font-semibold text-slate-900">
              {editingEntry ? 'Editar ingreso en billetera' : 'Agregar dinero a billetera'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="p-2 -mr-2 text-slate-400 hover:text-slate-700 rounded-lg transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700">
              {error}
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="wallet-title" className="block text-sm font-medium text-slate-700">
              Concepto u origen
            </label>
            <input
              id="wallet-title"
              type="text"
              required
              maxLength={VALIDATION_LIMITS.EXPENSE_TITLE_MAX}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ej: Ahorro diciembre, Venta de auto, Sueldo"
              className="w-full px-3.5 py-2.5 min-h-[46px] text-base sm:text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="wallet-amount" className="block text-sm font-medium text-slate-700">
                Monto ({currency})
              </label>
              <input
                id="wallet-amount"
                type="number"
                inputMode="decimal"
                required
                min="0.01"
                step="any"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                className="w-full px-3.5 py-2.5 min-h-[46px] text-base sm:text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="wallet-date" className="block text-sm font-medium text-slate-700">
                Fecha
              </label>
              <input
                id="wallet-date"
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3.5 py-2.5 min-h-[46px] text-base sm:text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="wallet-notes" className="block text-sm font-medium text-slate-700">
              Notas <span className="text-slate-400 font-normal">(opcional)</span>
            </label>
            <textarea
              id="wallet-notes"
              rows={2}
              maxLength={VALIDATION_LIMITS.EXPENSE_NOTES_MAX}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ej: Guardado en caja de ahorro, efectivo en sobre..."
              className="w-full px-3.5 py-2.5 text-base sm:text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 resize-none"
            />
          </div>

          {editingEntry && onDelete && (
            <div className="pt-3 border-t border-slate-200">
              {!confirmDelete ? (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-red-700 hover:text-red-800"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Eliminar este ingreso
                </button>
              ) : (
                <div className="p-3 bg-red-50 border border-red-200 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <p className="text-xs text-red-800">¿Eliminar este ingreso de la billetera?</p>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50"
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={handleDelete}
                      className="px-2.5 py-1.5 text-xs font-medium text-white bg-red-700 rounded-md hover:bg-red-800 disabled:opacity-50"
                    >
                      Sí, eliminar
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-all active:scale-[0.98]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2.5 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-all active:scale-[0.98] disabled:opacity-50"
            >
              {saving ? 'Guardando...' : editingEntry ? 'Guardar cambios' : 'Agregar dinero'}
            </button>
          </div>
        </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
