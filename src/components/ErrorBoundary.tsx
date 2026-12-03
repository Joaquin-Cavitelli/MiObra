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
        <div className="min-h-screen bg-[#F8F9FA] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex items-center gap-3 text-red-700">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <h1 className="text-lg font-semibold text-slate-900">
                Ocurrió un problema inesperado
              </h1>
            </div>

            {this.state.isQuotaError ? (
              <div className="text-sm text-slate-600 space-y-2">
                <p>
                  Se alcanzó el límite diario gratuito de lecturas en Firestore. La cuota se
                  restablece mañana automáticamente.
                </p>
                <a
                  href={upgradeUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-block text-blue-700 font-medium hover:underline"
                >
                  Revisar detalles en Firebase Console
                </a>
              </div>
            ) : this.state.isPermissionError ? (
              <p className="text-sm text-slate-600">
                No tienes permisos suficientes para completar esta operación. Verifica que hayas
                iniciado sesión con tu cuenta verificada de Google.
              </p>
            ) : (
              <p className="text-sm text-slate-600 break-words">
                {this.state.errorMessage || 'No se pudo cargar la aplicación correctamente.'}
              </p>
            )}

            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
              Recargar aplicación
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
