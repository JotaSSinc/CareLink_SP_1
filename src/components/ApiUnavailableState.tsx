import { CloudOff, RefreshCw } from 'lucide-react';

interface ApiUnavailableStateProps {
  message?: string | null;
  onRetry: () => void;
  retrying?: boolean;
}

export function ApiUnavailableState({
  message,
  onRetry,
  retrying = false,
}: ApiUnavailableStateProps) {
  return (
    <section
      role="alert"
      aria-live="assertive"
      data-api-unavailable="true"
      className="max-w-xl mx-auto my-8 sm:my-14 px-6 py-10 rounded-3xl bg-white dark:bg-[#1e1927] border border-black/[0.08] dark:border-white/[0.1] text-center shadow-[0_8px_30px_rgba(13,13,18,0.04)]"
    >
      <div className="w-12 h-12 rounded-2xl bg-[#f4effa] dark:bg-[#1d142c] text-[#6c09af] dark:text-[#ded0f6] mx-auto mb-5 flex items-center justify-center">
        <CloudOff className="w-6 h-6" aria-hidden="true" />
      </div>
      <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#2f2640] dark:text-white mb-2.5">
        Serviço indisponível no momento
      </h1>
      <p className="text-sm leading-relaxed text-[#645b76] dark:text-[#bab3cb] max-w-md mx-auto mb-6">
        {message?.trim()
          ? message
          : 'Não foi possível consultar o servidor agora. Por transparência, nenhum perfil fictício é exibido enquanto a conexão não voltar.'}
      </p>
      <button
        type="button"
        onClick={onRetry}
        disabled={retrying}
        className="min-h-[44px] min-w-[44px] px-6 py-2.5 rounded-xl bg-[#785daa] hover:bg-[#64498f] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors active:scale-[0.98] disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#785daa] dark:focus-visible:ring-[#c8b1ec] focus-visible:ring-offset-2 cursor-pointer"
      >
        <RefreshCw className={`w-4 h-4 ${retrying ? 'animate-spin' : ''}`} aria-hidden="true" />
        <span>{retrying ? 'Tentando novamente...' : 'Tentar novamente'}</span>
      </button>
    </section>
  );
}
