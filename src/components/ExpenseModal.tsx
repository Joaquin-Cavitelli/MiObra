import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  Trash2,
  X,
} from 'lucide-react';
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

type ModalStep = 1 | 2 | 3;

const STEPS: { id: ModalStep; label: string; shortLabel: string }[] = [
  { id: 1, label: 'Concepto e importe', shortLabel: 'Concepto' },
  { id: 2, label: 'Estado y fecha', shortLabel: 'Fecha' },
  { id: 3, label: 'Detalle de obra', shortLabel: 'Detalle' },
];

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

  const titleInputRef = useRef<HTMLInputElement>(null);
  const [step, setStep] = useState<ModalStep>(1);
  const [direction, setDirection] = useState<1 | -1>(1);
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
        setCategory(
          defaultCategory && safeCategories.includes(defaultCategory)
            ? defaultCategory
            : safeCategories[0],
        );
        setStage(
          defaultStage && safeStages.includes(defaultStage) ? defaultStage : safeStages[0],
        );
        setDate(getTodayIso());
        setVendor('');
        setNotes('');
      }
      setStep(1);
      setDirection(1);
      setConfirmDelete(false);
      setError(null);

      // Focus only on desktop pointers to avoid triggering mobile virtual keyboard / zoom on open
      const isDesktop =
        typeof window !== 'undefined' &&
        window.matchMedia('(min-width: 640px) and (pointer: fine)').matches;
      if (isDesktop) {
        setTimeout(() => titleInputRef.current?.focus(), 60);
      }
    }
  }, [open, editingExpense, defaultStatus, defaultCategory, defaultStage, safeCategories, safeStages]);

  const categoryOptions = safeCategories.includes(category)
    ? safeCategories
    : [category, ...safeCategories];
  const stageOptions = safeStages.includes(stage) ? safeStages : [stage, ...safeStages];

  const validateStep1 = (): boolean => {
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError('Describe brevemente el concepto del gasto.');
      return false;
    }
    const parsedAmount = Number(amount.replace(',', '.'));
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setError('Ingresa un importe válido mayor a cero.');
      return false;
    }
    return true;
  };

  const validateStep2 = (): boolean => {
    if (!VALIDATION_LIMITS.DATE_REGEX.test(date)) {
      setError('Selecciona una fecha válida.');
      return false;
    }
    return true;
  };

  const goToStep = (target: ModalStep) => {
    if (target === step) return;
    setError(null);
    if (target > step) {
      if (step === 1 && !validateStep1()) return;
      if (target === 3 && !validateStep2()) return;
      setDirection(1);
    } else {
      setDirection(-1);
    }
    setStep(target);
  };

  const handleNextStep = () => {
    setError(null);
    if (step === 1) {
      if (!validateStep1()) return;
      setDirection(1);
      setStep(2);
      return;
    }
    if (step === 2) {
      if (!validateStep2()) return;
      setDirection(1);
      setStep(3);
    }
  };

  const handlePrevStep = () => {
    setError(null);
    if (step === 2) {
      setDirection(-1);
      setStep(1);
    } else if (step === 3) {
      setDirection(-1);
      setStep(2);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (step < 3) {
      handleNextStep();
    }
  };

  const handleConfirmSave = async () => {
    if (step !== 3 || saving) return;

    setError(null);
    if (!validateStep1()) {
      setDirection(-1);
      setStep(1);
      return;
    }
    if (!validateStep2()) {
      setDirection(-1);
      setStep(2);
      return;
    }

    const trimmedTitle = title.trim();
    const parsedAmount = Number(amount.replace(',', '.'));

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
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#171717]/35 backdrop-blur-[2px] p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="expense-modal-title"
        >
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.98 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="bg-white w-full sm:max-w-lg max-h-[90dvh] flex flex-col rounded-t-[24px] sm:rounded-[24px] border border-[#EEEEEE] shadow-[0_12px_40px_rgba(0,0,0,0.08)] overflow-hidden"
          >
            {/* Mobile Sheet Handle */}
            <div className="sm:hidden flex justify-center pt-2.5 pb-1 shrink-0" aria-hidden="true">
              <div className="w-10 h-1 rounded-full bg-[#E2E2E2]" />
            </div>

            {/* Header + Step Progress */}
            <div className="border-b border-[#EEEEEE] shrink-0">
              <div className="flex items-center justify-between px-5 sm:px-6 pt-2.5 sm:pt-4 pb-3">
                <div>
                  <h2 id="expense-modal-title" className="text-base font-semibold text-[#171717]">
                    {editingExpense ? 'Editar gasto' : 'Registrar gasto'}
                  </h2>
                  <p className="text-xs text-[#777777] mt-0.5">
                    Paso {step} de 3 · {STEPS[step - 1].label}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Cerrar"
                  className="w-9 h-9 text-[#777777] hover:text-[#171717] bg-[#F7F7F7] hover:bg-[#EEEEEE] rounded-full transition-colors flex items-center justify-center shrink-0"
                >
                  <X className="w-4 h-4" strokeWidth={1.75} />
                </button>
              </div>

              {/* Clickable Step Tabs */}
              <div className="grid grid-cols-3 px-5 sm:px-6 pb-3.5 gap-2.5">
                {STEPS.map((s) => {
                  const isCurrent = step === s.id;
                  const isCompleted = step > s.id;
                  const canJump = Boolean(editingExpense) || s.id <= step;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      disabled={!canJump}
                      onClick={() => canJump && goToStep(s.id)}
                      className={`text-left space-y-1.5 group ${
                        canJump ? 'cursor-pointer' : 'cursor-default'
                      }`}
                    >
                      <div className="h-1.5 w-full rounded-full bg-[#F2F2F2] overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ease-out ${
                            isCurrent || isCompleted ? 'bg-[#118653] w-full' : 'w-0'
                          }`}
                        />
                      </div>
                      <span
                        className={`block text-[11px] font-medium truncate transition-colors ${
                          isCurrent
                            ? 'text-[#118653] font-semibold'
                            : isCompleted
                              ? 'text-[#171717] group-hover:text-[#087448]'
                              : 'text-[#A0A0A0]'
                        }`}
                      >
                        <span className="sm:hidden">
                          {s.id}. {s.shortLabel}
                        </span>
                        <span className="hidden sm:inline">
                          {s.id}. {s.label}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <form onSubmit={handleFormSubmit} noValidate className="flex-1 flex flex-col overflow-hidden">
              <div className="px-5 py-5 sm:p-6 overflow-y-auto overflow-x-hidden flex-1 space-y-4">
                <AnimatePresence>
                  {error && (
                    <motion.div
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.15 }}
                      className="p-3 bg-red-50 border border-red-200 rounded-[14px] text-xs text-red-700"
                    >
                      {error}
                    </motion.div>
                  )}
                </AnimatePresence>

                <AnimatePresence mode="wait" initial={false} custom={direction}>
                  {step === 1 && (
                    <motion.div
                      key="step-1"
                      custom={direction}
                      initial={{ opacity: 0, x: direction * 18 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: direction * -18 }}
                      transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                      className="space-y-4"
                    >
                      <div className="space-y-1.5">
                        <label
                          htmlFor="expense-title"
                          className="block text-xs font-medium text-[#777777]"
                        >
                          Nombre o concepto del gasto
                        </label>
                        <input
                          ref={titleInputRef}
                          id="expense-title"
                          type="text"
                          required
                          maxLength={VALIDATION_LIMITS.EXPENSE_TITLE_MAX}
                          value={title}
                          onChange={(e) => setTitle(e.target.value)}
                          placeholder="Ej: 30 bolsas de cemento"
                          className="w-full px-3.5 py-2.5 min-h-[46px] text-base sm:text-sm bg-[#F7F7F7] border border-[#EEEEEE] rounded-[14px] focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#118653]/15 focus:border-[#118653]"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label
                          htmlFor="expense-amount"
                          className="block text-xs font-medium text-[#777777]"
                        >
                          Importe ({currency})
                        </label>
                        <input
                          id="expense-amount"
                          type="number"
                          inputMode="decimal"
                          required
                          min="0.01"
                          step="any"
                          value={amount}
                          onChange={(e) => setAmount(e.target.value)}
                          placeholder="0.00"
                          className="w-full px-3.5 py-2.5 min-h-[46px] text-base font-medium font-mono tabular-nums bg-[#F7F7F7] border border-[#EEEEEE] rounded-[14px] focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#118653]/15 focus:border-[#118653]"
                        />
                      </div>
                    </motion.div>
                  )}

                  {step === 2 && (
                    <motion.div
                      key="step-2"
                      custom={direction}
                      initial={{ opacity: 0, x: direction * 18 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: direction * -18 }}
                      transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                      className="space-y-4"
                    >
                      <div className="space-y-1.5">
                        <span className="block text-xs font-medium text-[#777777]">
                          ¿Es un gasto realizado o futuro?
                        </span>
                        <div className="grid grid-cols-2 gap-1 p-1 bg-[#F2F2F2] rounded-full">
                          <button
                            type="button"
                            onClick={() => setStatus('paid')}
                            className={`relative flex items-center justify-center gap-1.5 py-2.5 px-2.5 text-xs sm:text-sm font-medium rounded-full transition-colors min-h-[42px] ${
                              status === 'paid'
                                ? 'text-[#087448]'
                                : 'text-[#777777] hover:text-[#171717]'
                            }`}
                          >
                            {status === 'paid' && (
                              <motion.span
                                layoutId="expense-status-bg"
                                transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                                className="absolute inset-0 bg-white rounded-full shadow-[0_2px_6px_rgba(0,0,0,0.04)]"
                              />
                            )}
                            <CheckCircle2 className="w-4 h-4 shrink-0 relative z-10" strokeWidth={1.75} />
                            <span className="whitespace-nowrap relative z-10">Gasto realizado</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setStatus('planned')}
                            className={`relative flex items-center justify-center gap-1.5 py-2.5 px-2.5 text-xs sm:text-sm font-medium rounded-full transition-colors min-h-[42px] ${
                              status === 'planned'
                                ? 'text-amber-700'
                                : 'text-[#777777] hover:text-[#171717]'
                            }`}
                          >
                            {status === 'planned' && (
                              <motion.span
                                layoutId="expense-status-bg"
                                transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                                className="absolute inset-0 bg-white rounded-full shadow-[0_2px_6px_rgba(0,0,0,0.04)]"
                              />
                            )}
                            <CalendarClock className="w-4 h-4 shrink-0 relative z-10" strokeWidth={1.75} />
                            <span className="whitespace-nowrap relative z-10">Gasto futuro</span>
                          </button>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <label
                          htmlFor="expense-date"
                          className="block text-xs font-medium text-[#777777]"
                        >
                          {status === 'paid' ? 'Fecha de pago' : 'Fecha estimada / vencimiento'}
                        </label>
                        <input
                          id="expense-date"
                          type="date"
                          required
                          value={date}
                          onChange={(e) => setDate(e.target.value)}
                          className="w-full px-3.5 py-2.5 min-h-[46px] text-base sm:text-sm font-mono tabular-nums bg-[#F7F7F7] border border-[#EEEEEE] rounded-[14px] focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#118653]/15 focus:border-[#118653]"
                        />
                      </div>
                    </motion.div>
                  )}

                  {step === 3 && (
                    <motion.div
                      key="step-3"
                      custom={direction}
                      initial={{ opacity: 0, x: direction * 18 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: direction * -18 }}
                      transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                      className="space-y-4"
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <label
                            htmlFor="expense-stage"
                            className="block text-xs font-medium text-[#777777]"
                          >
                            Etapa de obra
                          </label>
                          <div className="relative">
                            <select
                              id="expense-stage"
                              value={stage}
                              onChange={(e) => setStage(e.target.value)}
                              className="w-full appearance-none pl-3.5 pr-9 py-2.5 min-h-[46px] text-base sm:text-sm bg-[#F7F7F7] border border-[#EEEEEE] rounded-[14px] focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#118653]/15 focus:border-[#118653]"
                            >
                              {stageOptions.map((st) => (
                                <option key={st} value={st}>
                                  {st}
                                </option>
                              ))}
                            </select>
                            <ChevronDown className="w-4 h-4 text-[#A0A0A0] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <label
                            htmlFor="expense-category"
                            className="block text-xs font-medium text-[#777777]"
                          >
                            Rubro
                          </label>
                          <div className="relative">
                            <select
                              id="expense-category"
                              value={category}
                              onChange={(e) => setCategory(e.target.value)}
                              className="w-full appearance-none pl-3.5 pr-9 py-2.5 min-h-[46px] text-base sm:text-sm bg-[#F7F7F7] border border-[#EEEEEE] rounded-[14px] focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#118653]/15 focus:border-[#118653]"
                            >
                              {categoryOptions.map((cat) => (
                                <option key={cat} value={cat}>
                                  {cat}
                                </option>
                              ))}
                            </select>
                            <ChevronDown className="w-4 h-4 text-[#A0A0A0] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                          </div>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <label
                          htmlFor="expense-vendor"
                          className="block text-xs font-medium text-[#777777]"
                        >
                          Proveedor o contratista{' '}
                          <span className="text-[#A0A0A0] font-normal">(opcional)</span>
                        </label>
                        <input
                          id="expense-vendor"
                          type="text"
                          maxLength={VALIDATION_LIMITS.EXPENSE_VENDOR_MAX}
                          value={vendor}
                          onChange={(e) => setVendor(e.target.value)}
                          placeholder="Ej: Corralón Sur, Cuadrilla García"
                          className="w-full px-3.5 py-2.5 min-h-[46px] text-base sm:text-sm bg-[#F7F7F7] border border-[#EEEEEE] rounded-[14px] focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#118653]/15 focus:border-[#118653]"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label
                          htmlFor="expense-notes"
                          className="block text-xs font-medium text-[#777777]"
                        >
                          Notas o comprobante{' '}
                          <span className="text-[#A0A0A0] font-normal">(opcional)</span>
                        </label>
                        <textarea
                          id="expense-notes"
                          rows={2}
                          maxLength={VALIDATION_LIMITS.EXPENSE_NOTES_MAX}
                          value={notes}
                          onChange={(e) => setNotes(e.target.value)}
                          placeholder="N° de factura, remito o aclaraciones..."
                          className="w-full px-3.5 py-2.5 text-base sm:text-sm bg-[#F7F7F7] border border-[#EEEEEE] rounded-[14px] focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#118653]/15 focus:border-[#118653] resize-none"
                        />
                      </div>

                      {editingExpense && onDelete && (
                        <div className="pt-3 border-t border-[#EEEEEE]">
                          {!confirmDelete ? (
                            <button
                              type="button"
                              onClick={() => setConfirmDelete(true)}
                              className="inline-flex items-center gap-1.5 text-xs font-medium text-red-700 hover:text-red-800"
                            >
                              <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                              Eliminar este registro
                            </button>
                          ) : (
                            <div className="p-3.5 bg-red-50 border border-red-200 rounded-[16px] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                              <p className="text-xs text-red-800">
                                ¿Eliminar este gasto definitivamente?
                              </p>
                              <div className="flex items-center gap-2 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => setConfirmDelete(false)}
                                  className="px-3.5 py-1.5 text-xs font-medium text-[#171717] bg-white border border-[#EEEEEE] rounded-full hover:bg-[#F7F7F7]"
                                >
                                  Cancelar
                                </button>
                                <button
                                  type="button"
                                  disabled={saving}
                                  onClick={handleDelete}
                                  className="px-3.5 py-1.5 text-xs font-medium text-white bg-red-600 rounded-full hover:bg-red-700 disabled:opacity-50"
                                >
                                  Sí, eliminar
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Footer Navigation */}
              <div className="px-5 pt-3.5 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-6 sm:py-4 bg-[#F7F7F7] border-t border-[#EEEEEE] flex items-center justify-between gap-3 shrink-0">
                {step === 1 ? (
                  <button
                    type="button"
                    onClick={onClose}
                    className="flex-1 sm:flex-initial px-5 h-[44px] text-sm font-medium text-[#171717] bg-white border border-[#EEEEEE] rounded-full hover:bg-[#EEEEEE] transition-all active:scale-[0.98]"
                  >
                    Cancelar
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handlePrevStep}
                    className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-5 h-[44px] text-sm font-medium text-[#171717] bg-white border border-[#EEEEEE] rounded-full hover:bg-[#EEEEEE] transition-all active:scale-[0.98]"
                  >
                    <ArrowLeft className="w-4 h-4" strokeWidth={1.75} />
                    <span>Atrás</span>
                  </button>
                )}

                {step < 3 ? (
                  <button
                    key="next-step-btn"
                    type="button"
                    onClick={handleNextStep}
                    className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-5 h-[44px] text-sm font-medium text-white bg-[#118653] hover:bg-[#087448] rounded-full shadow-[0_2px_6px_rgba(0,0,0,0.04)] transition-all active:scale-[0.98]"
                  >
                    <span>Siguiente</span>
                    <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
                  </button>
                ) : (
                  <button
                    key="save-expense-btn"
                    type="button"
                    disabled={saving}
                    onClick={handleConfirmSave}
                    className="flex-1 sm:flex-initial px-5 h-[44px] text-sm font-medium text-white bg-[#118653] hover:bg-[#087448] rounded-full shadow-[0_2px_6px_rgba(0,0,0,0.04)] transition-all active:scale-[0.98] disabled:opacity-50"
                  >
                    {saving ? 'Guardando...' : editingExpense ? 'Guardar cambios' : 'Guardar gasto'}
                  </button>
                )}
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}


