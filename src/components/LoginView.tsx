import { Building2, CalendarClock, CheckCircle2, Layers, ShieldCheck } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

export function LoginView() {
  const { signInWithGoogle, authError } = useAuth();

  return (
    <div className="min-h-screen bg-[#F1F5F7] flex flex-col justify-between p-4 sm:p-6">
      <header className="w-full max-w-6xl mx-auto px-5 h-16 bg-white border border-[#EDF0F1] shadow-[0_4px_16px_rgba(30,50,45,0.035)] rounded-[18px] flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-[10px] bg-[#429D80] text-white flex items-center justify-center shrink-0">
            <Building2 className="w-[18px] h-[18px]" strokeWidth={1.75} />
          </div>
          <span className="text-base font-semibold tracking-tight text-[#202426] whitespace-nowrap">
            ObraControl
          </span>
        </div>
        <button
          type="button"
          onClick={signInWithGoogle}
          className="px-5 h-10 text-sm font-semibold text-white bg-[#429D80] hover:bg-[#287F66] rounded-[10px] transition-all active:scale-[0.98] whitespace-nowrap shrink-0"
        >
          Iniciar sesión
        </button>
      </header>

      <main className="flex-1 flex items-center justify-center py-10 sm:py-14">
        <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <div className="lg:col-span-7 space-y-6">
            <h1 className="text-[28px] sm:text-[34px] font-semibold tracking-tight text-[#202426] leading-[1.18] [text-wrap:balance]">
              Control simple de los gastos realizados y futuros pagos de tu obra.
            </h1>
            <p className="text-[14px] sm:text-[15px] text-[#747E80] leading-relaxed max-w-xl">
              Registra compras de materiales, mano de obra y compromisos pendientes en un solo
              tablero. Consulta tu presupuesto disponible desde el escritorio o desde el celular en
              la obra.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 pt-4 border-t border-[#EDF0F1]">
              <div className="space-y-1.5 pt-2">
                <div className="flex items-center gap-2 text-[13px] font-semibold text-[#202426]">
                  <span className="w-7 h-7 rounded-full bg-[#E3F1EC] text-[#429D80] flex items-center justify-center shrink-0">
                    <CheckCircle2 className="w-4 h-4" strokeWidth={1.75} />
                  </span>
                  <span>Gastos realizados</span>
                </div>
                <p className="text-xs text-[#747E80] leading-relaxed">
                  Lleva el historial de pagos por rubro, proveedor y medio de pago.
                </p>
              </div>
              <div className="space-y-1.5 pt-2">
                <div className="flex items-center gap-2 text-[13px] font-semibold text-[#202426]">
                  <span className="w-7 h-7 rounded-full bg-[#E6A45B]/15 text-[#B9772B] flex items-center justify-center shrink-0">
                    <CalendarClock className="w-4 h-4" strokeWidth={1.75} />
                  </span>
                  <span>Futuros gastos</span>
                </div>
                <p className="text-xs text-[#747E80] leading-relaxed">
                  Anticipa vencimientos y pasa un gasto a pagado con un solo clic.
                </p>
              </div>
              <div className="space-y-1.5 pt-2">
                <div className="flex items-center gap-2 text-[13px] font-semibold text-[#202426]">
                  <span className="w-7 h-7 rounded-full bg-[#6A9DC0]/15 text-[#497B9D] flex items-center justify-center shrink-0">
                    <Layers className="w-4 h-4" strokeWidth={1.75} />
                  </span>
                  <span>Resumen por rubro</span>
                </div>
                <p className="text-xs text-[#747E80] leading-relaxed">
                  Visualiza cuánto representa cada etapa respecto a tu presupuesto total.
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="bg-white border border-[#EDF0F1] shadow-[0_20px_60px_rgba(40,70,65,0.08)] rounded-[24px] p-6 sm:p-8 space-y-6">
              <div className="space-y-2">
                <h2 className="text-[20px] font-semibold text-[#202426]">
                  Accede a tu cuaderno de obra
                </h2>
                <p className="text-[13px] text-[#747E80]">
                  Tus registros se guardan de forma privada en tu cuenta y se sincronizan en tiempo
                  real entre tu computadora y tu teléfono.
                </p>
              </div>

              {authError && (
                <div className="p-3.5 bg-[#DF7777]/12 border border-[#DF7777]/30 rounded-[12px] text-xs text-[#B64545]">
                  {authError}
                </div>
              )}

              <button
                type="button"
                onClick={signInWithGoogle}
                className="w-full inline-flex items-center justify-center gap-3 px-5 h-11 text-sm font-semibold text-white bg-[#429D80] hover:bg-[#287F66] rounded-[10px] transition-all active:scale-[0.98]"
              >
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="currentColor"
                    d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27c3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10c5.35 0 9.25-3.67 9.25-9.09c0-1.15-.15-1.81-.15-1.81Z"
                  />
                </svg>
                Continuar con Google
              </button>

              <div className="flex items-center gap-2.5 pt-3 border-t border-[#EDF0F1] text-xs text-[#747E80]">
                <ShieldCheck className="w-4 h-4 text-[#A5ADAE] shrink-0" strokeWidth={1.75} />
                <span>Acceso privado protegido por tu cuenta de Google.</span>
              </div>
            </div>
          </div>
        </div>
      </main>

      <footer className="w-full max-w-6xl mx-auto px-2 py-3 text-xs text-[#A5ADAE] flex items-center justify-between">
        <span>ObraControl</span>
        <span>Gestión financiera de obra · Escritorio y móvil</span>
      </footer>
    </div>
  );
}
