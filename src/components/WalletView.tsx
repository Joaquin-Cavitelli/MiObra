import { Pencil, Plus, Trash2, Wallet } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { formatDateShort, formatMoney } from '../lib/formatters';
import { CurrencyCode, WalletEntry } from '../types/obra';

interface WalletViewProps {
  entries: WalletEntry[];
  currency: CurrencyCode;
  loading: boolean;
  walletTotal: number;
  paidTotal: number;
  plannedTotal: number;
  walletBalance: number;
  onAddEntry: () => void;
  onEditEntry: (entry: WalletEntry) => void;
  onDeleteEntry: (entry: WalletEntry) => void;
}

export function WalletView({
  entries,
  currency,
  loading,
  walletTotal,
  paidTotal,
  plannedTotal,
  walletBalance,
  onAddEntry,
  onEditEntry,
  onDeleteEntry,
}: WalletViewProps) {
  const afterPlanned = walletBalance - plannedTotal;

  return (
    <div className="space-y-6">
      {/* Balance Equation Strip */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-slate-200">
          <div className="p-5 space-y-1">
            <span className="text-xs font-medium text-slate-500">Total juntado en billetera</span>
            <div className="text-2xl font-semibold font-mono text-slate-900 tabular-nums">
              {formatMoney(walletTotal, currency)}
            </div>
            <p className="text-xs text-slate-500">
              {entries.length} {entries.length === 1 ? 'ingreso registrado' : 'ingresos registrados'}
            </p>
          </div>

          <div className="p-5 space-y-1">
            <span className="text-xs font-medium text-slate-500">(-) Gastos realizados</span>
            <div className="text-2xl font-semibold font-mono text-slate-900 tabular-nums">
              {formatMoney(paidTotal, currency)}
            </div>
            <p className="text-xs text-slate-500">Descontado automáticamente</p>
          </div>

          <div className="p-5 space-y-1">
            <span className="text-xs font-medium text-slate-500">(=) Saldo disponible</span>
            <div
              className={`text-2xl font-semibold font-mono tabular-nums ${
                walletBalance < 0 ? 'text-red-700' : 'text-emerald-700'
              }`}
            >
              {formatMoney(walletBalance, currency)}
            </div>
            <p className="text-xs text-slate-500">
              {walletBalance < 0
                ? 'Los gastos realizados superan lo ingresado'
                : 'Disponible hoy para la obra'}
            </p>
          </div>
        </div>

        {plannedTotal > 0 && (
          <div className="px-5 py-3 bg-slate-50/70 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <span className="text-slate-600">
              Futuros gastos registrados:{' '}
              <strong className="font-mono tabular-nums text-slate-900">
                {formatMoney(plannedTotal, currency)}
              </strong>
            </span>
            {afterPlanned >= 0 ? (
              <span className="font-medium text-emerald-700 font-mono tabular-nums">
                Cubierto · Sobran {formatMoney(afterPlanned, currency)}
              </span>
            ) : (
              <span className="font-medium text-amber-800 font-mono tabular-nums">
                Faltan juntar {formatMoney(Math.abs(afterPlanned), currency)} para cubrir futuros gastos
              </span>
            )}
          </div>
        )}
      </div>

      {/* Wallet Entries Section */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Historial de aportes</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Registra cada monto que vas juntando o reservando para la obra.
            </p>
          </div>
          <button
            type="button"
            onClick={onAddEntry}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg active:scale-[0.98] transition-all whitespace-nowrap shrink-0 min-h-[40px]"
          >
            <Plus className="w-4 h-4" />
            <span>Agregar a billetera</span>
          </button>
        </div>

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="w-full bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 animate-pulse"
              >
                <div className="space-y-2 flex-1">
                  <div className="h-3.5 bg-slate-100 rounded w-24" />
                  <div className="h-4 bg-slate-200 rounded w-2/3 max-w-md" />
                </div>
                <div className="flex items-center justify-between md:justify-end gap-4">
                  <div className="h-5 bg-slate-200 rounded w-28" />
                  <div className="h-8 bg-slate-100 rounded w-20" />
                </div>
              </div>
            ))}
          </div>
        ) : entries.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="bg-white border border-slate-200 rounded-xl px-6 py-12 text-center space-y-3"
          >
            <div className="w-10 h-10 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center mx-auto">
              <Wallet className="w-5 h-5" />
            </div>
            <p className="text-sm font-semibold text-slate-900">
              Todavía no cargaste dinero en la billetera
            </p>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Agrega lo que tienes ahorrado o vayas juntando para la obra. Los gastos realizados se
              descontarán automáticamente.
            </p>
            <div className="pt-1">
              <button
                type="button"
                onClick={onAddEntry}
                className="px-4 py-2 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg active:scale-[0.98] transition-all"
              >
                Agregar primer monto
              </button>
            </div>
          </motion.div>
        ) : (
          <div className="space-y-3">
            <AnimatePresence initial={false}>
              {entries.map((entry) => (
                <motion.article
                  key={entry.id}
                  layout="position"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                  whileHover={{ y: -1 }}
                  className="w-full bg-white border border-slate-200 hover:border-slate-300 rounded-xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 transition-colors"
                >
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex items-center gap-2.5 text-xs">
                    <span className="font-medium text-emerald-700 whitespace-nowrap">Ingreso</span>
                    <span aria-hidden="true" className="text-slate-300">
                      ·
                    </span>
                    <span className="font-mono text-slate-500 tabular-nums whitespace-nowrap">
                      {formatDateShort(entry.date)}
                    </span>
                  </div>

                  <h4 className="text-sm sm:text-base font-semibold text-slate-900 leading-snug">
                    {entry.title}
                  </h4>

                  {entry.notes && (
                    <p className="text-xs text-slate-500 line-clamp-2">{entry.notes}</p>
                  )}
                </div>

                <div className="pt-3 border-t border-slate-100 md:pt-0 md:border-t-0 flex items-center justify-between md:justify-end gap-4 shrink-0">
                  <span className="text-base sm:text-lg font-semibold font-mono text-emerald-700 tabular-nums whitespace-nowrap">
                    +{formatMoney(entry.amount, currency)}
                  </span>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => onEditEntry(entry)}
                      className="p-2 text-slate-400 hover:text-slate-800 hover:bg-slate-100 rounded-lg active:scale-95 transition-all min-w-[36px] min-h-[36px] flex items-center justify-center"
                      aria-label="Editar ingreso"
                      title="Editar ingreso"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteEntry(entry)}
                      className="p-2 text-slate-400 hover:text-red-700 hover:bg-red-50 rounded-lg active:scale-95 transition-all min-w-[36px] min-h-[36px] flex items-center justify-center"
                      aria-label="Eliminar ingreso"
                      title="Eliminar ingreso"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </motion.article>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>
    </div>
  );
}
