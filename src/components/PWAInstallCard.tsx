import { useState } from 'react';
import { CheckCircle2, Share, Smartphone, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallCard() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const [installing, setInstalling] = useState(false);

  const handleInstallClick = async () => {
    if (isInstallable) {
      setInstalling(true);
      try {
        await install();
      } finally {
        setInstalling(false);
      }
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <div className="bg-white border border-[#EDF0F1] shadow-[0_4px_16px_rgba(30,50,45,0.035)] rounded-[18px] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3.5 min-w-0">
          <img
            src="/icon.svg"
            alt="Logo de ObraControl"
            className="w-11 h-11 rounded-[12px] shrink-0 border border-[#EDF0F1]"
          />
          <div className="min-w-0">
            <h3 className="text-[14px] font-semibold text-[#202426]">
              Instalar aplicación en el dispositivo
            </h3>
            <p className="text-xs text-[#747E80] mt-0.5">
              {isInstalled
                ? 'ObraControl ya está instalada y ejecutándose como aplicación independiente.'
                : 'Agrega ObraControl a tu pantalla de inicio o escritorio para abrirla directo con su ícono.'}
            </p>
          </div>
        </div>

        {isInstalled ? (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 text-[11px] font-medium text-[#287F66] bg-[#E3F1EC] rounded-full whitespace-nowrap shrink-0">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
            <span>Instalada</span>
          </span>
        ) : (
          <button
            type="button"
            disabled={installing}
            onClick={handleInstallClick}
            className="inline-flex items-center justify-center gap-2 px-5 h-[40px] text-[13px] font-semibold text-white bg-[#429D80] hover:bg-[#287F66] rounded-[10px] active:scale-[0.98] transition-all disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <Smartphone className="w-4 h-4" strokeWidth={1.75} />
            <span>{installing ? 'Instalando...' : 'Instalar app'}</span>
          </button>
        )}
      </div>

      <AnimatePresence>
        {showGuide && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowGuide(false);
            }}
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#202426]/30 backdrop-blur-[2px] p-0 sm:p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="pwa-guide-title"
          >
            <motion.div
              initial={{ opacity: 0, y: 16, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.98 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="bg-white w-full sm:max-w-md rounded-t-[24px] sm:rounded-[24px] border border-[#EDF0F1] shadow-[0_8px_24px_rgba(0,0,0,0.08)] overflow-hidden"
            >
              <div className="flex items-center justify-between px-6 py-4 border-b border-[#EDF0F1]">
                <div className="flex items-center gap-2.5">
                  <img
                    src="/icon.svg"
                    alt="ObraControl"
                    className="w-7 h-7 rounded-[8px] shrink-0"
                  />
                  <h3 id="pwa-guide-title" className="text-base font-semibold text-[#202426]">
                    {isIOS ? 'Instalar en iPhone / iPad' : 'Instalar ObraControl'}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  aria-label="Cerrar"
                  className="w-8 h-8 -mr-1 text-[#747E80] hover:text-[#202426] bg-[#F8FAFB] hover:bg-[#EDF0F1] rounded-[10px] flex items-center justify-center transition-colors"
                >
                  <X className="w-4 h-4" strokeWidth={1.75} />
                </button>
              </div>

              <div className="p-6 space-y-4">
                {isIOS ? (
                  <ol className="space-y-3 text-[13px] text-[#747E80]">
                    <li className="flex items-start gap-2.5">
                      <span className="w-6 h-6 rounded-full bg-[#E3F1EC] text-[#287F66] text-xs font-semibold flex items-center justify-center shrink-0">
                        1
                      </span>
                      <span>
                        Toca el botón{' '}
                        <strong className="inline-flex items-center gap-1 text-[#202426] font-semibold">
                          Compartir <Share className="w-3.5 h-3.5" strokeWidth={1.75} />
                        </strong>{' '}
                        en la barra de Safari.
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="w-6 h-6 rounded-full bg-[#E3F1EC] text-[#287F66] text-xs font-semibold flex items-center justify-center shrink-0">
                        2
                      </span>
                      <span>
                        Desliza hacia abajo y elige{' '}
                        <strong className="text-[#202426] font-semibold">Agregar a inicio</strong>.
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="w-6 h-6 rounded-full bg-[#E3F1EC] text-[#287F66] text-xs font-semibold flex items-center justify-center shrink-0">
                        3
                      </span>
                      <span>
                        Confirma tocando <strong className="text-[#202426] font-semibold">Agregar</strong>. La
                        app aparecerá con su logo en tu pantalla de inicio.
                      </span>
                    </li>
                  </ol>
                ) : (
                  <ol className="space-y-3 text-[13px] text-[#747E80]">
                    <li className="flex items-start gap-2.5">
                      <span className="w-6 h-6 rounded-full bg-[#E3F1EC] text-[#287F66] text-xs font-semibold flex items-center justify-center shrink-0">
                        1
                      </span>
                      <span>
                        Abre la aplicación en una pestaña directa del navegador (Chrome, Edge o
                        Android) si estás viéndola dentro de una vista previa embebida.
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="w-6 h-6 rounded-full bg-[#E3F1EC] text-[#287F66] text-xs font-semibold flex items-center justify-center shrink-0">
                        2
                      </span>
                      <span>
                        Toca el ícono de <strong className="text-[#202426] font-semibold">Instalar</strong> en la
                        barra de direcciones o abre el menú del navegador y selecciona{' '}
                        <strong className="text-[#202426] font-semibold">Instalar ObraControl</strong>.
                      </span>
                    </li>
                  </ol>
                )}

                <div className="pt-2 flex justify-end">
                  <button
                    type="button"
                    onClick={() => setShowGuide(false)}
                    className="px-5 h-10 text-[13px] font-semibold text-white bg-[#429D80] hover:bg-[#287F66] rounded-[10px] active:scale-[0.98] transition-all"
                  >
                    Entendido
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
