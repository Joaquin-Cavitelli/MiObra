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
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3.5 min-w-0">
          <img
            src="/icon.svg"
            alt="Logo de ObraControl"
            className="w-10 h-10 rounded-lg shrink-0 border border-slate-200"
          />
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-slate-900">
              Instalar aplicación en el dispositivo
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {isInstalled
                ? 'ObraControl ya está instalada y ejecutándose como aplicación independiente.'
                : 'Agrega ObraControl a tu pantalla de inicio o escritorio para abrirla directo con su ícono.'}
            </p>
          </div>
        </div>

        {isInstalled ? (
          <span className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg whitespace-nowrap shrink-0">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>Instalada</span>
          </span>
        ) : (
          <button
            type="button"
            disabled={installing}
            onClick={handleInstallClick}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg active:scale-[0.98] transition-all disabled:opacity-50 whitespace-nowrap shrink-0 min-h-[40px]"
          >
            <Smartphone className="w-4 h-4" />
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
            transition={{ duration: 0.16 }}
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowGuide(false);
            }}
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/40 backdrop-blur-[2px] p-0 sm:p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="pwa-guide-title"
          >
            <motion.div
              initial={{ opacity: 0, y: 16, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.98 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="bg-white w-full sm:max-w-md rounded-t-2xl sm:rounded-xl border border-slate-200 shadow-xl overflow-hidden"
            >
              <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
                <div className="flex items-center gap-2.5">
                  <img
                    src="/icon.svg"
                    alt="ObraControl"
                    className="w-7 h-7 rounded-md shrink-0"
                  />
                  <h3 id="pwa-guide-title" className="text-base font-semibold text-slate-900">
                    {isIOS ? 'Instalar en iPhone / iPad' : 'Instalar ObraControl'}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  aria-label="Cerrar"
                  className="p-2 -mr-2 text-slate-400 hover:text-slate-700 rounded-lg transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-6 space-y-4">
                {isIOS ? (
                  <ol className="space-y-3 text-sm text-slate-700">
                    <li className="flex items-start gap-2.5">
                      <span className="w-5 h-5 rounded-full bg-slate-100 text-slate-900 text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5">
                        1
                      </span>
                      <span>
                        Toca el botón{' '}
                        <strong className="inline-flex items-center gap-1 text-slate-900">
                          Compartir <Share className="w-3.5 h-3.5" />
                        </strong>{' '}
                        en la barra de Safari.
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="w-5 h-5 rounded-full bg-slate-100 text-slate-900 text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5">
                        2
                      </span>
                      <span>
                        Desliza hacia abajo y elige{' '}
                        <strong className="text-slate-900">Agregar a inicio</strong>.
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="w-5 h-5 rounded-full bg-slate-100 text-slate-900 text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5">
                        3
                      </span>
                      <span>
                        Confirma tocando <strong className="text-slate-900">Agregar</strong>. La
                        app aparecerá con su logo en tu pantalla de inicio.
                      </span>
                    </li>
                  </ol>
                ) : (
                  <ol className="space-y-3 text-sm text-slate-700">
                    <li className="flex items-start gap-2.5">
                      <span className="w-5 h-5 rounded-full bg-slate-100 text-slate-900 text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5">
                        1
                      </span>
                      <span>
                        Abre la aplicación en una pestaña directa del navegador (Chrome, Edge o
                        Android) si estás viéndola dentro de una vista previa embebida.
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="w-5 h-5 rounded-full bg-slate-100 text-slate-900 text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5">
                        2
                      </span>
                      <span>
                        Toca el ícono de <strong className="text-slate-900">Instalar</strong> en la
                        barra de direcciones o abre el menú del navegador y selecciona{' '}
                        <strong className="text-slate-900">Instalar ObraControl</strong>.
                      </span>
                    </li>
                  </ol>
                )}

                <div className="pt-2 flex justify-end">
                  <button
                    type="button"
                    onClick={() => setShowGuide(false)}
                    className="px-4 py-2 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg active:scale-[0.98] transition-all"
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
