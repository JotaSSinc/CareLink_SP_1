import { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  MessageCircle,
  Pause,
  Play,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import {
  buildExplainerVideoWhatsAppShareUrl,
  EXPLAINER_VIDEO_SCENES,
  EXPLAINER_VIDEO_TOTAL_SECONDS,
  validateExplainerVideoUrl,
} from '../lib/carelinkRules';
import { BrandLogoMark } from './BrandLogo';

interface ExplainerVideoTriggerProps {
  onClick: () => void;
  variant?: 'card' | 'inline' | 'compact';
  label?: string;
  videoUrl?: string;
}

/**
 * Lightweight zero-iframe trigger button/thumbnail for the CareLink SP explainer video.
 * Media/storyboard modal is mounted strictly on user click to preserve first-load performance.
 */
export function ExplainerVideoTrigger({
  onClick,
  variant = 'card',
  label = 'Assista como funciona',
  videoUrl,
}: ExplainerVideoTriggerProps) {
  const safeVideoUrl = useMemo(() => validateExplainerVideoUrl(videoUrl), [videoUrl]);
  const isDirectVideo = Boolean(
    safeVideoUrl && /\.(mp4|webm)(\?.*)?$/i.test(safeVideoUrl)
  );

  if (variant === 'compact') {
    return (
      <button
        type="button"
        onClick={onClick}
        className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap shrink-0 rounded-full border border-[#E6E6EB] dark:border-white/[0.12] bg-white dark:bg-[#161622] px-4 py-2 text-xs font-semibold text-[#111111] dark:text-white transition-all hover:border-[#820AD1] hover:text-[#820AD1] dark:hover:text-[#c084fc] active:scale-[0.98]"
      >
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#820AD1] text-white">
          <Play className="h-3 w-3 translate-x-[1px] fill-current" />
        </span>
        <span>{label}</span>
      </button>
    );
  }

  if (variant === 'inline') {
    return (
      <button
        type="button"
        onClick={onClick}
        className="inline-flex min-h-[44px] items-center gap-2.5 rounded-full bg-[#F5F5F7] dark:bg-[#161622] border border-transparent dark:border-white/[0.1] px-4 py-2 text-sm font-semibold text-[#111111] dark:text-white transition-colors hover:bg-[#EFE2FA] dark:hover:bg-[#820AD1]/20 hover:text-[#820AD1] dark:hover:text-[#e9d5ff] active:scale-[0.98]"
      >
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#820AD1] text-white">
          <Play className="h-3.5 w-3.5 translate-x-[1px] fill-current" />
        </span>
        <span>{label}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex w-full items-center justify-between gap-4 rounded-[24px] border border-[#E6E6EB] dark:border-white/[0.1] bg-white dark:bg-[#101018] p-4 text-left shadow-[0_2px_12px_rgba(17,17,17,0.04)] transition-all hover:border-[#820AD1]/40 hover:shadow-[0_8px_24px_rgba(130,10,209,0.08)] active:scale-[0.99] sm:p-5"
    >
      <div className="flex min-w-0 items-center gap-3.5 sm:gap-4">
        {isDirectVideo && safeVideoUrl ? (
          <div className="relative aspect-video w-24 shrink-0 overflow-hidden rounded-2xl bg-[#0D0D12] text-white sm:w-28">
            <video
              src={safeVideoUrl}
              muted
              playsInline
              preload="metadata"
              aria-hidden="true"
              className="h-full w-full object-cover opacity-90"
            />
            <span className="absolute inset-0 flex items-center justify-center bg-[#0D0D12]/30">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#820AD1] shadow-md transition-transform duration-300 group-hover:scale-105">
                <Play className="h-3.5 w-3.5 translate-x-[1px] fill-current" />
              </span>
            </span>
          </div>
        ) : (
          <div className="relative flex h-14 w-11 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-[#0D0D12] text-white sm:h-16 sm:w-12">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_25%_20%,#820AD1,transparent_70%)] opacity-85" />
            <span className="relative flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#820AD1] transition-transform duration-300 group-hover:scale-105">
              <Play className="h-3.5 w-3.5 translate-x-[1px] fill-current" />
            </span>
            <span className="sr-only">Reproduzir vídeo de apresentação</span>
          </div>
        )}
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#820AD1] dark:text-[#c084fc]">
            {safeVideoUrl ? 'Vídeo oficial · 16:9' : 'Vídeo rápido · 40s · 9:16'}
          </p>
          <p className="mt-0.5 font-display text-sm font-bold leading-snug text-[#111111] dark:text-white sm:text-base">
            {label}
          </p>
          <p className="mt-0.5 text-xs leading-snug text-[#6E6E6B] dark:text-[#a1a1b2]">
            Radar SP, proposta direta, Coren conferido e zero comissão por plantão.
          </p>
        </div>
      </div>
      <span className="hidden shrink-0 items-center gap-1 rounded-full bg-[#F5F5F7] dark:bg-[#161622] px-3 py-1.5 text-xs font-semibold text-[#111111] dark:text-white transition-colors group-hover:bg-[#820AD1] group-hover:text-white sm:inline-flex">
        Ver agora
      </span>
    </button>
  );
}

interface ExplainerVideoModalProps {
  open: boolean;
  onClose: () => void;
  externalVideoUrl?: string;
  referralCode?: string;
  onTrackShare?: () => void;
  onPrimaryCta?: () => void;
  onSecondaryCta?: () => void;
}

export function ExplainerVideoModal({
  open,
  onClose,
  externalVideoUrl,
  referralCode,
  onTrackShare,
  onPrimaryCta,
  onSecondaryCta,
}: ExplainerVideoModalProps) {
  const safeExternalUrl = useMemo(
    () => validateExplainerVideoUrl(externalVideoUrl),
    [externalVideoUrl]
  );
  const videoShareBundle = useMemo(
    () =>
      buildExplainerVideoWhatsAppShareUrl({
        origin: typeof window !== 'undefined' ? window.location.origin : undefined,
        refCode: referralCode,
      }),
    [referralCode]
  );
  const isDirectMedia = Boolean(
    safeExternalUrl && /\.(mp4|webm)(\?.*)?$/i.test(safeExternalUrl)
  );

  const [sceneIndex, setSceneIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);

  const activeScene = EXPLAINER_VIDEO_SCENES[sceneIndex] ?? EXPLAINER_VIDEO_SCENES[0];

  const sceneStartOffsets = useMemo(() => {
    const offsets: number[] = [];
    let acc = 0;
    for (const s of EXPLAINER_VIDEO_SCENES) {
      offsets.push(acc);
      acc += s.duracaoSeg;
    }
    return offsets;
  }, []);

  useEffect(() => {
    if (!open) {
      setIsPlaying(false);
      return;
    }
    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reducedMotion && !safeExternalUrl) {
      setIsPlaying(true);
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose, safeExternalUrl]);

  useEffect(() => {
    if (!open || !isPlaying || safeExternalUrl) return;
    const timer = window.setInterval(() => {
      setElapsedSec((prev) => {
        const next = prev + 0.5;
        if (next >= EXPLAINER_VIDEO_TOTAL_SECONDS) {
          setIsPlaying(false);
          setSceneIndex(EXPLAINER_VIDEO_SCENES.length - 1);
          return EXPLAINER_VIDEO_TOTAL_SECONDS;
        }
        let targetIdx = 0;
        for (let i = 0; i < sceneStartOffsets.length; i++) {
          if (next >= sceneStartOffsets[i]) targetIdx = i;
        }
        setSceneIndex(targetIdx);
        return next;
      });
    }, 500);
    return () => window.clearInterval(timer);
  }, [open, isPlaying, safeExternalUrl, sceneStartOffsets]);

  if (!open) return null;

  const jumpToScene = (idx: number) => {
    const clamped = Math.max(0, Math.min(EXPLAINER_VIDEO_SCENES.length - 1, idx));
    setSceneIndex(clamped);
    setElapsedSec(sceneStartOffsets[clamped] ?? 0);
  };

  const totalProgressPct = Math.min(
    100,
    Math.round((elapsedSec / EXPLAINER_VIDEO_TOTAL_SECONDS) * 100)
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#0D0D12]/65 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="explainer-video-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-[28px] bg-white dark:bg-[#101018] border-t sm:border border-transparent dark:border-white/[0.1] shadow-2xl sm:rounded-[28px]">
        <div className="flex shrink-0 items-center justify-between gap-2.5 border-b border-[#E6E6EB] dark:border-white/[0.08] px-4 py-3 sm:gap-3 sm:px-5 sm:py-4">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <BrandLogoMark size="sm" />
            <div className="min-w-0">
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.12em] leading-tight text-[#820AD1] dark:text-[#c084fc] sm:text-[11px]">
                {safeExternalUrl ? 'Apresentação oficial CareLink SP' : 'CareLink SP em 40 segundos'}
              </p>
              <h2
                id="explainer-video-title"
                className="font-display text-[15px] font-bold leading-tight text-[#111111] dark:text-white break-words sm:text-lg"
              >
                Como funciona sem comissão por plantão
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar vídeo explicativo"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#E6E6EB] dark:border-white/[0.1] bg-white dark:bg-[#161622] text-[#111111] dark:text-white transition-colors hover:bg-[#F5F5F7] dark:hover:bg-[#1e1e2c]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="overflow-y-auto px-4 py-3 pb-safe sm:p-5">
          {safeExternalUrl ? (
              <div className="flex flex-col gap-2.5 sm:gap-4">
                <div className="w-full overflow-hidden rounded-[20px] sm:rounded-[24px] bg-[#0D0D12] text-white shadow-[0_12px_32px_rgba(13,13,18,0.22)]">
                  {isDirectMedia ? (
                    <video
                      src={safeExternalUrl}
                      controls
                      playsInline
                      preload="metadata"
                      aria-label="Vídeo oficial de apresentação do CareLink SP"
                      className="aspect-video max-h-[28dvh] w-full bg-[#0D0D12] object-contain sm:max-h-[42dvh]"
                    />
                  ) : (
                    <iframe
                      src={safeExternalUrl}
                      title="Vídeo explicativo CareLink SP"
                      allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      className="aspect-video max-h-[28dvh] w-full border-0 sm:max-h-[42dvh]"
                    />
                  )}
                </div>

                <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4 sm:gap-2.5">
                  {[
                    { title: 'Radar SP', sub: 'Bairros e 24h' },
                    { title: 'Proposta direta', sub: 'Zero comissão' },
                    { title: 'Coren & LGPD', sub: 'Dados protegidos' },
                    { title: '60 dias grátis', sub: 'Famílias: grátis' },
                  ].map((item) => (
                    <div
                      key={item.title}
                      className="rounded-2xl border border-[#E6E6EB] dark:border-white/[0.08] bg-[#F7F7F9] dark:bg-[#161622] px-2.5 py-2 sm:px-3 sm:py-2.5"
                    >
                      <p className="text-[11.5px] font-bold leading-tight text-[#111111] dark:text-white sm:text-xs">{item.title}</p>
                      <p className="text-[10.5px] leading-tight text-[#6E6E6B] dark:text-[#a1a1b2] sm:text-[11px] mt-0.5">{item.sub}</p>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-2 pt-0.5 sm:flex sm:flex-row sm:pt-1">
                  {onPrimaryCta && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onPrimaryCta();
                      }}
                      className="col-span-2 inline-flex min-h-[44px] items-center justify-center rounded-full bg-[#820AD1] px-4 py-2 text-center text-sm font-semibold leading-tight text-white transition-transform hover:bg-[#6E08B3] active:scale-[0.98] sm:flex-1"
                    >
                      Criar perfil grátis (60d)
                    </button>
                  )}
                  {onSecondaryCta && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onSecondaryCta();
                      }}
                      className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-[#E6E6EB] dark:border-white/[0.12] bg-white dark:bg-[#161622] px-3 py-2 text-center text-xs sm:text-sm font-semibold leading-tight text-[#111111] dark:text-white transition-colors hover:bg-[#F5F5F7] dark:hover:bg-[#1e1e2c] sm:flex-1 sm:px-4"
                    >
                      Ver perfis no ar
                    </button>
                  )}
                  <a
                    href={videoShareBundle.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => onTrackShare?.()}
                    className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full bg-[#15803D] px-3 py-2 text-center text-xs sm:text-sm font-semibold leading-tight text-white transition-colors hover:bg-[#166534] active:scale-[0.98] sm:shrink-0 sm:px-4 ${
                      onSecondaryCta ? '' : 'col-span-2'
                    }`}
                  >
                    <MessageCircle className="h-4 w-4 shrink-0" />
                    <span>WhatsApp</span>
                  </a>
                </div>
              </div>
            ) : (
              <div className="grid gap-5 sm:grid-cols-[240px_1fr] sm:items-start">
                {/* Vertical 9:16 Fallback Storyboard Stage */}
                <div className="mx-auto w-full max-w-[260px] overflow-hidden rounded-[24px] bg-[#0D0D12] text-white shadow-[0_12px_32px_rgba(13,13,18,0.22)]">
                  <div className="relative flex aspect-[9/16] flex-col justify-between bg-[linear-gradient(165deg,#0D0D12_0%,#24103B_55%,#0D0D12_100%)] p-5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-white">
                        {activeScene.badge}
                      </span>
                      <span className="font-mono text-[11px] font-semibold text-white/80 tabular-nums">
                        {activeScene.tempoLabel}
                      </span>
                    </div>

                    <div className="space-y-3 py-4">
                      <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#820AD1] text-white">
                        {activeScene.ordem === 3 ? (
                          <ShieldCheck className="h-5 w-5" />
                        ) : (
                          <Sparkles className="h-5 w-5" />
                        )}
                      </div>
                      <h3 className="font-display text-lg font-bold leading-snug text-white">
                        {activeScene.titulo}
                      </h3>
                      <p className="text-xs leading-relaxed text-white/80">
                        {activeScene.narracao}
                      </p>
                    </div>

                    <div className="space-y-3">
                      <p className="rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-[11px] leading-snug text-white/85">
                        {activeScene.destaqueVisual}
                      </p>
                      <div className="space-y-1.5">
                        <div className="grid grid-cols-4 gap-1">
                          {EXPLAINER_VIDEO_SCENES.map((scene, idx) => (
                            <button
                              key={scene.id}
                              type="button"
                              onClick={() => jumpToScene(idx)}
                              aria-label={`Ir para cena ${scene.ordem}`}
                              className="h-1.5 overflow-hidden rounded-full bg-white/20"
                            >
                              <span
                                className={`block h-full rounded-full transition-all duration-300 ${
                                  idx < sceneIndex
                                    ? 'w-full bg-white'
                                    : idx === sceneIndex
                                    ? 'w-full bg-[#A855F7]'
                                    : 'w-0'
                                }`}
                              />
                            </button>
                          ))}
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                          <span className="font-mono text-[10px] text-white/70 tabular-nums whitespace-nowrap">
                            {Math.floor(elapsedSec)}s / {EXPLAINER_VIDEO_TOTAL_SECONDS}s ({totalProgressPct}%)
                          </span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => jumpToScene(sceneIndex - 1)}
                              disabled={sceneIndex === 0}
                              aria-label="Cena anterior"
                              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/15 text-white disabled:opacity-35"
                            >
                              <ChevronLeft className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (elapsedSec >= EXPLAINER_VIDEO_TOTAL_SECONDS) {
                                  setElapsedSec(0);
                                  setSceneIndex(0);
                                }
                                setIsPlaying((prev) => !prev);
                              }}
                              aria-label={isPlaying ? 'Pausar storyboard' : 'Reproduzir storyboard'}
                              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#820AD1] text-white"
                            >
                              {isPlaying ? (
                                <Pause className="h-3.5 w-3.5 fill-current" />
                              ) : (
                                <Play className="h-3.5 w-3.5 translate-x-[1px] fill-current" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => jumpToScene(sceneIndex + 1)}
                              disabled={sceneIndex === EXPLAINER_VIDEO_SCENES.length - 1}
                              aria-label="Próxima cena"
                              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/15 text-white disabled:opacity-35"
                            >
                              <ChevronRight className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Scene Navigation + CTAs */}
                <div className="flex flex-col justify-between gap-4">
                  <div className="space-y-2.5">
                    <p className="text-xs font-semibold text-[#6E6E6B] dark:text-[#a1a1b2]">
                      4 cenas (formato vertical 9:16 para Reels, Shorts e WhatsApp)
                    </p>
                    <div className="space-y-2">
                      {EXPLAINER_VIDEO_SCENES.map((scene, idx) => {
                        const active = idx === sceneIndex;
                        return (
                          <button
                            key={scene.id}
                            type="button"
                            onClick={() => {
                              jumpToScene(idx);
                            }}
                            className={`flex min-h-[48px] w-full items-start justify-between gap-3 rounded-2xl border px-3.5 py-2.5 text-left transition-colors ${
                              active
                                ? 'border-[#820AD1] dark:border-[#c084fc] bg-[#F7F1FC] dark:bg-[#1e152c]'
                                : 'border-[#E6E6EB] dark:border-white/[0.1] bg-white dark:bg-[#161622] hover:bg-[#F5F5F7] dark:hover:bg-[#1b1b29]'
                            }`}
                          >
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-[#111111] dark:text-white">
                                {scene.ordem}. {scene.badge}
                              </p>
                              <p className="mt-0.5 text-xs leading-snug text-[#6E6E6B] dark:text-[#a1a1b2]">
                                {scene.narracao}
                              </p>
                            </div>
                            <span className="shrink-0 font-mono text-[11px] font-semibold text-[#820AD1] dark:text-[#c084fc] tabular-nums">
                              {scene.tempoLabel}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex flex-col gap-2 pt-1 sm:flex-row">
                    {onPrimaryCta && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onPrimaryCta();
                        }}
                        className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-full bg-[#820AD1] px-4 text-sm font-semibold text-white transition-transform hover:bg-[#6E08B3] active:scale-[0.98]"
                      >
                        Criar perfil grátis (60d)
                      </button>
                    )}
                    {onSecondaryCta && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onSecondaryCta();
                        }}
                        className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-full border border-[#E6E6EB] dark:border-white/[0.12] bg-white dark:bg-[#161622] px-4 text-sm font-semibold text-[#111111] dark:text-white transition-colors hover:bg-[#F5F5F7] dark:hover:bg-[#1e1e2c]"
                      >
                        Ver profissionais no ar
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}
        </div>
      </div>
    </div>
  );
}
