import { Building2, CalendarClock, CheckCircle2, Layers, ShieldCheck } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

export function LoginView() {
  const { signInWithGoogle, authError } = useAuth();

  return (
    <div className="min-h-screen bg-[#F8F9FA] flex flex-col justify-between">
      <header className="w-full max-w-6xl mx-auto px-6 py-5 flex items-center justify-between border-b border-slate-200/80">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-slate-900 text-white flex items-center justify-center">
            <Building2 className="w-4 h-4" />
          </div>
          <span className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap">
            ObraControl
          </span>
        </div>
        <button
          type="button"
          onClick={signInWithGoogle}
          className="px-4 py-2 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          Iniciar sesión
        </button>
      </header>

      <main className="flex-1 flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          <div className="lg:col-span-7 space-y-6">
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 leading-tight [text-wrap:balance]">
              Control simple de los gastos realizados y futuros pagos de tu obra.
            </h1>
            <p className="text-base text-slate-600 leading-relaxed max-w-xl">
              Registra compras de materiales, mano de obra y compromisos pendientes en un solo
              tablero. Consulta tu presupuesto disponible desde el escritorio o desde el celular en
              la obra.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 pt-2 border-t border-slate-200">
              <div className="space-y-1.5 pt-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>Gastos realizados</span>
                </div>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Lleva el historial de pagos por rubro, proveedor y medio de pago.
                </p>
              </div>
              <div className="space-y-1.5 pt-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <CalendarClock className="w-4 h-4 text-amber-700 shrink-0" />
                  <span>Futuros gastos</span>
                </div>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Anticipa vencimientos y pasa un gasto a pagado con un solo clic.
                </p>
              </div>
              <div className="space-y-1.5 pt-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <Layers className="w-4 h-4 text-blue-700 shrink-0" />
                  <span>Resumen por rubro</span>
                </div>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Visualiza cuánto representa cada etapa respecto a tu presupuesto total.
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
              <div className="space-y-2">
                <h2 className="text-xl font-semibold text-slate-900">Accede a tu cuaderno de obra</h2>
                <p className="text-sm text-slate-500">
                  Tus registros se guardan de forma privada en tu cuenta y se sincronizan en tiempo
                  real entre tu computadora y tu teléfono.
                </p>
              </div>

              {authError && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700">
                  {authError}
                </div>
              )}

              <button
                type="button"
                onClick={signInWithGoogle}
                className="w-full inline-flex items-center justify-center gap-3 px-4 py-3 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors min-h-[44px]"
              >
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="currentColor"
                    d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27c3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10c5.35 0 9.25-3.67 9.25-9.09c0-1.15-.15-1.81-.15-1.81Z"
                  />
                </svg>
                Continuar con Google
              </button>

              <div className="flex items-center gap-2 pt-2 border-t border-slate-100 text-xs text-slate-500">
                <ShieldCheck className="w-4 h-4 text-slate-400 shrink-0" />
                <span>Acceso privado protegido por tu cuenta de Google.</span>
              </div>
            </div>
          </div>
        </div>
      </main>

      <footer className="w-full max-w-6xl mx-auto px-6 py-4 border-t border-slate-200/80 text-xs text-slate-500 flex items-center justify-between">
        <span>ObraControl</span>
        <span>Gestión financiera de obra · Escritorio y móvil</span>
      </footer>
    </div>
  );
}
