import { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Link2,
  MessageCircle,
  Share2,
  Smartphone,
  WifiOff,
  X,
} from 'lucide-react';

import {
  buildAppDownloadUrl,
  buildAppDownloadWhatsAppUrl,
  DEFAULT_APP_PUBLIC_ORIGIN,
  isInstallDeepLinkLocation,
} from '../lib/carelinkRules';

export {
  buildAppDownloadUrl,
  buildAppDownloadWhatsAppUrl,
  DEFAULT_APP_PUBLIC_ORIGIN,
  isInstallDeepLinkLocation,
};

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

interface AppInstallGuideModalProps {
  open: boolean;
  onClose: () => void;
  isIOS: boolean;
  isInstallable: boolean;
  isInstalled: boolean;
  onInstallNative: () => Promise<boolean>;
}

export function AppInstallGuideModal({
  open,
  onClose,
  isIOS,
  isInstallable,
  isInstalled,
  onInstallNative,
}: AppInstallGuideModalProps) {
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    if (!open) {
      setCopiedLink(false);
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const runtimeOrigin = typeof window !== 'undefined' ? window.location.origin : undefined;
  const appDownloadUrl = buildAppDownloadUrl(runtimeOrigin);
  const whatsappShareUrl = buildAppDownloadWhatsAppUrl(runtimeOrigin);

  const handleCopyDownloadLink = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(appDownloadUrl).catch(() => {});
    }
    setCopiedLink(true);
    window.setTimeout(() => setCopiedLink(false), 2200);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Baixar e instalar o CareLink SP"
      onClick={onClose}
      className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-[#2f2640]/60 backdrop-blur-sm p-0 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="carelink-sheet-enter w-full sm:max-w-md rounded-t-[28px] sm:rounded-[28px] bg-[#faf8ff] dark:bg-[#1e1927] border border-[#ebe6f3] dark:border-[#393346] p-5 sm:p-6 space-y-4 shadow-2xl pb-safe"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.1em] text-[#785daa] dark:text-[#c8b1ec]">
              <Smartphone className="w-3.5 h-3.5" />
              <span>Aplicativo no celular</span>
            </span>
            <h3 className="font-display text-lg font-extrabold text-[#2f2640] dark:text-white">
              Instalar e baixar o CareLink SP
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar instruções"
            className="w-11 h-11 rounded-full bg-white dark:bg-[#272133] border border-[#ebe6f3] dark:border-[#393346] flex items-center justify-center text-[#645b76] dark:text-[#bab3cb] hover:border-[#785daa] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {isInstallable && !isInstalled && (
          <button
            type="button"
            onClick={() => {
              void onInstallNative().then((accepted) => {
                if (accepted) onClose();
              });
            }}
            className="w-full min-h-[48px] px-5 rounded-full carelink-pastel-cta text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Instalar app no aparelho agora</span>
          </button>
        )}

        <div className="rounded-2xl bg-white dark:bg-[#272133] border border-[#ebe6f3] dark:border-[#393346] p-4 space-y-2.5">
          <p className="text-xs font-bold text-[#2f2640] dark:text-white">
            {isIOS
              ? 'Como instalar no iPhone (Safari):'
              : 'Como instalar no Android ou computador:'}
          </p>
          <ol className="text-xs text-[#5a4e70] dark:text-[#ded0f6] space-y-2 list-decimal list-inside leading-relaxed">
            {isIOS ? (
              <>
                <li>
                  Toque no botão <strong>Compartilhar</strong> na barra inferior do Safari.
                </li>
                <li>
                  Role a lista e toque em <strong>Adicionar à Tela de Início</strong>.
                </li>
                <li>
                  Confirme em <strong>Adicionar</strong> para abrir direto em tela cheia.
                </li>
              </>
            ) : (
              <>
                <li>
                  Abra o menu do navegador (<strong>três pontos</strong> no canto superior).
                </li>
                <li>
                  Toque em <strong>Instalar aplicativo</strong> ou{' '}
                  <strong>Adicionar à tela inicial</strong>.
                </li>
                <li>Confirme para ter o ícone do CareLink SP no seu celular.</li>
              </>
            )}
          </ol>
        </div>

        <div className="rounded-2xl bg-[#f3edfd] dark:bg-[#272133] border border-[#ebe6f3] dark:border-[#393346] p-4 space-y-2.5">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#2f2640] dark:text-[#f1eff6]">
            <Link2 className="w-3.5 h-3.5 text-[#785daa] dark:text-[#c8b1ec]" />
            <span>Link direto para baixar ou enviar</span>
          </div>
          <p className="font-mono text-[11px] text-[#5a4e70] dark:text-[#bab3cb] bg-white dark:bg-[#1e1927] border border-[#ebe6f3] dark:border-[#393346] rounded-xl px-3 py-2 break-all select-all">
            {appDownloadUrl}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleCopyDownloadLink}
              className="min-h-[44px] px-4 rounded-full bg-white dark:bg-[#1e1927] border border-[#ebe6f3] dark:border-[#393346] text-xs font-bold text-[#2f2640] dark:text-[#f1eff6] hover:border-[#785daa] inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              {copiedLink ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#2b7444] dark:text-[#6fdd97]" />
                  <span>Link copiado!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-[#785daa] dark:text-[#c8b1ec]" />
                  <span>Copiar link do app</span>
                </>
              )}
            </button>
            <a
              href={whatsappShareUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] px-4 rounded-full bg-[#e6f5eb] dark:bg-[#1a3124] text-xs font-bold text-[#2b7444] dark:text-[#6fdd97] hover:opacity-90 inline-flex items-center justify-center gap-1.5"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>Enviar no WhatsApp</span>
            </a>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full min-h-[44px] rounded-full bg-white dark:bg-[#272133] border border-[#ebe6f3] dark:border-[#393346] text-xs font-bold text-[#2f2640] dark:text-white hover:border-[#785daa] cursor-pointer"
        >
          Fechar
        </button>
      </div>
    </div>
  );
}

export function PWAInstallButton({
  compact = false,
  showFallbackPill = false,
}: {
  compact?: boolean;
  showFallbackPill?: boolean;
}) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled && !showFallbackPill) return null;

  const handleClick = async () => {
    if (isInstallable && !isInstalled) {
      const accepted = await install();
      if (accepted) return;
    }
    setShowGuide(true);
  };

  if (!isInstallable && !isIOS && !showFallbackPill) {
    return null;
  }

  return (
    <>
      <button
        type="button"
        onClick={() => void handleClick()}
        aria-label="Instalar ou baixar o aplicativo CareLink SP"
        className={`min-h-[44px] inline-flex items-center gap-2 rounded-full carelink-pastel-cta font-bold active:scale-[0.98] carelink-spring cursor-pointer whitespace-nowrap ${
          compact ? 'px-5 text-sm' : 'px-5 text-sm'
        }`}
      >
        {isIOS && !isInstallable ? (
          <Share2 className="w-4 h-4 shrink-0" />
        ) : (
          <Download className="w-4 h-4 shrink-0" />
        )}
        <span>Instalar app</span>
      </button>

      <AppInstallGuideModal
        open={showGuide}
        onClose={() => setShowGuide(false)}
        isIOS={isIOS}
        isInstallable={isInstallable}
        isInstalled={isInstalled}
        onInstallNative={install}
      />
    </>
  );
}

export function DeepLinkAppInstallController({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

  return (
    <AppInstallGuideModal
      open={open}
      onClose={onClose}
      isIOS={isIOS}
      isInstallable={isInstallable}
      isInstalled={isInstalled}
      onInstallNative={install}
    />
  );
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
