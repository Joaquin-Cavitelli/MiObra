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
      <div className="bg-white border border-[#EDF0F1] shadow-[0_4px_16px_rgba(30,50,45,0.035)] rounded-[20px] overflow-hidden">
        <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[#EDF0F1]">
          <div className="p-5 sm:p-6 space-y-1.5">
            <span className="text-[13px] font-medium text-[#747E80]">Total juntado en billetera</span>
            <div className="text-[23px] sm:text-[26px] font-semibold font-mono text-[#202426] tabular-nums">
              {formatMoney(walletTotal, currency)}
            </div>
            <p className="text-xs text-[#A5ADAE]">
              {entries.length} {entries.length === 1 ? 'ingreso registrado' : 'ingresos registrados'}
            </p>
          </div>

          <div className="p-5 sm:p-6 space-y-1.5">
            <span className="text-[13px] font-medium text-[#747E80]">(-) Gastos realizados</span>
            <div className="text-[23px] sm:text-[26px] font-semibold font-mono text-[#202426] tabular-nums">
              {formatMoney(paidTotal, currency)}
            </div>
            <p className="text-xs text-[#A5ADAE]">Descontado automáticamente</p>
          </div>

          <div className="p-5 sm:p-6 space-y-1.5">
            <span className="text-[13px] font-medium text-[#747E80]">(=) Saldo disponible</span>
            <div
              className={`text-[23px] sm:text-[26px] font-semibold font-mono tabular-nums ${
                walletBalance < 0 ? 'text-[#DF7777]' : 'text-[#429D80]'
              }`}
            >
              {formatMoney(walletBalance, currency)}
            </div>
            <p className="text-xs text-[#A5ADAE]">
              {walletBalance < 0
                ? 'Los gastos realizados superan lo ingresado'
                : 'Disponible hoy para la obra'}
            </p>
          </div>
        </div>

        {plannedTotal > 0 && (
          <div className="px-6 py-3.5 bg-[#F8FAFB] border-t border-[#EDF0F1] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <span className="text-[#747E80]">
              Futuros gastos registrados:{' '}
              <strong className="font-mono font-semibold tabular-nums text-[#202426]">
                {formatMoney(plannedTotal, currency)}
              </strong>
            </span>
            {afterPlanned >= 0 ? (
              <span className="font-semibold text-[#287F66] font-mono tabular-nums">
                Cubierto · Sobran {formatMoney(afterPlanned, currency)}
              </span>
            ) : (
              <span className="font-semibold text-[#B9772B] font-mono tabular-nums">
                Faltan juntar {formatMoney(Math.abs(afterPlanned), currency)} para cubrir futuros gastos
              </span>
            )}
          </div>
        )}
      </div>

      {/* Wallet Entries Section */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-1">
          <div>
            <h3 className="text-[17px] font-semibold text-[#202426]">Historial de aportes</h3>
            <p className="text-xs text-[#747E80] mt-0.5">
              Registra cada monto que vas juntando o reservando para la obra.
            </p>
          </div>
          <button
            type="button"
            onClick={onAddEntry}
            className="inline-flex items-center justify-center gap-1.5 px-5 h-[40px] text-[13px] font-semibold text-white bg-[#429D80] hover:bg-[#287F66] rounded-[10px] active:scale-[0.98] transition-all whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" strokeWidth={1.75} />
            <span>Agregar a billetera</span>
          </button>
        </div>

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="w-full bg-white border border-[#EDF0F1] shadow-[0_4px_16px_rgba(30,50,45,0.035)] rounded-[18px] p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 animate-pulse"
              >
                <div className="space-y-2.5 flex-1">
                  <div className="h-5 bg-[#E3F1EC] rounded-full w-20" />
                  <div className="h-4 bg-[#F1F5F7] rounded-[10px] w-2/3 max-w-md" />
                </div>
                <div className="flex items-center justify-between md:justify-end gap-4">
                  <div className="h-5 bg-[#F1F5F7] rounded-[10px] w-28" />
                  <div className="h-8 bg-[#F8FAFB] rounded-[10px] w-20" />
                </div>
              </div>
            ))}
          </div>
        ) : entries.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="bg-white border border-[#EDF0F1] shadow-[0_4px_16px_rgba(30,50,45,0.035)] rounded-[20px] px-6 py-12 text-center space-y-3"
          >
            <div className="w-11 h-11 rounded-full bg-[#E3F1EC] text-[#429D80] flex items-center justify-center mx-auto">
              <Wallet className="w-5 h-5" strokeWidth={1.75} />
            </div>
            <p className="text-[15px] font-semibold text-[#202426]">
              Todavía no cargaste dinero en la billetera
            </p>
            <p className="text-xs text-[#747E80] max-w-sm mx-auto">
              Agrega lo que tienes ahorrado o vayas juntando para la obra. Los gastos realizados se
              descontarán automáticamente.
            </p>
            <div className="pt-1">
              <button
                type="button"
                onClick={onAddEntry}
                className="px-5 h-[40px] text-[13px] font-semibold text-white bg-[#429D80] hover:bg-[#287F66] rounded-[10px] active:scale-[0.98] transition-all"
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
                  transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                  whileHover={{ y: -1 }}
                  className="w-full bg-white border border-[#EDF0F1] shadow-[0_4px_16px_rgba(30,50,45,0.035)] hover:shadow-[0_8px_24px_rgba(30,50,45,0.06)] rounded-[18px] p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 transition-shadow"
                >
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex items-center gap-2.5 text-xs">
                      <span className="px-2.5 py-0.5 rounded-full bg-[#E3F1EC] text-[#287F66] text-[11px] font-medium whitespace-nowrap">
                        Ingreso
                      </span>
                      <span className="font-mono text-[#A5ADAE] tabular-nums whitespace-nowrap">
                        {formatDateShort(entry.date)}
                      </span>
                    </div>

                    <h4 className="text-[14px] sm:text-[15px] font-medium text-[#202426] leading-snug">
                      {entry.title}
                    </h4>

                    {entry.notes && (
                      <p className="text-xs text-[#747E80] line-clamp-2">{entry.notes}</p>
                    )}
                  </div>

                  <div className="pt-3 border-t border-[#EDF0F1] md:pt-0 md:border-t-0 flex items-center justify-between md:justify-end gap-4 shrink-0">
                    <span className="text-[16px] sm:text-[17px] font-semibold font-mono text-[#43A982] tabular-nums whitespace-nowrap">
                      +{formatMoney(entry.amount, currency)}
                    </span>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onEditEntry(entry)}
                        className="w-8 h-8 text-[#747E80] hover:text-[#202426] bg-[#F8FAFB] hover:bg-[#EDF0F1] rounded-[10px] active:scale-95 transition-all flex items-center justify-center"
                        aria-label="Editar ingreso"
                        title="Editar ingreso"
                      >
                        <Pencil className="w-4 h-4" strokeWidth={1.75} />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteEntry(entry)}
                        className="w-8 h-8 text-[#747E80] hover:text-[#B64545] bg-[#F8FAFB] hover:bg-[#DF7777]/15 rounded-[10px] active:scale-95 transition-all flex items-center justify-center"
                        aria-label="Eliminar ingreso"
                        title="Eliminar ingreso"
                      >
                        <Trash2 className="w-4 h-4" strokeWidth={1.75} />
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
