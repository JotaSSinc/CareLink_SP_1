import { useEffect, useState } from 'react';
import { Download, Share2, WifiOff, X } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsInstalled(isStandalone);

    const ua = window.navigator.userAgent.toLowerCase();
    setIsIOS(/iphone|ipad|ipod/.test(ua));

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const install = async () => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
      setDeferredPrompt(null);
      return true;
    }
    return false;
  };

  return {
    isInstallable: Boolean(deferredPrompt),
    isInstalled,
    isIOS,
    install,
  };
}

export function useOnlineStatus() {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return isOnline;
}

export function PWAInstallButton({
  compact = false,
  showFallbackPill = false,
}: {
  compact?: boolean;
  showFallbackPill?: boolean;
}) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className={`min-h-[44px] inline-flex items-center gap-2 rounded-full carelink-pastel-cta font-bold active:scale-[0.98] carelink-spring cursor-pointer whitespace-nowrap ${
          compact ? 'px-5 text-sm' : 'px-5 text-sm'
        }`}
      >
        <Download className="w-4 h-4 shrink-0" />
        <span>Instalar app</span>
      </button>
    );
  }

  if (isIOS || showFallbackPill) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`min-h-[44px] inline-flex items-center gap-2 rounded-full carelink-pastel-cta font-bold active:scale-[0.98] carelink-spring cursor-pointer whitespace-nowrap ${
            compact ? 'px-5 text-sm' : 'px-5 text-sm'
          }`}
        >
          {isIOS ? (
            <Share2 className="w-4 h-4 shrink-0" />
          ) : (
            <Download className="w-4 h-4 shrink-0" />
          )}
          <span>{isIOS ? 'Instalar app' : 'Instalar app'}</span>
        </button>

        {showIOSGuide && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Como instalar o CareLink SP"
            onClick={() => setShowIOSGuide(false)}
            className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-[#2f2640]/60 backdrop-blur-sm p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-[28px] bg-white dark:bg-[#1e1927] border border-[#ebe6f3] dark:border-[#393346] p-6 space-y-3 shadow-2xl pb-safe"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-base font-bold text-[#2f2640] dark:text-white">
                  Instalar na Tela Inicial
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Fechar instruções"
                  className="w-11 h-11 rounded-full flex items-center justify-center text-[#645b76] dark:text-[#bab3cb] hover:bg-[#f3edfd] dark:hover:bg-white/[0.08] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <ol className="text-xs text-[#2f2640] dark:text-[#ded0f6] space-y-2 list-decimal list-inside leading-relaxed">
                {isIOS ? (
                  <>
                    <li>Toque no ícone <strong>Compartilhar</strong> na barra do Safari.</li>
                    <li>Role para baixo e toque em <strong>Adicionar à Tela de Início</strong>.</li>
                    <li>Confirme em <strong>Adicionar</strong> para abrir em tela cheia.</li>
                  </>
                ) : (
                  <>
                    <li>Abra o menu do navegador (<strong>três pontos</strong>).</li>
                    <li>Toque em <strong>Instalar app</strong> ou <strong>Adicionar à tela inicial</strong>.</li>
                    <li>Confirme para abrir o CareLink SP como aplicativo.</li>
                  </>
                )}
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full min-h-[44px] rounded-full carelink-pastel-cta text-xs font-bold cursor-pointer"
              >
                Entendi
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-24 sm:bottom-5 left-4 z-[65] inline-flex items-center gap-2 rounded-full bg-amber-600 text-white px-4 py-2 text-xs font-semibold shadow-lg"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>Sem conexão · usando dados salvos</span>
    </div>
  );
}
