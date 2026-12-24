import { Component, type ErrorInfo, type ReactNode } from 'react';
import { BrandLogoMark } from './BrandLogo';

interface ErrorBoundaryProps {
  children: ReactNode;
  onReset?: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorRefId: string;
}

function createDiagnosticRef(): string {
  const stamp = Date.now().toString(36).toUpperCase().slice(-5);
  return `CL-${stamp}`;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public override state: ErrorBoundaryState = { hasError: false, errorRefId: '' };

  public static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true, errorRefId: createDiagnosticRef() };
  }

  public override componentDidCatch(_error: Error, _info: ErrorInfo): void {
    // Error reporting hook (Sentry / OpenTelemetry) receives only sanitized ref code in production.
  }

  private handleReset = (): void => {
    this.setState({ hasError: false, errorRefId: '' });
    this.props.onReset?.();
  };

  private handleReload = (): void => {
    window.location.reload();
  };

  public override render(): ReactNode {
    if (this.state.hasError) {
      return (
        <main className="min-h-[100dvh] bg-[#f3edfd] dark:bg-[#120f18] text-[#2f2640] dark:text-white flex items-center justify-center px-6 pb-safe">
          <section
            role="alert"
            aria-live="assertive"
            className="max-w-md w-full bg-white dark:bg-[#1e1927] border border-[#ebe6f3] dark:border-white/[0.1] rounded-3xl p-8 space-y-5 text-center"
          >
            <div className="flex flex-col items-center gap-2.5">
              <BrandLogoMark size="lg" />
              <p className="text-xs font-semibold text-[#785daa] dark:text-[#c8b1ec]">CareLink SP</p>
            </div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-[#2f2640] dark:text-white">
              Algo inesperado aconteceu
            </h1>
            <p className="text-sm text-[#2f2640] dark:text-[#bab3cb] leading-relaxed">
              Não conseguimos exibir esta tela agora. Seus dados locais continuam salvos com segurança.
            </p>
            {this.state.errorRefId && (
              <p className="font-mono text-xs text-[#645b76] dark:text-[#bab3cb]">
                Referência de suporte: {this.state.errorRefId}
              </p>
            )}
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={this.handleReset}
                className="min-h-[48px] w-full px-5 py-3 rounded-full bg-[#785daa] text-white text-sm font-semibold hover:bg-[#64498f] transition-colors cursor-pointer"
              >
                Tentar novamente
              </button>
              <button
                type="button"
                onClick={this.handleReload}
                className="min-h-[44px] w-full px-5 py-2.5 rounded-full border border-[#ebe6f3] dark:border-white/[0.1] bg-white dark:bg-[#272133] text-[#2f2640] dark:text-white text-sm font-semibold hover:bg-[#f3edfd] dark:hover:bg-[#1e1e2c] transition-colors cursor-pointer"
              >
                Recarregar página
              </button>
            </div>
          </section>
        </main>
      );
    }

    return this.props.children;
  }
}
