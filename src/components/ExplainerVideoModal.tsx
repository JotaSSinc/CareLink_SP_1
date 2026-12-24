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

  if (variant === 'compact') {
    return (
      <button
        type="button"
        onClick={() => onClick('stories')}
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
        onClick={() => onClick('stories')}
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
      onClick={() => onClick('stories')}
      className="group flex w-full items-center justify-between gap-4 rounded-[24px] border border-[#ebe6f3] dark:border-[#393346] bg-white dark:bg-[#1e1927] p-4 text-left carelink-surface transition-all hover:border-[#785daa]/50 active:scale-[0.99] sm:p-5 cursor-pointer"
    >
      <div className="flex min-w-0 items-center gap-3.5 sm:gap-4">
        {isDirectVideo && safeVideoUrl ? (
          <div className="relative aspect-video w-24 shrink-0 overflow-hidden rounded-2xl bg-[#120f18] text-white sm:w-28">
            <video
              src={safeVideoUrl}
              muted
              playsInline
              preload="metadata"
              aria-hidden="true"
              className="h-full w-full object-cover opacity-90"
            />
            <span className="absolute inset-0 flex items-center justify-center bg-[#120f18]/35">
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
            Apresentação animada · 24s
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
        Ver em 24s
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

const STORY_DAYS = [
  { dia: 'Seg', num: '12', tapped: false, order: -1 },
  { dia: 'Ter', num: '13', tapped: true, order: 0 },
  { dia: 'Qua', num: '14', tapped: false, order: -1 },
  { dia: 'Qui', num: '15', tapped: true, order: 1 },
  { dia: 'Sex', num: '16', tapped: true, order: 2 },
  { dia: 'Sáb', num: '17', tapped: false, order: -1 },
  { dia: 'Dom', num: '18', tapped: false, order: -1 },
];

const STORY_SCENES = [
  {
    id: 'quem-cuida',
    fala: 'Quem cuida marca os turnos em que trabalha e passa pela conferência do documento.',
  },
  {
    id: 'semana',
    fala: 'Você toca nos dias e noites que precisa e vê quem atende perto.',
  },
  {
    id: 'combinado',
    fala: 'O pedido vai com dia, turno e valor. A resposta chega na conversa, e o CareLink não desconta nada.',
  },
  {
    id: 'carteira',
    fala: 'Na chegada, confiram a carteira. O número é igual nas duas telas.',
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
  const [paused, setPaused] = useState(false);
  const [scene3Accepted, setScene3Accepted] = useState(false);

  useEffect(() => {
    if (!open) return;
    setPlayerMode(initialMode);
    setSceneIndex(0);
    setScene3Accepted(false);
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    setPaused(Boolean(reduced));
  }, [open, initialMode]);

  useEffect(() => {
    if (!open || playerMode !== 'stories' || sceneIndex !== 2) {
      setScene3Accepted(false);
      return;
    }
    if (paused) return;
    setScene3Accepted(false);
    const timer = window.setTimeout(() => setScene3Accepted(true), 1750);
    return () => window.clearTimeout(timer);
  }, [open, playerMode, sceneIndex, paused]);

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
        <div className="w-full max-w-4xl flex items-center justify-between gap-3 mb-3">
          <div className="inline-flex p-1 rounded-full bg-[#1e1927] border border-[#393346]">
            <button
              type="button"
              onClick={() => setPlayerMode('stories')}
              className="min-h-[40px] px-4 rounded-full text-xs font-semibold text-[#bab3cb] hover:text-white cursor-pointer"
            >
              História animada (24s)
            </button>
            <button
              type="button"
              onClick={() => setPlayerMode('video')}
              className="min-h-[40px] px-4 rounded-full text-xs font-semibold bg-[#785daa] text-white cursor-pointer"
            >
              Vídeo oficial
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar o vídeo"
            className="w-11 h-11 rounded-full bg-[#1e1927] border border-[#393346] text-white flex items-center justify-center hover:border-[#c8b1ec] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="w-full max-w-4xl rounded-[24px] overflow-hidden bg-[#0b0910] border border-[#393346] shadow-2xl">
          {isDirectMedia ? (
            <video
              src={safeExternalUrl}
              controls
              autoPlay
              playsInline
              onEnded={() => setPlayerMode('stories')}
              aria-label="Vídeo oficial do CareLink SP"
              className="w-full aspect-video max-h-[70dvh] object-contain"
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

        <div className="w-full max-w-4xl mt-4 flex flex-wrap items-center justify-between gap-3">
          <a
            href={videoShareBundle.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => onTrackShare?.()}
            className="min-h-[44px] inline-flex items-center gap-2 px-4 rounded-full bg-[#2b7444] text-white text-xs font-semibold hover:opacity-95"
          >
            <MessageCircle className="w-4 h-4" />
            <span>Enviar no WhatsApp</span>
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
                Ver quem atende
              </button>
            )}
            {onPrimaryCta && (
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

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Como o CareLink funciona"
      style={{ '--story-duration': `${STORY_SECONDS}s` } as React.CSSProperties}
      className={`fixed inset-0 z-50 bg-[#0e0b15]/95 backdrop-blur-md flex items-center justify-center p-0 sm:p-4 ${
        paused ? 'carelink-story-paused' : ''
      }`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {/* Smartphone 9:16 Stories Stage */}
      <div className="relative w-full h-[100dvh] sm:h-[min(46rem,92dvh)] sm:w-[min(26.5rem,94vw)] sm:rounded-[30px] bg-[#120f18] text-[#f1eff6] border border-[#393346] shadow-[0_24px_70px_rgba(0,0,0,0.65)] grid grid-rows-[auto_1fr_auto] overflow-hidden">
        {/* Top Progress Bars + Controls */}
        <div className="relative z-20 px-4 pt-3.5 pb-2 space-y-3 bg-gradient-to-b from-[#120f18] via-[#120f18]/85 to-transparent">
          <div className="flex items-center gap-1.5" aria-hidden="true">
            {STORY_SCENES.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                aria-label={`Ir para cena ${idx + 1}`}
                onClick={() => goScene(idx)}
                className="h-1.5 flex-1 rounded-full bg-white/20 overflow-hidden cursor-pointer"
              >
                {idx < sceneIndex && <span className="block h-full w-full bg-[#ded0f6]" />}
                {idx === sceneIndex && (
                  <span
                    key={`bar-${sceneIndex}`}
                    onAnimationEnd={() => {
                      if (!isLastScene) goScene(sceneIndex + 1);
                    }}
                    className="block h-full w-full bg-[#ded0f6] carelink-story-bar"
                  />
                )}
              </button>
            ))}
          </div>

          <div className="flex items-center justify-between gap-2">
            {safeExternalUrl ? (
              <div className="inline-flex p-0.5 rounded-full bg-[#1e1927] border border-[#393346]">
                <button
                  type="button"
                  onClick={() => setPlayerMode('stories')}
                  className="min-h-[44px] px-3.5 rounded-full text-xs font-semibold bg-[#785daa] text-white cursor-pointer"
                >
                  Cenas (24s)
                </button>
                <button
                  type="button"
                  onClick={() => setPlayerMode('video')}
                  className="min-h-[44px] px-3.5 rounded-full text-xs font-semibold text-[#bab3cb] hover:text-white inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Video className="w-3.5 h-3.5" />
                  <span>Vídeo</span>
                </button>
              </div>
            ) : (
              <span className="text-xs font-semibold text-[#ded0f6] inline-flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Como funciona</span>
              </span>
            )}

            <div className="flex items-center gap-1.5">
              <span className="font-mono text-[11px] font-semibold text-[#bab3cb] tabular-nums pr-1">
                0{sceneIndex + 1}/0{STORY_SCENES.length}
              </span>
              <button
                type="button"
                onClick={() => setPaused((p) => !p)}
                aria-label={paused ? 'Continuar' : 'Pausar'}
                className="w-11 h-11 rounded-full bg-[#1e1927]/90 border border-[#393346] text-white flex items-center justify-center hover:border-[#c8b1ec] cursor-pointer"
              >
                {paused ? (
                  <Play className="w-4 h-4 translate-x-[1px] fill-current" />
                ) : (
                  <Pause className="w-4 h-4 fill-current" />
                )}
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="Fechar"
                className="w-11 h-11 rounded-full bg-[#1e1927]/90 border border-[#393346] text-white flex items-center justify-center hover:border-[#c8b1ec] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Left / Right Invisible Tap Zones */}
        <button
          type="button"
          onClick={() => goScene(sceneIndex - 1)}
          disabled={sceneIndex === 0}
          aria-label="Cena anterior"
          className="absolute left-0 top-20 bottom-44 w-[28%] z-10 cursor-pointer disabled:hidden"
        />
        <button
          type="button"
          onClick={() => goScene(sceneIndex + 1)}
          disabled={isLastScene}
          aria-label="Próxima cena"
          className="absolute right-0 top-20 bottom-44 w-[58%] z-10 cursor-pointer disabled:hidden"
        />

        {/* Animated Scene Stage */}
        <div
          key={`stage-${sceneIndex}`}
          className="relative flex items-center justify-center px-5 py-2 overflow-hidden"
        >
          {/* Cena 1: Profissional com foto viva + documento conferido */}
          {sceneIndex === 0 && (
            <div className="carelink-story-enter w-full max-w-[20.5rem] rounded-[26px] overflow-hidden bg-[#1e1927] border border-[#393346] shadow-2xl">
              <div className="relative aspect-[4/4.2] overflow-hidden bg-[#2b223d]">
                <img
                  src="/src/assets/images/pro_mariana_s_1797696362280.webp"
                  alt="Mariana S., enfermeira de exemplo"
                  className="w-full h-full object-cover object-top carelink-ambient-breathe"
                />
                <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#120f18] via-[#120f18]/55 to-transparent" />
                <div className="absolute top-3 left-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#2b7444] text-white text-xs font-bold shadow-md carelink-reel-item">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Documento conferido</span>
                </div>
                <div className="absolute inset-x-4 bottom-3">
                  <p className="font-display text-xl font-extrabold text-white">Mariana S.</p>
                  <p className="text-xs text-[#ded0f6]">Enfermeira · Moema, Zona Sul</p>
                </div>
              </div>
              <div className="p-4 space-y-2.5">
                <p className="text-xs font-semibold text-[#bab3cb]">Turnos livres marcados</p>
                <div className="flex flex-wrap gap-1.5">
                  {['Seg · Dia', 'Qua · Dia', 'Sex · Noite', 'Sáb · Dia'].map((slot, i) => (
                    <span
                      key={slot}
                      style={{ animationDelay: `${220 + i * 110}ms` }}
                      className="carelink-reel-item px-2.5 py-1 rounded-full bg-[#3b304f] text-[#ded0f6] text-[11px] font-semibold"
                    >
                      {slot}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Cena 2: Calendário 7 dias com toques animados + profissionais aparecendo */}
          {sceneIndex === 1 && (
            <div className="carelink-story-enter w-full max-w-[21.5rem] space-y-3.5">
              <div className="rounded-[24px] bg-[#1e1927] border border-[#393346] p-4 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-white">Toque nos dias e turnos</span>
                  <span className="text-[#c8b1ec] font-mono">Moema · SP</span>
                </div>
                <div className="grid grid-cols-7 gap-1.5">
                  {STORY_DAYS.map((d) => (
                    <div key={d.dia} className="flex flex-col items-center gap-1.5 text-center">
                      <span className="text-[11px] text-[#bab3cb]">{d.dia}</span>
                      <span className="font-mono text-sm font-bold text-white tabular-nums">
                        {d.num}
                      </span>
                      <span
                        className={`w-full h-11 rounded-xl border text-[10px] font-bold flex items-center justify-center ${
                          d.tapped
                            ? 'carelink-tap-tile carelink-tap-ripple text-[#bab3cb]'
                            : 'bg-[#272133] border-[#393346] text-[#bab3cb]'
                        }`}
                        style={
                          d.tapped
                            ? ({ '--tap-order': d.order } as React.CSSProperties)
                            : undefined
                        }
                      >
                        Dia
                      </span>
                      <span className="w-full h-10 rounded-xl bg-[#191522] border border-[#393346] text-[10px] text-[#bab3cb] flex items-center justify-center">
                        Noite
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                {[
                  {
                    name: 'Beatriz M.',
                    sub: 'Cuidadora · 4 min de Moema',
                    img: '/src/assets/images/pro_beatriz_m_1797696363144_400w.webp',
                    delay: '2200ms',
                  },
                  {
                    name: 'Rafael C.',
                    sub: 'Técnico em enfermagem · 7 min',
                    img: '/src/assets/images/pro_rafael_c_1797696363604_400w.webp',
                    delay: '2450ms',
                  },
                ].map((pro) => (
                  <div
                    key={pro.name}
                    style={{ animationDelay: pro.delay }}
                    className="carelink-reel-item flex items-center gap-3 rounded-2xl bg-[#1e1927] border border-[#393346] px-3.5 py-2.5"
                  >
                    <img
                      src={pro.img}
                      alt={pro.name}
                      className="w-10 h-10 rounded-full object-cover object-top shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-white truncate">{pro.name}</p>
                      <p className="text-[11px] text-[#bab3cb] truncate">{pro.sub}</p>
                    </div>
                    <span className="text-[11px] font-bold text-[#6fdd97]">Livre</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Cena 3: Proposta pendente -> aceita + chat direto sem taxa */}
          {sceneIndex === 2 && (
            <div className="carelink-story-enter w-full max-w-[21rem] space-y-3">
              <div className="rounded-[24px] bg-[#272133] border border-[#393346] p-4 space-y-2.5 shadow-xl">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-[#ded0f6]">O combinado · Sem taxa</span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold inline-flex items-center gap-1 transition-all duration-300 ${
                      scene3Accepted
                        ? 'bg-[#ddf6e4] text-[#2b7444]'
                        : 'bg-[#ffe9e3] text-[#a84532]'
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
                  </span>
                </div>
                <p className="font-display text-base font-bold text-white">
                  Quinta · 07h às 19h · R$ 280 direto
                </p>
                <p className="text-xs text-[#bab3cb]">
                  Moema · Pagamento combinado direto, R$ 0 descontado.
                </p>
              </div>

              <div
                style={{ animationDelay: '2150ms' }}
                className="carelink-reel-item max-w-[88%] rounded-2xl rounded-tl-sm bg-[#1e1927] border border-[#393346] px-4 py-3 text-xs space-y-1"
              >
                <p className="font-bold text-[#c8b1ec]">Mariana S.</p>
                <p className="text-[#f1eff6]">Combinado. Chego 15 minutos antes.</p>
              </div>

              <div
                style={{ animationDelay: '3100ms' }}
                className="carelink-reel-item max-w-[78%] ml-auto rounded-2xl rounded-tr-sm bg-[#4d3f69] text-white px-4 py-3 text-xs space-y-1"
              >
                <p className="font-bold text-[#ded0f6]">Você</p>
                <p>Obrigado, até lá!</p>
              </div>
            </div>
          )}

          {/* Cena 4: Carteira do Encontro 3D flip revelando o código mútuo */}
          {sceneIndex === 3 && (
            <div className="carelink-story-enter carelink-wallet-stage w-full max-w-[19.5rem]">
              <div className="carelink-wallet-flip relative w-full h-[22rem]">
                {/* Front Face */}
                <div className="carelink-wallet-face absolute inset-0 rounded-[28px] bg-gradient-to-br from-[#3b304f] via-[#272133] to-[#1e1927] border border-[#c8b1ec]/35 p-6 flex flex-col justify-between shadow-2xl">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#ded0f6]">Carteira do encontro</span>
                    <Lock className="w-4 h-4 text-[#c8b1ec]" />
                  </div>
                  <div className="space-y-2 text-center">
                    <img
                      src="/src/assets/images/pro_mariana_s_1797696362280_400w.webp"
                      alt="Mariana S."
                      className="w-20 h-20 rounded-full object-cover object-top mx-auto ring-2 ring-[#c8b1ec]"
                    />
                    <p className="font-display text-lg font-extrabold text-white">Mariana S.</p>
                    <p className="text-xs text-[#bab3cb]">Enfermeira · Chegada às 07h</p>
                  </div>
                  <p className="text-[11px] text-center text-[#c8b1ec]">
                    Virando para conferir o código...
                  </p>
                </div>

                {/* Back Face (3D Revealed) */}
                <div className="carelink-wallet-face carelink-wallet-back absolute inset-0 rounded-[28px] bg-gradient-to-br from-[#2b7444] via-[#1f4d31] to-[#120f18] border border-[#6fdd97]/50 p-6 flex flex-col justify-between shadow-2xl">
                  <div className="flex items-center justify-between text-xs text-[#ddf6e4]">
                    <span className="font-bold">Número do encontro</span>
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                  <div className="rounded-2xl bg-black/30 border border-[#6fdd97]/40 py-5 px-4 text-center space-y-1">
                    <p className="text-[11px] uppercase tracking-wider text-[#ddf6e4]">
                      Igual nas duas telas
                    </p>
                    <p className="font-mono text-4xl font-extrabold tracking-[0.16em] text-white tabular-nums">
                      08 10
                    </p>
                  </div>
                  <p className="text-xs text-center text-[#ddf6e4]">
                    Família e profissional confirmam na portaria sem dúvida.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Bottom Narration & Action */}
        <div className="relative z-20 px-5 pt-3 pb-5 pb-safe bg-gradient-to-t from-[#120f18] via-[#120f18]/95 to-transparent space-y-4">
          <p aria-live="polite" className="text-lg sm:text-[20px] font-bold leading-snug text-white">
            {STORY_SCENES[sceneIndex].fala}
          </p>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              {sceneIndex > 0 && (
                <button
                  type="button"
                  onClick={() => goScene(sceneIndex - 1)}
                  aria-label="Voltar cena anterior"
                  className="w-11 h-11 rounded-full bg-[#1e1927] border border-[#393346] text-[#ded0f6] hover:border-[#c8b1ec] flex items-center justify-center cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
              )}
              {isLastScene ? (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    (onSecondaryCta ?? onPrimaryCta)?.();
                  }}
                  className="min-h-[46px] px-5 rounded-full bg-[#c8b1ec] hover:bg-[#ded0f6] text-[#120f18] text-sm font-bold cursor-pointer"
                >
                  Escolher os turnos
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => goScene(sceneIndex + 1)}
                  className="min-h-[44px] px-4 rounded-full bg-[#1e1927] border border-[#393346] text-[#ded0f6] text-xs font-semibold hover:border-[#c8b1ec] inline-flex items-center gap-1 cursor-pointer"
                >
                  <span>Próxima cena</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-3 text-[11px] text-[#bab3cb]">
              <a
                href={videoShareBundle.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => onTrackShare?.()}
                className="min-h-[44px] inline-flex items-center gap-1 text-[#6fdd97] font-semibold hover:underline"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>WhatsApp</span>
              </a>
              <span>Pessoas fictícias</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
