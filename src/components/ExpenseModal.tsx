import React, { useEffect, useMemo, useState } from 'react';
import { CalendarClock, CheckCircle2, Trash2, X } from 'lucide-react';
import { getTodayIso } from '../lib/formatters';
import {
  CurrencyCode,
  DEFAULT_CATEGORIES,
  DEFAULT_STAGES,
  Expense,
  ExpenseInput,
  ExpenseStatus,
  VALIDATION_LIMITS,
} from '../types/obra';

interface ExpenseModalProps {
  open: boolean;
  currency: CurrencyCode;
  categories: string[];
  stages: string[];
  editingExpense: Expense | null;
  defaultStatus?: ExpenseStatus;
  defaultCategory?: string;
  defaultStage?: string;
  onClose: () => void;
  onSave: (data: ExpenseInput) => Promise<void>;
  onDelete?: (expenseId: string) => Promise<void>;
}

export function ExpenseModal({
  open,
  currency,
  categories,
  stages,
  editingExpense,
  defaultStatus = 'paid',
  defaultCategory,
  defaultStage,
  onClose,
  onSave,
  onDelete,
}: ExpenseModalProps) {
  const safeCategories = useMemo(
    () => (categories.length > 0 ? categories : [...DEFAULT_CATEGORIES]),
    [categories],
  );
  const safeStages = useMemo(
    () => (stages.length > 0 ? stages : [...DEFAULT_STAGES]),
    [stages],
  );

  const [status, setStatus] = useState<ExpenseStatus>(defaultStatus);
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<string>(defaultCategory ?? safeCategories[0]);
  const [stage, setStage] = useState<string>(defaultStage ?? safeStages[0]);
  const [date, setDate] = useState(getTodayIso());
  const [vendor, setVendor] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      if (editingExpense) {
        setStatus(editingExpense.status);
        setTitle(editingExpense.title);
        setAmount(String(editingExpense.amount));
        setCategory(editingExpense.category || safeCategories[0]);
        setStage(editingExpense.stage || safeStages[0]);
        setDate(editingExpense.date);
        setVendor(editingExpense.vendor);
        setNotes(editingExpense.notes);
      } else {
        setStatus(defaultStatus);
        setTitle('');
        setAmount('');
        setCategory(defaultCategory && safeCategories.includes(defaultCategory) ? defaultCategory : safeCategories[0]);
        setStage(defaultStage && safeStages.includes(defaultStage) ? defaultStage : safeStages[0]);
        setDate(getTodayIso());
        setVendor('');
        setNotes('');
      }
      setConfirmDelete(false);
      setError(null);
    }
  }, [open, editingExpense, defaultStatus, defaultCategory, defaultStage, safeCategories, safeStages]);

  if (!open) return null;

  const categoryOptions = safeCategories.includes(category)
    ? safeCategories
    : [category, ...safeCategories];
  const stageOptions = safeStages.includes(stage) ? safeStages : [stage, ...safeStages];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError('Describe brevemente el concepto del gasto.');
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
        category,
        stage,
        status,
        amount: parsedAmount,
        date,
        vendor: vendor.trim(),
        notes: notes.trim(),
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar el registro.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!editingExpense || !onDelete) return;
    setSaving(true);
    setError(null);
    try {
      await onDelete(editingExpense.id);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo eliminar el gasto.');
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/40 backdrop-blur-[2px] p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="expense-modal-title"
    >
      <div className="bg-white w-full sm:max-w-xl max-h-[92vh] flex flex-col rounded-t-2xl sm:rounded-xl border border-slate-200 shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 shrink-0">
          <h2 id="expense-modal-title" className="text-base font-semibold text-slate-900">
            {editingExpense ? 'Editar gasto' : 'Registrar gasto'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="p-2 -mr-2 text-slate-400 hover:text-slate-700 rounded-lg transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700">
              {error}
            </div>
          )}

          <div className="space-y-1.5">
            <span className="block text-sm font-medium text-slate-700">Tipo de registro</span>
            <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => setStatus('paid')}
                className={`flex items-center justify-center gap-2 py-2.5 px-3 text-sm font-medium rounded-md transition-colors min-h-[40px] ${
                  status === 'paid'
                    ? 'bg-white text-emerald-800 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span className="whitespace-nowrap">Gasto realizado</span>
              </button>
              <button
                type="button"
                onClick={() => setStatus('planned')}
                className={`flex items-center justify-center gap-2 py-2.5 px-3 text-sm font-medium rounded-md transition-colors min-h-[40px] ${
                  status === 'planned'
                    ? 'bg-white text-amber-800 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <CalendarClock className="w-4 h-4 shrink-0" />
                <span className="whitespace-nowrap">Gasto futuro</span>
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="expense-title" className="block text-sm font-medium text-slate-700">
              Concepto o detalle
            </label>
            <input
              id="expense-title"
              type="text"
              required
              maxLength={VALIDATION_LIMITS.EXPENSE_TITLE_MAX}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ej: 30 bolsas de cemento, Certificación platea"
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              autoFocus
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="expense-amount" className="block text-sm font-medium text-slate-700">
                Monto ({currency})
              </label>
              <input
                id="expense-amount"
                type="number"
                required
                min="0.01"
                step="any"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="expense-date" className="block text-sm font-medium text-slate-700">
                {status === 'paid' ? 'Fecha de pago' : 'Fecha estimada / vencimiento'}
              </label>
              <input
                id="expense-date"
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="expense-stage" className="block text-sm font-medium text-slate-700">
                Etapa de obra
              </label>
              <select
                id="expense-stage"
                value={stage}
                onChange={(e) => setStage(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              >
                {stageOptions.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="expense-category" className="block text-sm font-medium text-slate-700">
                Rubro
              </label>
              <select
                id="expense-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              >
                {categoryOptions.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="expense-vendor" className="block text-sm font-medium text-slate-700">
              Proveedor o contratista <span className="text-slate-400 font-normal">(opcional)</span>
            </label>
            <input
              id="expense-vendor"
              type="text"
              maxLength={VALIDATION_LIMITS.EXPENSE_VENDOR_MAX}
              value={vendor}
              onChange={(e) => setVendor(e.target.value)}
              placeholder="Ej: Corralón Sur, Cuadrilla García"
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="expense-notes" className="block text-sm font-medium text-slate-700">
              Notas o comprobante <span className="text-slate-400 font-normal">(opcional)</span>
            </label>
            <textarea
              id="expense-notes"
              rows={2}
              maxLength={VALIDATION_LIMITS.EXPENSE_NOTES_MAX}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="N° de factura, remito o aclaraciones..."
              className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 resize-none"
            />
          </div>

          {editingExpense && onDelete && (
            <div className="pt-3 border-t border-slate-200">
              {!confirmDelete ? (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-red-700 hover:text-red-800"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Eliminar este registro
                </button>
              ) : (
                <div className="p-3 bg-red-50 border border-red-200 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <p className="text-xs text-red-800">¿Eliminar este gasto definitivamente?</p>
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
              className="px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2.5 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors disabled:opacity-50"
            >
              {saving ? 'Guardando...' : editingExpense ? 'Guardar cambios' : 'Guardar gasto'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
