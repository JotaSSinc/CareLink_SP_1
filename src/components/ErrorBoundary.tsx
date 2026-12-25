import { Component, type ErrorInfo, type ReactNode } from 'react';
import { BrandLogoMark } from './BrandLogo';
import {
  createAnonymousErrorRef,
  recordAnonymousError,
  type ErrorLogSource,
} from '../lib/errorLog';

interface ErrorBoundaryProps {
  children: ReactNode;
  routeKey?: string;
  source?: ErrorLogSource;
  resetKey?: string | number;
  compact?: boolean;
  onReset?: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorRefId: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public override state: ErrorBoundaryState = { hasError: false, errorRefId: '' };

  public static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true, errorRefId: createAnonymousErrorRef() };
  }

  public override componentDidUpdate(prevProps: ErrorBoundaryProps): void {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false, errorRefId: '' });
    }
  }

  public override componentDidCatch(error: Error, _info: ErrorInfo): void {
    recordAnonymousError({
      refId: this.state.errorRefId || undefined,
      source: this.props.source ?? 'rota',
      routeKey: this.props.routeKey ?? 'raiz',
      error,
    });
  }

  private handleReset = (): void => {
    this.setState({ hasError: false, errorRefId: '' });
    this.props.onReset?.();
  };

  private handleReload = (): void => {
    if (typeof window !== 'undefined') {
      window.location.reload();
    }
  };

  public override render(): ReactNode {
    if (this.state.hasError) {
      const containerClass = this.props.compact
        ? 'w-full max-w-xl mx-auto my-10 px-4'
        : 'min-h-[100dvh] bg-[#f3edfd] dark:bg-[#120f18] text-[#2f2640] dark:text-white flex items-center justify-center px-6 pb-safe';

      return (
        <div className={containerClass}>
          <section
            role="alert"
            aria-live="assertive"
            className="max-w-md w-full mx-auto bg-white dark:bg-[#1e1927] border border-[#ebe6f3] dark:border-white/[0.1] rounded-3xl p-7 sm:p-8 space-y-5 text-center"
          >
            <div className="flex flex-col items-center gap-2.5">
              <BrandLogoMark size={this.props.compact ? 'md' : 'lg'} />
              <p className="text-xs font-semibold text-[#785daa] dark:text-[#c8b1ec]">CareLink SP</p>
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#2f2640] dark:text-white">
              Não conseguimos abrir esta parte agora
            </h2>
            <p className="text-sm text-[#43375a] dark:text-[#bab3cb] leading-relaxed">
              Ocorreu uma falha temporária nesta tela. Seus dados e conversas continuam salvos com segurança — tente novamente ou mude de aba.
            </p>
            {this.state.errorRefId && (
              <p className="font-mono text-xs tabular-nums text-[#645b76] dark:text-[#bab3cb]">
                Referência de suporte: {this.state.errorRefId}
              </p>
            )}
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={this.handleReset}
                className="min-h-[48px] w-full px-5 py-3 rounded-full bg-[#785daa] text-white text-sm font-semibold hover:bg-[#64498f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#785daa] focus-visible:ring-offset-2 transition-colors cursor-pointer"
              >
                Tentar novamente
              </button>
              {!this.props.compact && (
                <button
                  type="button"
                  onClick={this.handleReload}
                  className="min-h-[44px] w-full px-5 py-2.5 rounded-full border border-[#ebe6f3] dark:border-white/[0.1] bg-white dark:bg-[#272133] text-[#2f2640] dark:text-white text-sm font-semibold hover:bg-[#f3edfd] dark:hover:bg-[#1e1e2c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#785daa] focus-visible:ring-offset-2 transition-colors cursor-pointer"
                >
                  Recarregar página
                </button>
              )}
            </div>
          </section>
        </div>
      );
    }

    return this.props.children;
  }
}
