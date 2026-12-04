import { motion } from 'motion/react';
import { formatMoney } from '../lib/formatters';
import { CurrencyCode, Expense } from '../types/obra';

interface CategorySummaryProps {
  expenses: Expense[];
  categories: string[];
  stages: string[];
  currency: CurrencyCode;
  totalBudget: number;
  onSelectCategory: (category: string) => void;
  onSelectStage: (stage: string) => void;
}

interface BreakdownPanelProps {
  title: string;
  subtitle: string;
  labels: string[];
  expenses: Expense[];
  field: 'category' | 'stage';
  currency: CurrencyCode;
  totalBudget: number;
  preserveOrder?: boolean;
  onSelect: (value: string) => void;
}

function BreakdownPanel({
  title,
  subtitle,
  labels,
  expenses,
  field,
  currency,
  totalBudget,
  preserveOrder = false,
  onSelect,
}: BreakdownPanelProps) {
  // Include any legacy labels present on expenses even if removed from config
  const allLabels = [...labels];
  for (const exp of expenses) {
    const val = exp[field];
    if (val && !allLabels.includes(val)) {
      allLabels.push(val);
    }
  }

  const rows = allLabels.map((label) => {
    const items = expenses.filter((e) => e[field] === label);
    const paid = items
      .filter((e) => e.status === 'paid')
      .reduce((acc, e) => acc + e.amount, 0);
    const planned = items
      .filter((e) => e.status === 'planned')
      .reduce((acc, e) => acc + e.amount, 0);
    const total = paid + planned;
    return {
      label,
      count: items.length,
      paid,
      planned,
      total,
    };
  });

  if (!preserveOrder) {
    rows.sort((a, b) => b.total - a.total);
  }

  const grandTotal = rows.reduce((acc, r) => acc + r.total, 0);
  const maxTotal = Math.max(...rows.map((r) => r.total), 1);

  return (
    <section className="space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 px-1">
        <div>
          <h3 className="text-base font-semibold text-[#171717]">{title}</h3>
          <p className="text-xs text-[#777777] mt-0.5">{subtitle}</p>
        </div>
        <div className="flex items-center gap-4 text-xs text-[#777777] shrink-0">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#118653] inline-block" />
            Pagado
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400 inline-block" />
            Futuro
          </span>
        </div>
      </div>

      <div className="space-y-3">
        {rows.map((row) => {
          const paidWidth = maxTotal > 0 ? (row.paid / maxTotal) * 100 : 0;
          const plannedWidth = maxTotal > 0 ? (row.planned / maxTotal) * 100 : 0;
          const shareOfTotal = grandTotal > 0 ? Math.round((row.total / grandTotal) * 100) : 0;
          const shareOfBudget = totalBudget > 0 ? Math.round((row.total / totalBudget) * 100) : null;

          return (
            <motion.button
              key={row.label}
              type="button"
              onClick={() => onSelect(row.label)}
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.995 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="w-full text-left bg-white border border-[#EEEEEE] shadow-[0_2px_12px_rgba(0,0,0,0.025)] hover:shadow-[0_4px_16px_rgba(0,0,0,0.04)] rounded-[20px] p-4 sm:p-5 transition-shadow block space-y-3"
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5">
                <div className="min-w-0 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                  <span className="text-[15px] sm:text-base font-medium text-[#171717]">
                    {row.label}
                  </span>
                  <span aria-hidden="true" className="text-[#D4D4D4] text-xs">
                    ·
                  </span>
                  <span className="text-xs text-[#A0A0A0] font-mono tabular-nums">
                    {row.count} {row.count === 1 ? 'registro' : 'registros'}
                  </span>
                </div>

                <div className="flex items-center text-sm sm:text-base font-mono tabular-nums">
                  <span className="font-medium text-[#171717]">
                    {formatMoney(row.total, currency)}{' '}
                    <span className="text-xs sm:text-sm font-normal text-[#777777]">
                      ({shareOfTotal}%)
                    </span>
                  </span>
                </div>
              </div>

              <div className="h-2 w-full bg-[#F2F2F2] rounded-full overflow-hidden flex">
                {paidWidth > 0 && (
                  <div
                    className="h-full bg-[#118653] transition-all duration-300 ease-out"
                    style={{ width: `${paidWidth}%` }}
                  />
                )}
                {plannedWidth > 0 && (
                  <div
                    className="h-full bg-amber-400 transition-all duration-300 ease-out"
                    style={{ width: `${plannedWidth}%` }}
                  />
                )}
              </div>

              {shareOfBudget !== null && row.total > 0 && (
                <p className="text-xs text-[#A0A0A0] font-mono tabular-nums">
                  Representa el {shareOfBudget}% del presupuesto total de la obra
                </p>
              )}
            </motion.button>
          );
        })}
      </div>
    </section>
  );
}

export function CategorySummary({
  expenses,
  categories,
  stages,
  currency,
  totalBudget,
  onSelectCategory,
  onSelectStage,
}: CategorySummaryProps) {
  return (
    <div className="space-y-8">
      <BreakdownPanel
        title="Distribución por etapa de obra"
        subtitle="Gastos realizados y futuros organizados según el avance constructivo. Haz clic en una etapa para ver sus gastos."
        labels={stages}
        expenses={expenses}
        field="stage"
        currency={currency}
        totalBudget={totalBudget}
        preserveOrder={true}
        onSelect={onSelectStage}
      />

      <BreakdownPanel
        title="Distribución por rubro"
        subtitle="Haz clic en cualquier rubro para filtrar el detalle de gastos."
        labels={categories}
        expenses={expenses}
        field="category"
        currency={currency}
        totalBudget={totalBudget}
        preserveOrder={false}
        onSelect={onSelectCategory}
      />
    </div>
  );
}
