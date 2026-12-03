import {
  AlertCircle,
  CalendarClock,
  CheckCircle2,
  Pencil,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { daysUntilDate, formatDateShort, formatMoney, isDateOverdue } from '../lib/formatters';
import { CurrencyCode, Expense } from '../types/obra';

interface ExpenseListProps {
  expenses: Expense[];
  currency: CurrencyCode;
  loading: boolean;
  onEdit: (expense: Expense) => void;
  onMarkPaid: (expense: Expense) => void;
  onRevertToPlanned: (expense: Expense) => void;
  onDelete: (expense: Expense) => void;
  onAddFirst: () => void;
  hasActiveFilters: boolean;
  onResetFilters: () => void;
}

function StatusLabel({ expense }: { expense: Expense }) {
  if (expense.status === 'paid') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 whitespace-nowrap shrink-0">
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
        <span>Pagado</span>
      </span>
    );
  }

  const overdue = isDateOverdue(expense.date);
  const days = daysUntilDate(expense.date);

  if (overdue) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-red-700 whitespace-nowrap shrink-0">
        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
        <span>Vencido</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 whitespace-nowrap shrink-0">
      <CalendarClock className="w-3.5 h-3.5 shrink-0" />
      <span>
        {days === 0 ? 'Vence hoy' : days > 0 && days <= 7 ? `En ${days} d` : 'Por pagar'}
      </span>
    </span>
  );
}

export function ExpenseList({
  expenses,
  currency,
  loading,
  onEdit,
  onMarkPaid,
  onRevertToPlanned,
  onDelete,
  onAddFirst,
  hasActiveFilters,
  onResetFilters,
}: ExpenseListProps) {
  if (loading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="w-full bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 animate-pulse"
          >
            <div className="space-y-2 flex-1">
              <div className="flex items-center gap-3">
                <div className="h-3.5 bg-slate-200 rounded w-20" />
                <div className="h-3.5 bg-slate-100 rounded w-16" />
              </div>
              <div className="h-4 bg-slate-200 rounded w-2/3 max-w-md" />
              <div className="h-3 bg-slate-100 rounded w-1/2 max-w-xs" />
            </div>
            <div className="flex items-center justify-between md:justify-end gap-4">
              <div className="h-5 bg-slate-200 rounded w-28" />
              <div className="h-8 bg-slate-100 rounded w-24" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (expenses.length === 0) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
        className="bg-white border border-slate-200 rounded-xl px-6 py-14 text-center space-y-3"
      >
        <p className="text-base font-semibold text-slate-900">
          {hasActiveFilters
            ? 'No hay gastos que coincidan con estos filtros'
            : 'Todavía no hay gastos registrados en esta obra'}
        </p>
        <p className="text-sm text-slate-500 max-w-md mx-auto">
          {hasActiveFilters
            ? 'Prueba limpiando la búsqueda o cambiando la etapa o rubro seleccionado.'
            : 'Registra tu primera compra realizada o anota un gasto futuro para organizar los próximos pagos.'}
        </p>
        <div className="pt-2">
          {hasActiveFilters ? (
            <button
              type="button"
              onClick={onResetFilters}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 active:scale-[0.98] transition-all"
            >
              Limpiar filtros
            </button>
          ) : (
            <button
              type="button"
              onClick={onAddFirst}
              className="px-4 py-2.5 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg active:scale-[0.98] transition-all"
            >
              Registrar primer gasto
            </button>
          )}
        </div>
      </motion.div>
    );
  }

  return (
    <div className="space-y-3">
      <AnimatePresence initial={false}>
        {expenses.map((expense) => (
          <motion.article
            key={expense.id}
            layout="position"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            whileHover={{ y: -1 }}
            className="w-full bg-white border border-slate-200 hover:border-slate-300 rounded-xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 transition-colors"
          >
          <div className="min-w-0 flex-1 space-y-1.5">
            {/* Top Meta Line: Status & Date */}
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <StatusLabel expense={expense} />
              <span aria-hidden="true" className="text-slate-300">
                ·
              </span>
              <span className="font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                {formatDateShort(expense.date)}
              </span>
            </div>

            {/* Primary Title */}
            <h3 className="text-sm sm:text-base font-semibold text-slate-900 leading-snug">
              {expense.title}
            </h3>

            {/* Stage, Category & Vendor below title */}
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
              <span className="font-medium text-slate-700">{expense.stage}</span>
              <span aria-hidden="true" className="text-slate-300">
                ·
              </span>
              <span className="text-slate-500">{expense.category}</span>
              {expense.vendor ? (
                <>
                  <span aria-hidden="true" className="text-slate-300">
                    ·
                  </span>
                  <span className="text-slate-600">{expense.vendor}</span>
                </>
              ) : null}
            </div>

            {/* Optional Notes */}
            {expense.notes && (
              <p className="text-xs text-slate-500 line-clamp-2">{expense.notes}</p>
            )}
          </div>

          {/* Right / Bottom Amount & Actions */}
          <div className="pt-3 border-t border-slate-100 md:pt-0 md:border-t-0 flex items-center justify-between md:justify-end gap-4 shrink-0">
            <span className="text-base sm:text-lg font-semibold font-mono text-slate-900 tabular-nums whitespace-nowrap">
              {formatMoney(expense.amount, currency)}
            </span>

            <div className="flex items-center gap-1 shrink-0">
              {expense.status === 'planned' ? (
                <button
                  type="button"
                  onClick={() => onMarkPaid(expense)}
                  className="px-3 py-1.5 text-xs font-medium text-emerald-800 bg-emerald-50 hover:bg-emerald-100 rounded-lg active:scale-95 transition-all whitespace-nowrap shrink-0 min-h-[36px]"
                  title="Marcar como pagado"
                >
                  Pagar
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onRevertToPlanned(expense)}
                  className="p-2 text-slate-400 hover:text-amber-700 hover:bg-amber-50 rounded-lg active:scale-95 transition-all min-w-[36px] min-h-[36px] flex items-center justify-center"
                  title="Volver a gasto futuro"
                  aria-label="Volver a gasto futuro"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => onEdit(expense)}
                className="p-2 text-slate-400 hover:text-slate-800 hover:bg-slate-100 rounded-lg active:scale-95 transition-all min-w-[36px] min-h-[36px] flex items-center justify-center"
                title="Editar gasto"
                aria-label="Editar gasto"
              >
                <Pencil className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onDelete(expense)}
                className="p-2 text-slate-400 hover:text-red-700 hover:bg-red-50 rounded-lg active:scale-95 transition-all min-w-[36px] min-h-[36px] flex items-center justify-center"
                title="Eliminar gasto"
                aria-label="Eliminar gasto"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        </motion.article>
      ))}
      </AnimatePresence>
    </div>
  );
}
