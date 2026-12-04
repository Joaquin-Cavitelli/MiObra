import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import firebaseConfig from '../../firebase-applet-config.json';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
  isQuotaError: boolean;
  isPermissionError: boolean;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = {
      hasError: false,
      errorMessage: '',
      isQuotaError: false,
      isPermissionError: false,
    };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    const raw = error.message || '';
    const isQuotaError = raw.includes('Quota exceeded');
    const isPermissionError =
      raw.includes('Missing or insufficient permissions') || raw.includes('PERMISSION_DENIED');

    let readable = raw;
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed.error === 'string') {
        readable = parsed.error;
      }
    } catch {
      // keep raw message
    }

    return {
      hasError: true,
      errorMessage: readable,
      isQuotaError,
      isPermissionError,
    };
  }

  render() {
    if (this.state.hasError) {
      const upgradeUrl = `https://console.firebase.google.com/project/${firebaseConfig.projectId}/firestore/databases/${firebaseConfig.firestoreDatabaseId}/data?openUpgradeDialog=true`;

      return (
        <div className="min-h-screen bg-[#F2F2F2] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-[#EEEEEE] shadow-[0_2px_12px_rgba(0,0,0,0.025)] rounded-[24px] p-6 space-y-4">
            <div className="flex items-center gap-3 text-red-700">
              <AlertTriangle className="w-5 h-5 shrink-0" strokeWidth={1.75} />
              <h1 className="text-lg font-semibold text-[#171717]">
                Ocurrió un problema inesperado
              </h1>
            </div>

            {this.state.isQuotaError ? (
              <div className="text-sm text-[#777777] space-y-2">
                <p>
                  Se alcanzó el límite diario gratuito de lecturas en Firestore. La cuota se
                  restablece mañana automáticamente.
                </p>
                <a
                  href={upgradeUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-block text-[#118653] font-medium hover:underline"
                >
                  Revisar detalles en Firebase Console
                </a>
              </div>
            ) : this.state.isPermissionError ? (
              <p className="text-sm text-[#777777]">
                No tienes permisos suficientes para completar esta operación. Verifica que hayas
                iniciado sesión con tu cuenta verificada de Google.
              </p>
            ) : (
              <p className="text-sm text-[#777777] break-words">
                {this.state.errorMessage || 'No se pudo cargar la aplicación correctamente.'}
              </p>
            )}

            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full inline-flex items-center justify-center gap-2 px-5 h-11 text-sm font-medium text-white bg-[#118653] hover:bg-[#087448] rounded-full shadow-[0_2px_6px_rgba(0,0,0,0.04)] transition-all"
            >
              <RefreshCw className="w-4 h-4" strokeWidth={1.75} />
              Recargar aplicación
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
