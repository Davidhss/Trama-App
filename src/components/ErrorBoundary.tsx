import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { FIREBASE_PROJECT_ID, FIRESTORE_DATABASE_ID } from '../firebase';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
  isQuotaError: boolean;
  isDailyReadQuota: boolean;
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
      isDailyReadQuota: false,
    };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    const raw = error?.message || String(error);
    const isDailyReadQuota = raw.includes(
      "Free daily read units per project (free tier database)"
    );
    const isQuotaError = isDailyReadQuota || raw.includes('Quota exceeded');

    let readable = raw;
    try {
      const parsed = JSON.parse(raw) as { error?: string; operationType?: string; path?: string };
      if (parsed && parsed.error) {
        readable = `${parsed.error}${parsed.path ? ` (${parsed.operationType} em ${parsed.path})` : ''}`;
      }
    } catch {
      // Keep original message
    }

    return {
      hasError: true,
      errorMessage: readable,
      isQuotaError,
      isDailyReadQuota,
    };
  }

  componentDidCatch(error: Error) {
    console.error('Trama ErrorBoundary:', error);
  }

  render() {
    if (this.state.hasError) {
      const upgradeUrl = `https://console.firebase.google.com/project/${FIREBASE_PROJECT_ID}/firestore/databases/${FIRESTORE_DATABASE_ID}/data?openUpgradeDialog=true`;
      return (
        <div className="flex h-screen w-screen items-center justify-center bg-[#0a0a0a] p-6 text-zinc-100">
          <div className="w-full max-w-lg rounded-2xl border border-rose-500/30 bg-[#141414] p-6 shadow-2xl">
            <div className="flex items-center gap-3 text-rose-400">
              <AlertTriangle className="h-5 w-5 shrink-0" />
              <h2 className="font-display text-base font-semibold text-white">
                {this.state.isQuotaError
                  ? 'Limite diário do Firestore atingido'
                  : 'Ocorreu um erro de sincronização com o banco de dados'}
              </h2>
            </div>

            <p className="mt-3 text-xs leading-relaxed text-zinc-300">
              {this.state.isQuotaError
                ? 'A cota gratuita diária do Firebase Firestore foi atingida. A cota é redefinida no dia seguinte ou pode ser ampliada no Console do Firebase.'
                : this.state.errorMessage}
            </p>

            {this.state.isDailyReadQuota && (
              <a
                href={upgradeUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-3 inline-block text-xs font-medium text-zinc-200 underline hover:text-white"
              >
                Abrir plano do banco no Console do Firebase
              </a>
            )}

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="inline-flex items-center gap-2 rounded-lg bg-zinc-100 px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-white"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Recarregar aplicação
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
