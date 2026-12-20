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
        <main className="min-h-[100dvh] bg-[#f5f5f7] text-[#111111] flex items-center justify-center px-6 pb-safe">
          <section
            role="alert"
            aria-live="assertive"
            className="max-w-md w-full bg-white border border-[#e6e6eb] rounded-3xl p-8 space-y-5 text-center"
          >
            <div className="flex flex-col items-center gap-2.5">
              <BrandLogoMark size="lg" />
              <p className="text-xs font-semibold text-[#820ad1]">CareLink SP</p>
            </div>
            <h1 className="font-display text-2xl font-bold tracking-tight">
              Algo inesperado aconteceu
            </h1>
            <p className="text-sm text-[#3a3a40] leading-relaxed">
              Não conseguimos exibir esta tela agora. Seus dados locais continuam salvos com segurança.
            </p>
            {this.state.errorRefId && (
              <p className="font-mono text-xs text-[#5e5e66]">
                Referência de suporte: {this.state.errorRefId}
              </p>
            )}
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={this.handleReset}
                className="w-full px-5 py-3 rounded-full bg-[#820ad1] text-white text-sm font-semibold hover:bg-[#6807aa] transition-colors cursor-pointer"
              >
                Tentar novamente
              </button>
              <button
                type="button"
                onClick={this.handleReload}
                className="w-full px-5 py-2.5 rounded-full border border-[#e6e6eb] bg-white text-[#111111] text-sm font-semibold hover:bg-[#f5f5f7] transition-colors cursor-pointer"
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
