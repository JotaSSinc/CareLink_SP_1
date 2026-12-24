import { useEffect, useState } from 'react';
import { RefreshCw, WifiOff } from 'lucide-react';

interface NetworkResilienceBarProps {
  onRetry?: () => void;
}

export function NetworkResilienceBar({ onRetry }: NetworkResilienceBarProps) {
  const [isOffline, setIsOffline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );
  const [retrying, setRetrying] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const goOffline = () => setIsOffline(true);
    const goOnline = () => {
      setIsOffline(false);
      setRetrying(false);
    };
    window.addEventListener('offline', goOffline);
    window.addEventListener('online', goOnline);
    return () => {
      window.removeEventListener('offline', goOffline);
      window.removeEventListener('online', goOnline);
    };
  }, []);

  if (!isOffline) return null;

  const handleRetry = () => {
    setRetrying(true);
    window.setTimeout(() => {
      const backOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;
      setIsOffline(!backOnline);
      setRetrying(false);
      onRetry?.();
    }, 450);
  };

  return (
    <div
      role="alert"
      aria-live="assertive"
      className="bg-[#2f2640] text-white border-b border-white/10"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 text-xs">
          <WifiOff className="w-4 h-4 text-amber-300 shrink-0" />
          <span>
            <strong className="font-semibold">Conexão instável ou offline.</strong> Seus favoritos e rascunhos continuam salvos no aparelho.
          </span>
        </div>
        <button
          type="button"
          onClick={handleRetry}
          disabled={retrying}
          className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white text-[#2f2640] text-xs font-semibold hover:bg-[#f3edfd] active:scale-[0.98] carelink-spring cursor-pointer disabled:opacity-60"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${retrying ? 'animate-spin' : ''}`} />
          <span>{retrying ? 'Verificando...' : 'Tentar novamente'}</span>
        </button>
      </div>
    </div>
  );
}
