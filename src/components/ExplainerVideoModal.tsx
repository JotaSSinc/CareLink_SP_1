import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Lock,
  MessageCircle,
  Pause,
  Play,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Video,
  X,
} from 'lucide-react';
import {
  buildExplainerVideoWhatsAppShareUrl,
  validateExplainerVideoUrl,
} from '../lib/carelinkRules';

interface ExplainerVideoTriggerProps {
  onClick: (initialMode?: 'stories' | 'video') => void;
  variant?: 'card' | 'inline' | 'compact';
  label?: string;
  videoUrl?: string;
}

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

  const launchMode: 'stories' | 'video' = safeVideoUrl ? 'video' : 'stories';

  if (variant === 'compact') {
    return (
      <button
        type="button"
        onClick={() => onClick(launchMode)}
        className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap shrink-0 rounded-full border border-[#ebe6f3] dark:border-[#393346] bg-white dark:bg-[#1e1927] px-4 py-2 text-xs font-semibold text-[#2f2640] dark:text-[#f1eff6] transition-all hover:border-[#785daa] hover:text-[#785daa] dark:hover:text-[#ded0f6] active:scale-[0.98] cursor-pointer"
      >
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#785daa] text-white">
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
        onClick={() => onClick(launchMode)}
        className="inline-flex min-h-[44px] items-center gap-2.5 rounded-full bg-[#f3edfd] dark:bg-[#272133] border border-[#ebe6f3] dark:border-[#393346] px-4 py-2 text-sm font-semibold text-[#2f2640] dark:text-[#f1eff6] transition-colors hover:border-[#785daa] hover:text-[#64498f] dark:hover:text-[#ded0f6] active:scale-[0.98] cursor-pointer"
      >
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#785daa] text-white">
          <Play className="h-3.5 w-3.5 translate-x-[1px] fill-current" />
        </span>
        <span>{label}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={() => onClick(launchMode)}
      className="group flex w-full items-center justify-between gap-4 rounded-[24px] border border-[#ebe6f3] dark:border-[#393346] bg-white dark:bg-[#1e1927] p-4 text-left carelink-surface transition-all hover:border-[#785daa]/50 active:scale-[0.99] sm:p-5 cursor-pointer"
    >
      <div className="flex min-w-0 items-center gap-3.5 sm:gap-4">
        {isDirectVideo && safeVideoUrl ? (
          <div className="relative aspect-[9/12] w-16 shrink-0 overflow-hidden rounded-2xl bg-[#f3edfd] text-[#2f2640] sm:w-20">
            <video
              src={safeVideoUrl}
              muted
              playsInline
              preload="metadata"
              aria-hidden="true"
              className="h-full w-full object-cover opacity-90"
            />
            <span className="absolute inset-0 flex items-center justify-center bg-[#2f2640]/20">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#785daa] text-white shadow-md transition-transform duration-300 group-hover:scale-105">
                <Play className="h-3.5 w-3.5 translate-x-[1px] fill-current" />
              </span>
            </span>
          </div>
        ) : (
          <div className="relative flex h-14 w-11 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-[#2f2640] text-white sm:h-16 sm:w-12">
            <span className="relative flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#785daa] transition-transform duration-300 group-hover:scale-105">
              <Play className="h-3.5 w-3.5 translate-x-[1px] fill-current" />
            </span>
          </div>
        )}
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#785daa] dark:text-[#c8b1ec]">
            Vídeo oficial · 31s
          </p>
          <p className="mt-0.5 font-display text-sm font-bold leading-snug text-[#2f2640] dark:text-[#f1eff6] sm:text-base">
            {label}
          </p>
          <p className="mt-0.5 text-xs leading-snug text-[#645b76] dark:text-[#bab3cb]">
            Veja os turnos ao vivo, o combinado direto sem taxa e o número do encontro.
          </p>
        </div>
      </div>
      <span className="hidden shrink-0 items-center gap-1 rounded-full bg-[#f3edfd] dark:bg-[#3b304f] px-3.5 py-2 text-xs font-semibold text-[#64498f] dark:text-[#ded0f6] transition-colors group-hover:bg-[#785daa] group-hover:text-white sm:inline-flex">
        Ver o vídeo
      </span>
    </button>
  );
}

interface ExplainerVideoModalProps {
  open: boolean;
  onClose: () => void;
  initialMode?: 'stories' | 'video';
  externalVideoUrl?: string;
  referralCode?: string;
  onTrackShare?: () => void;
  onPrimaryCta?: () => void;
  onSecondaryCta?: () => void;
}

const STORY_SCENES = [
  {
    id: 'encontre-selo',
    stepLabel: '01 · Encontre e confira o selo',
    fala: 'Veja profissionais com documento conferido e turnos livres na sua região, sem expor CPF ou telefone.',
  },
  {
    id: 'conversa-video',
    stepLabel: '02 · Converse e conheça por vídeo',
    fala: 'Converse com segurança aqui dentro e faça uma chamada rápida de 15 minutos antes de decidir.',
  },
  {
    id: 'combine-turno',
    stepLabel: '03 · Combine dia, turno e valor',
    fala: 'Mande a proposta com dia, horário e valor direto. O CareLink não cobra comissão por plantão.',
  },
  {
    id: 'confirmacao-chegada',
    stepLabel: '04 · Confirmação na chegada',
    fala: 'Na chegada, confiram o número do encontro: ele aparece igual na sua tela e na tela de quem cuida.',
  },
] as const;

const STORY_SECONDS = 6;

export function ExplainerVideoModal({
  open,
  onClose,
  initialMode = 'stories',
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

  const [playerMode, setPlayerMode] = useState<'stories' | 'video'>(initialMode);
  const [sceneIndex, setSceneIndex] = useState(0);
  // Default paused = true: avanço manual com Play opcional (preferência confirmada)
  const [paused, setPaused] = useState(true);
  const [scene3Accepted, setScene3Accepted] = useState(false);

  useEffect(() => {
    if (!open) return;
    setPlayerMode(initialMode);
    setSceneIndex(0);
    setScene3Accepted(false);
    setPaused(true);
  }, [open, initialMode]);

  useEffect(() => {
    if (!open || playerMode !== 'stories' || sceneIndex !== 2) {
      setScene3Accepted(false);
      return;
    }
    setScene3Accepted(false);
    const timer = window.setTimeout(() => setScene3Accepted(true), 1250);
    return () => window.clearTimeout(timer);
  }, [open, playerMode, sceneIndex]);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (playerMode === 'stories') {
        if (e.key === 'ArrowRight') {
          setSceneIndex((c) => Math.min(STORY_SCENES.length - 1, c + 1));
        } else if (e.key === 'ArrowLeft') {
          setSceneIndex((c) => Math.max(0, c - 1));
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose, playerMode]);

  if (!open) return null;

  const isLastScene = sceneIndex === STORY_SCENES.length - 1;
  const goScene = (idx: number) => {
    setSceneIndex(Math.max(0, Math.min(STORY_SCENES.length - 1, idx)));
  };

  if (playerMode === 'video' && safeExternalUrl) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Vídeo do CareLink SP"
        className="fixed inset-0 z-50 bg-[#120f18]/95 backdrop-blur-md flex flex-col items-center justify-center p-4 sm:p-6"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <div
          className={`w-full flex items-center justify-between gap-2 mb-3 ${
            isDirectMedia ? 'max-w-[23.5rem]' : 'max-w-4xl'
          }`}
        >
          <div className="inline-flex p-1 rounded-full bg-[#1e1927] border border-[#393346]">
            <button
              type="button"
              onClick={() => setPlayerMode('video')}
              className="min-h-[40px] px-3.5 rounded-full text-xs font-semibold bg-[#785daa] text-white cursor-pointer whitespace-nowrap"
            >
              Vídeo (31s)
            </button>
            <button
              type="button"
              onClick={() => setPlayerMode('stories')}
              className="min-h-[40px] px-3.5 rounded-full text-xs font-semibold text-[#bab3cb] hover:text-white cursor-pointer whitespace-nowrap"
            >
              Passo a passo
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar o vídeo"
            className="w-11 h-11 rounded-full bg-[#1e1927] border border-[#393346] text-white flex items-center justify-center hover:border-[#c8b1ec] cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div
          className={`w-full rounded-[28px] overflow-hidden border border-[#393346] shadow-2xl ${
            isDirectMedia ? 'max-w-[23.5rem] bg-[#f7f4fc]' : 'max-w-4xl bg-[#0b0910]'
          }`}
        >
          {isDirectMedia ? (
            <video
              src={safeExternalUrl}
              controls
              autoPlay
              playsInline
              preload="metadata"
              aria-label="Vídeo oficial do CareLink SP"
              className="w-full aspect-[9/16] max-h-[76dvh] object-contain bg-[#f7f4fc]"
            />
          ) : (
            <iframe
              src={safeExternalUrl}
              title="Vídeo oficial CareLink SP"
              allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="w-full aspect-video max-h-[70dvh] border-0"
            />
          )}
        </div>

        <div
          className={`w-full mt-3.5 flex flex-wrap items-center justify-between gap-2 ${
            isDirectMedia ? 'max-w-[23.5rem]' : 'max-w-4xl'
          }`}
        >
          <a
            href={videoShareBundle.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => onTrackShare?.()}
            className="min-h-[44px] inline-flex items-center gap-2 px-4 rounded-full bg-[#2b7444] text-white text-xs font-semibold hover:opacity-95"
          >
            <MessageCircle className="w-4 h-4" />
            <span>WhatsApp</span>
          </a>
          <div className="flex flex-wrap items-center gap-2">
            {onSecondaryCta && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onSecondaryCta();
                }}
                className="min-h-[44px] px-4 rounded-full bg-[#1e1927] border border-[#393346] text-white text-xs font-semibold hover:border-[#c8b1ec] cursor-pointer"
              >
                Encontrar cuidado
              </button>
            )}
            {onPrimaryCta && !isDirectMedia && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onPrimaryCta();
                }}
                className="min-h-[44px] px-5 rounded-full bg-[#c8b1ec] text-[#120f18] text-xs font-bold hover:bg-[#ded0f6] cursor-pointer"
              >
                Fazer meu cadastro
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const currentScene = STORY_SCENES[sceneIndex];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Como o CareLink funciona — Passo a passo"
      style={{ '--story-duration': `${STORY_SECONDS}s` } as React.CSSProperties}
      className={`fixed inset-0 z-50 bg-[#2f2640]/55 backdrop-blur-md flex items-center justify-center p-0 sm:p-4 ${
        paused ? 'carelink-story-paused' : ''
      }`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {/* Light Lavender 4-Step Guide Container */}
      <div className="relative w-full h-[100dvh] sm:h-[min(45rem,92dvh)] sm:w-[min(27rem,95vw)] sm:rounded-[30px] bg-[#faf8ff] dark:bg-[#16121f] text-[#2f2640] dark:text-[#f1eff6] border border-[#ebe6f3] dark:border-[#393346] shadow-[0_24px_64px_rgba(47,38,64,0.28)] grid grid-rows-[auto_1fr_auto] overflow-hidden">
        {/* Top Progress Bars + Mode Tabs + Counter */}
        <div className="relative z-20 px-4 pt-3.5 pb-2.5 space-y-3 bg-[#faf8ff]/95 dark:bg-[#16121f]/95 border-b border-[#ebe6f3]/70 dark:border-[#393346]">
          <div className="flex items-center gap-1.5" aria-hidden="true">
            {STORY_SCENES.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                aria-label={`Ir para etapa ${idx + 1}`}
                onClick={() => goScene(idx)}
                className="h-1.5 flex-1 rounded-full bg-[#e6dff5] dark:bg-[#2c2539] overflow-hidden cursor-pointer"
              >
                {idx < sceneIndex && <span className="block h-full w-full bg-[#785daa] dark:bg-[#c8b1ec]" />}
                {idx === sceneIndex && (
                  <span
                    key={`bar-${sceneIndex}`}
                    onAnimationEnd={() => {
                      if (!paused && !isLastScene) goScene(sceneIndex + 1);
                    }}
                    className={`block h-full w-full bg-[#785daa] dark:bg-[#c8b1ec] ${
                      paused ? 'w-1/2' : 'carelink-story-bar'
                    }`}
                  />
                )}
              </button>
            ))}
          </div>

          <div className="flex items-center justify-between gap-2">
            {safeExternalUrl ? (
              <div className="inline-flex p-0.5 rounded-full bg-[#f3edfd] dark:bg-[#272133] border border-[#ebe6f3] dark:border-[#393346]">
                <button
                  type="button"
                  onClick={() => setPlayerMode('video')}
                  className="min-h-[40px] px-3 rounded-full text-xs font-semibold text-[#5a4e70] dark:text-[#bab3cb] hover:text-[#2f2640] dark:hover:text-white inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Video className="w-3.5 h-3.5" />
                  <span>Vídeo (31s)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPlayerMode('stories')}
                  className="min-h-[40px] px-3 rounded-full text-xs font-bold bg-[#785daa] text-white cursor-pointer whitespace-nowrap"
                >
                  Passo a passo
                </button>
              </div>
            ) : (
              <span className="text-xs font-bold text-[#64498f] dark:text-[#ded0f6] inline-flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Passo a passo</span>
              </span>
            )}

            <div className="flex items-center gap-1.5 shrink-0">
              <span className="font-mono text-xs font-bold text-[#64498f] dark:text-[#c8b1ec] tabular-nums pr-0.5">
                0{sceneIndex + 1}/0{STORY_SCENES.length}
              </span>
              <button
                type="button"
                onClick={() => setPaused((p) => !p)}
                aria-label={paused ? 'Ativar avanço automático' : 'Pausar avanço automático'}
                title={paused ? 'Play' : 'Pausar'}
                className="min-h-[40px] px-2.5 rounded-full bg-white dark:bg-[#272133] border border-[#ebe6f3] dark:border-[#393346] text-[#2f2640] dark:text-white flex items-center justify-center gap-1 text-[11px] font-semibold hover:border-[#785daa] cursor-pointer"
              >
                {paused ? (
                  <>
                    <Play className="w-3.5 h-3.5 translate-x-[1px] fill-current text-[#785daa] dark:text-[#c8b1ec]" />
                    <span className="hidden xs:inline">Play</span>
                  </>
                ) : (
                  <>
                    <Pause className="w-3.5 h-3.5 fill-current text-[#785daa] dark:text-[#c8b1ec]" />
                    <span className="hidden xs:inline">Pausar</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="Fechar"
                className="w-11 h-11 rounded-full bg-white dark:bg-[#272133] border border-[#ebe6f3] dark:border-[#393346] text-[#2f2640] dark:text-white flex items-center justify-center hover:border-[#785daa] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Clean Centered Lavender Stage */}
        <div
          key={`stage-${sceneIndex}`}
          className="relative flex items-center justify-center px-4 sm:px-5 py-3 overflow-y-auto carelink-slim-scroll"
        >
          {/* Etapa 01: Encontre e confira o selo (sem PII) */}
          {sceneIndex === 0 && (
            <div className="carelink-story-enter w-full max-w-[21rem] rounded-[26px] overflow-hidden bg-white dark:bg-[#1e1927] border border-[#ebe6f3] dark:border-[#393346] shadow-[0_14px_34px_-18px_rgba(47,38,64,0.2)]">
              <div className="relative aspect-[4/3.6] overflow-hidden bg-[#f3edfd] dark:bg-[#272133]">
                <img
                  src="/src/assets/images/pro_mariana_s_1797696362280.webp"
                  alt="Mariana S., enfermeira de exemplo"
                  className="w-full h-full object-cover object-top"
                />
                <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#2f2640]/85 via-[#2f2640]/35 to-transparent" />
                <div className="absolute top-3 left-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#2b7444] text-white text-xs font-bold shadow-sm">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Documento conferido</span>
                </div>
                <div className="absolute inset-x-4 bottom-3">
                  <p className="font-display text-xl font-extrabold text-white">Mariana S.</p>
                  <p className="text-xs text-[#f3edfd]">Enfermeira · Moema, Zona Sul</p>
                </div>
              </div>
              <div className="p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold text-[#2f2640] dark:text-[#f1eff6]">
                    Turnos livres na região
                  </p>
                  <span className="text-[11px] font-medium text-[#645b76] dark:text-[#bab3cb]">
                    Sem expor CPF ou telefone
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {['Seg · Dia', 'Qua · Dia', 'Sex · Noite', 'Sáb · Dia'].map((slot) => (
                    <span
                      key={slot}
                      className="px-2.5 py-1 rounded-full bg-[#f3edfd] dark:bg-[#3b304f] text-[#64498f] dark:text-[#ded0f6] text-[11px] font-semibold"
                    >
                      {slot}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Etapa 02: Converse e conheça por vídeo */}
          {sceneIndex === 1 && (
            <div className="carelink-story-enter w-full max-w-[21.5rem] space-y-3">
              <div className="rounded-[24px] bg-white dark:bg-[#1e1927] border border-[#ebe6f3] dark:border-[#393346] p-4 shadow-[0_14px_34px_-18px_rgba(47,38,64,0.18)] space-y-3">
                <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#ebe6f3] dark:border-[#393346]">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <img
                      src="/src/assets/images/pro_mariana_s_1797696362280_400w.webp"
                      alt="Mariana S."
                      className="w-10 h-10 rounded-full object-cover object-top shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#2f2640] dark:text-white truncate">
                        Mariana S.
                      </p>
                      <p className="text-[11px] text-[#645b76] dark:text-[#bab3cb] truncate">
                        Conversa protegida no aplicativo
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#f3edfd] dark:bg-[#3b304f] text-[#64498f] dark:text-[#ded0f6] text-[11px] font-bold shrink-0">
                    <Video className="w-3.5 h-3.5" />
                    <span>15 min</span>
                  </span>
                </div>

                <div className="space-y-2 text-xs">
                  <div className="max-w-[85%] ml-auto rounded-2xl rounded-tr-sm bg-[#ede6fa] dark:bg-[#3b304f] text-[#2f2640] dark:text-white px-3.5 py-2.5">
                    Oi Mariana, podemos fazer uma chamada rápida de vídeo para combinar o cuidado?
                  </div>
                  <div className="max-w-[88%] rounded-2xl rounded-tl-sm bg-[#faf8ff] dark:bg-[#272133] border border-[#ebe6f3] dark:border-[#393346] text-[#2f2640] dark:text-[#f1eff6] px-3.5 py-2.5">
                    Claro! Tenho horário hoje às 14h aqui pela entrevista em vídeo, sem precisar passar telefone.
                  </div>
                </div>

                <div className="rounded-xl bg-[#e6f5eb] dark:bg-[#1a3124] px-3 py-2 flex items-center gap-2 text-[11px] font-semibold text-[#2b7444] dark:text-[#6fdd97]">
                  <Lock className="w-3.5 h-3.5 shrink-0" />
                  <span>Contato pessoal preservado durante toda a conversa</span>
                </div>
              </div>
            </div>
          )}

          {/* Etapa 03: Combine dia, turno e valor (sem comissão · Aguardando -> Aceito) */}
          {sceneIndex === 2 && (
            <div className="carelink-story-enter w-full max-w-[21.5rem] space-y-3">
              <div className="rounded-[24px] bg-white dark:bg-[#1e1927] border border-[#ebe6f3] dark:border-[#393346] p-4 shadow-[0_14px_34px_-18px_rgba(47,38,64,0.18)] space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-[#64498f] dark:text-[#c8b1ec]">
                    Proposta direta · R$ 0 comissão
                  </span>
                  <button
                    type="button"
                    onClick={() => setScene3Accepted((prev) => !prev)}
                    className={`px-3 py-1 rounded-full text-[11px] font-bold inline-flex items-center gap-1 transition-all duration-300 cursor-pointer ${
                      scene3Accepted
                        ? 'bg-[#e6f5eb] text-[#2b7444] dark:bg-[#1a3124] dark:text-[#6fdd97]'
                        : 'bg-[#ffe9e3] text-[#a84532] dark:bg-[#3a1f1b] dark:text-[#ffb4a4]'
                    }`}
                  >
                    {scene3Accepted ? (
                      <>
                        <Check className="w-3 h-3" />
                        <span>Aceito</span>
                      </>
                    ) : (
                      <span>Aguardando</span>
                    )}
                  </button>
                </div>

                <div className="rounded-2xl bg-[#faf8ff] dark:bg-[#272133] border border-[#ebe6f3] dark:border-[#393346] p-3.5 space-y-1.5">
                  <p className="font-display text-base font-extrabold text-[#2f2640] dark:text-white tabular-nums">
                    Quinta · 07h às 19h · R$ 280 direto
                  </p>
                  <p className="text-xs text-[#5a4e70] dark:text-[#bab3cb]">
                    Moema · Pagamento combinado direto entre vocês, sem desconto da plataforma.
                  </p>
                </div>

                <div className="flex items-center justify-between gap-2 text-[11px] text-[#645b76] dark:text-[#bab3cb]">
                  <span>Aguardando → Aceito</span>
                  <span className="font-semibold text-[#2b7444] dark:text-[#6fdd97]">
                    100% do valor vai para quem cuida
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Etapa 04: Confirmação na chegada — Pareamento visual 08 10 nas duas telas */}
          {sceneIndex === 3 && (
            <div className="carelink-story-enter carelink-wallet-stage w-full max-w-[20.5rem]">
              <div className="carelink-wallet-flip relative w-full h-[20.5rem]">
                {/* Front Face */}
                <div className="carelink-wallet-face absolute inset-0 rounded-[28px] bg-white dark:bg-[#1e1927] border border-[#ebe6f3] dark:border-[#393346] p-5 flex flex-col justify-between shadow-[0_18px_40px_-20px_rgba(47,38,64,0.22)]">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#64498f] dark:text-[#c8b1ec]">
                      Carteira do encontro
                    </span>
                    <Lock className="w-4 h-4 text-[#785daa] dark:text-[#c8b1ec]" />
                  </div>
                  <div className="space-y-2 text-center">
                    <img
                      src="/src/assets/images/pro_mariana_s_1797696362280_400w.webp"
                      alt="Mariana S."
                      className="w-20 h-20 rounded-full object-cover object-top mx-auto ring-2 ring-[#b7a2e0]"
                    />
                    <p className="font-display text-lg font-extrabold text-[#2f2640] dark:text-white">
                      Mariana S.
                    </p>
                    <p className="text-xs text-[#645b76] dark:text-[#bab3cb]">
                      Enfermeira · Chegada combinada às 07h
                    </p>
                  </div>
                  <p className="text-[11px] text-center font-semibold text-[#785daa] dark:text-[#c8b1ec]">
                    Conferindo número igual nas duas telas...
                  </p>
                </div>

                {/* Back Face (Dual Screen Match 08 10) */}
                <div className="carelink-wallet-face carelink-wallet-back absolute inset-0 rounded-[28px] bg-gradient-to-br from-[#f3edfd] via-[#ffffff] to-[#e6f5eb] dark:from-[#272133] dark:via-[#1e1927] dark:to-[#1a3124] border border-[#d6c6f5] dark:border-[#6fdd97]/40 p-5 flex flex-col justify-between shadow-[0_18px_40px_-20px_rgba(47,38,64,0.24)]">
                  <div className="flex items-center justify-between text-xs text-[#2b7444] dark:text-[#6fdd97]">
                    <span className="font-bold">Confirmação na chegada</span>
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="rounded-2xl bg-white dark:bg-[#1e1927] border border-[#ebe6f3] dark:border-[#393346] p-3 text-center space-y-1">
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#645b76] dark:text-[#bab3cb]">
                        <Smartphone className="w-3 h-3" />
                        <span>Sua tela</span>
                      </span>
                      <p className="font-mono text-2xl font-extrabold tracking-[0.14em] text-[#2f2640] dark:text-white tabular-nums">
                        08 10
                      </p>
                    </div>
                    <div className="rounded-2xl bg-white dark:bg-[#1e1927] border border-[#ebe6f3] dark:border-[#393346] p-3 text-center space-y-1">
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#645b76] dark:text-[#bab3cb]">
                        <Smartphone className="w-3 h-3" />
                        <span>Profissional</span>
                      </span>
                      <p className="font-mono text-2xl font-extrabold tracking-[0.14em] text-[#2b7444] dark:text-[#6fdd97] tabular-nums">
                        08 10
                      </p>
                    </div>
                  </div>
                  <p className="text-xs text-center font-medium text-[#2f2640] dark:text-[#ded0f6]">
                    Número igual nas duas telas: família e profissional confirmam na hora da chegada.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Bottom Step Narration + Navigation Controls */}
        <div className="relative z-20 px-4 sm:px-5 pt-3 pb-4 pb-safe bg-white/95 dark:bg-[#1e1927]/95 border-t border-[#ebe6f3] dark:border-[#393346] space-y-3">
          <div className="space-y-1">
            <p className="text-xs font-bold text-[#785daa] dark:text-[#c8b1ec]">
              {currentScene.stepLabel}
            </p>
            <p aria-live="polite" className="text-sm sm:text-[15px] font-semibold leading-snug text-[#2f2640] dark:text-white">
              {currentScene.fala}
            </p>
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => goScene(sceneIndex - 1)}
                disabled={sceneIndex === 0}
                aria-label="Voltar etapa anterior"
                className="w-11 h-11 rounded-full bg-[#faf8ff] dark:bg-[#272133] border border-[#ebe6f3] dark:border-[#393346] text-[#2f2640] dark:text-[#ded0f6] hover:border-[#785daa] disabled:opacity-40 flex items-center justify-center cursor-pointer disabled:cursor-default shrink-0"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              {isLastScene ? (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    (onSecondaryCta ?? onPrimaryCta)?.();
                  }}
                  className="min-h-[44px] px-4 sm:px-5 rounded-full carelink-pastel-cta text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <span>Escolher os turnos</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => goScene(sceneIndex + 1)}
                  className="min-h-[44px] px-4 sm:px-5 rounded-full carelink-pastel-cta text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <span>Próxima etapa</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              )}
            </div>

            <a
              href={videoShareBundle.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => onTrackShare?.()}
              className="min-h-[44px] px-3 rounded-full bg-[#e6f5eb] dark:bg-[#1a3124] inline-flex items-center gap-1.5 text-xs text-[#2b7444] dark:text-[#6fdd97] font-bold hover:opacity-90 shrink-0"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>WhatsApp</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
