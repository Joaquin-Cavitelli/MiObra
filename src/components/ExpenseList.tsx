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
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#E3F1EC] text-[#287F66] text-[11px] font-medium whitespace-nowrap shrink-0">
        <CheckCircle2 className="w-3 h-3 shrink-0" strokeWidth={1.75} />
        <span>Pagado</span>
      </span>
    );
  }

  const overdue = isDateOverdue(expense.date);
  const days = daysUntilDate(expense.date);

  if (overdue) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#DF7777]/15 text-[#B64545] text-[11px] font-medium whitespace-nowrap shrink-0">
        <AlertCircle className="w-3 h-3 shrink-0" strokeWidth={1.75} />
        <span>Vencido</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#E6A45B]/15 text-[#B9772B] text-[11px] font-medium whitespace-nowrap shrink-0">
      <CalendarClock className="w-3 h-3 shrink-0" strokeWidth={1.75} />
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
            className="w-full bg-white border border-[#EDF0F1] shadow-[0_4px_16px_rgba(30,50,45,0.035)] rounded-[18px] p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 animate-pulse"
          >
            <div className="space-y-2.5 flex-1">
              <div className="flex items-center gap-3">
                <div className="h-5 bg-[#F1F5F7] rounded-full w-20" />
                <div className="h-3.5 bg-[#F8FAFB] rounded-full w-16" />
              </div>
              <div className="h-4 bg-[#F1F5F7] rounded-[10px] w-2/3 max-w-md" />
              <div className="h-3 bg-[#F8FAFB] rounded-[10px] w-1/2 max-w-xs" />
            </div>
            <div className="flex items-center justify-between md:justify-end gap-4">
              <div className="h-5 bg-[#F1F5F7] rounded-[10px] w-28" />
              <div className="h-8 bg-[#F8FAFB] rounded-[10px] w-24" />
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
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        className="bg-white border border-[#EDF0F1] shadow-[0_4px_16px_rgba(30,50,45,0.035)] rounded-[20px] px-6 py-14 text-center space-y-3"
      >
        <p className="text-[16px] font-semibold text-[#202426]">
          {hasActiveFilters
            ? 'No hay gastos que coincidan con estos filtros'
            : 'Todavía no hay gastos registrados en esta obra'}
        </p>
        <p className="text-[13px] text-[#747E80] max-w-md mx-auto">
          {hasActiveFilters
            ? 'Prueba limpiando la búsqueda o cambiando la etapa o rubro seleccionado.'
            : 'Registra tu primera compra realizada o anota un gasto futuro para organizar los próximos pagos.'}
        </p>
        <div className="pt-2">
          {hasActiveFilters ? (
            <button
              type="button"
              onClick={onResetFilters}
              className="px-5 h-10 text-[13px] font-semibold text-[#202426] bg-[#F8FAFB] border border-[#EDF0F1] hover:bg-[#EDF0F1] rounded-[10px] active:scale-[0.98] transition-all"
            >
              Limpiar filtros
            </button>
          ) : (
            <button
              type="button"
              onClick={onAddFirst}
              className="px-5 h-[40px] text-[13px] font-semibold text-white bg-[#429D80] hover:bg-[#287F66] rounded-[10px] active:scale-[0.98] transition-all"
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
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            whileHover={{ y: -1 }}
            className="w-full bg-white border border-[#EDF0F1] shadow-[0_4px_16px_rgba(30,50,45,0.035)] hover:shadow-[0_8px_24px_rgba(30,50,45,0.06)] rounded-[18px] p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 transition-shadow"
          >
            <div className="min-w-0 flex-1 space-y-1.5">
              {/* Top Meta Line: Status & Date */}
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                <StatusLabel expense={expense} />
                <span className="font-mono text-xs text-[#A5ADAE] tabular-nums whitespace-nowrap">
                  {formatDateShort(expense.date)}
                </span>
              </div>

              {/* Primary Title */}
              <h3 className="text-[14px] sm:text-[15px] font-medium text-[#202426] leading-snug">
                {expense.title}
              </h3>

              {/* Stage, Category & Vendor below title */}
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                <span className="font-medium text-[#202426]">{expense.stage}</span>
                <span aria-hidden="true" className="text-[#CBD2D4]">
                  ·
                </span>
                <span className="text-[#747E80]">{expense.category}</span>
                {expense.vendor ? (
                  <>
                    <span aria-hidden="true" className="text-[#CBD2D4]">
                      ·
                    </span>
                    <span className="text-[#747E80]">{expense.vendor}</span>
                  </>
                ) : null}
              </div>

              {/* Optional Notes */}
              {expense.notes && (
                <p className="text-xs text-[#A5ADAE] line-clamp-2">{expense.notes}</p>
              )}
            </div>

            {/* Right / Bottom Amount & Actions */}
            <div className="pt-3 border-t border-[#EDF0F1] md:pt-0 md:border-t-0 flex items-center justify-between md:justify-end gap-4 shrink-0">
              <span className="text-[16px] sm:text-[17px] font-semibold font-mono text-[#202426] tabular-nums whitespace-nowrap">
                {formatMoney(expense.amount, currency)}
              </span>

              <div className="flex items-center gap-1.5 shrink-0">
                {expense.status === 'planned' ? (
                  <button
                    type="button"
                    onClick={() => onMarkPaid(expense)}
                    className="px-3.5 h-8 text-xs font-semibold text-[#287F66] bg-[#E3F1EC] hover:bg-[#d2e9e0] rounded-[10px] active:scale-95 transition-all whitespace-nowrap shrink-0"
                    title="Marcar como pagado"
                  >
                    Pagar
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onRevertToPlanned(expense)}
                    className="w-8 h-8 text-[#747E80] hover:text-[#B9772B] bg-[#F8FAFB] hover:bg-[#E6A45B]/15 rounded-[10px] active:scale-95 transition-all flex items-center justify-center"
                    title="Volver a gasto futuro"
                    aria-label="Volver a gasto futuro"
                  >
                    <RotateCcw className="w-4 h-4" strokeWidth={1.75} />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onEdit(expense)}
                  className="w-8 h-8 text-[#747E80] hover:text-[#202426] bg-[#F8FAFB] hover:bg-[#EDF0F1] rounded-[10px] active:scale-95 transition-all flex items-center justify-center"
                  title="Editar gasto"
                  aria-label="Editar gasto"
                >
                  <Pencil className="w-4 h-4" strokeWidth={1.75} />
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(expense)}
                  className="w-8 h-8 text-[#747E80] hover:text-[#B64545] bg-[#F8FAFB] hover:bg-[#DF7777]/15 rounded-[10px] active:scale-95 transition-all flex items-center justify-center"
                  title="Eliminar gasto"
                  aria-label="Eliminar gasto"
                >
                  <Trash2 className="w-4 h-4" strokeWidth={1.75} />
                </button>
              </div>
            </div>
          </motion.article>
        ))}
      </AnimatePresence>
    </div>
  );
}
