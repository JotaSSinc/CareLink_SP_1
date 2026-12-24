import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Moon,
  Pause,
  Play,
  RotateCcw,
  Sun,
  Video,
  X,
} from 'lucide-react';
import type { CareLinkEntryMode } from '../lib/qualityMetrics';
import { O3_ASSETS } from '../assets/o3Assets';
import { BrandWordmark } from './BrandLogo';
import { PrivacyShieldCanvas } from './PrivacyShieldCanvas';

const HERO_NURSE_POSTER = '/src/assets/images/nurse_invite_hero_1797698667468.webp';
const HERO_AMBIENT_VIDEO = '/assets/aistudio/gemini_generated_video_733b87ca_679182d8.mp4';

interface WelcomeGateViewProps {
  onSelectMode: (mode: CareLinkEntryMode) => void;
  onOpenHowItWorks: (initialMode?: 'stories' | 'video') => void;
  onOpenExecutiveHub?: () => void;
  theme?: 'light' | 'dark';
  onToggleTheme?: () => void;
}

export function WelcomeGateView({
  onSelectMode,
  onOpenHowItWorks,
  onOpenExecutiveHub,
  theme = 'light',
  onToggleTheme,
}: WelcomeGateViewProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [ambientPlaying, setAmbientPlaying] = useState(false);
  const [ambientEnded, setAmbientEnded] = useState(false);
  const [ambientFailed, setAmbientFailed] = useState(false);

  const startAmbientVideo = () => {
    const el = videoRef.current;
    if (!el) return;
    el.muted = true;
    el.playbackRate = 0.72;
    el.play()
      .then(() => {
        setAmbientPlaying(true);
        setAmbientEnded(false);
      })
      .catch(() => {
        setAmbientPlaying(false);
      });
  };

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
      ?.saveData;
    if (!reduced && !saveData) {
      startAmbientVideo();
    }
  }, []);

  const toggleAmbient = () => {
    const el = videoRef.current;
    if (!el) return;
    if (ambientPlaying) {
      el.pause();
      setAmbientPlaying(false);
    } else {
      if (ambientEnded) el.currentTime = 0;
      startAmbientVideo();
    }
  };

  return (
    <div className="min-h-[100dvh] flex flex-col bg-[#fbfaff] dark:bg-[#120f18] editorial-ambient-glow text-[#2f2640] dark:text-[#f1eff6]">
      {/* Full-Viewport Serene Lavanda Editorial Presentation */}
      <section className="relative isolate overflow-hidden min-h-[min(92dvh,840px)] flex flex-col justify-between px-4 sm:px-8 lg:px-14 pt-4 pb-10 sm:py-9 border-b border-[#ebe6f3] dark:border-[#393346]">
        {/* Ambient Nurse Video Backdrop with Right Masking */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
        >
          <div className="absolute inset-y-0 right-0 w-full lg:w-[66%] h-full lg:[mask-image:linear-gradient(90deg,transparent,black_32%)] lg:[-webkit-mask-image:linear-gradient(90deg,transparent,black_32%)]">
            {!ambientFailed ? (
              <video
                ref={videoRef}
                muted
                loop
                playsInline
                preload="metadata"
                poster={HERO_NURSE_POSTER}
                src={HERO_AMBIENT_VIDEO}
                onPlaying={() => {
                  setAmbientPlaying(true);
                  setAmbientEnded(false);
                }}
                onPause={() => setAmbientPlaying(false)}
                onEnded={() => setAmbientEnded(true)}
                onError={() => setAmbientFailed(true)}
                className="w-full h-full object-cover object-[50%_20%] opacity-85 dark:opacity-55"
              />
            ) : (
              <img
                src={HERO_NURSE_POSTER}
                alt=""
                decoding="async"
                fetchPriority="high"
                className="w-full h-full object-cover object-[50%_20%] opacity-85 dark:opacity-55 carelink-ambient-breathe"
              />
            )}
          </div>

          {/* Portrait Soft Lavanda Veil */}
          <div className="lg:hidden absolute inset-0 bg-gradient-to-b from-[#fbfaff]/75 via-[#fbfaff]/42 to-[#fbfaff] dark:from-[#120f18]/82 dark:via-[#120f18]/62 dark:to-[#120f18]" />
          <div className="lg:hidden absolute inset-x-0 bottom-0 h-[62%] bg-gradient-to-t from-[#fbfaff] via-[#fbfaff]/96 to-transparent dark:from-[#120f18] dark:via-[#120f18]/96 dark:to-transparent" />

          {/* Desktop Horizontal Soft Lavanda Veil */}
          <div className="hidden lg:block absolute inset-0 bg-gradient-to-r from-[#fbfaff] via-[#fbfaff]/90 to-transparent dark:from-[#120f18] dark:via-[#120f18]/90 dark:to-transparent" />
          <div className="hidden lg:block absolute inset-0 bg-[radial-gradient(ellipse_55%_60%_at_18%_45%,rgba(251,250,255,0.92),transparent_78%)] dark:bg-[radial-gradient(ellipse_55%_60%_at_18%_45%,rgba(18,15,24,0.92),transparent_78%)]" />
        </div>

        {/* Minimalist Floating Top Controls */}
        <header className="max-w-7xl w-full mx-auto flex items-center justify-between gap-2 sm:gap-4 shrink-0">
          <BrandWordmark size="responsive" priority />

          <div className="inline-flex items-center gap-1.5 sm:gap-2 shrink-0">
            {!ambientFailed && (
              <button
                type="button"
                onClick={toggleAmbient}
                aria-label={
                  ambientPlaying
                    ? 'Pausar abertura'
                    : ambientEnded
                    ? 'Rever abertura'
                    : 'Reproduzir abertura'
                }
                title={ambientPlaying ? 'Pausar fundo' : 'Animar fundo'}
                className="w-11 h-11 rounded-full bg-white/88 dark:bg-[#1e1927]/88 backdrop-blur-md border border-[#ebe6f3] dark:border-[#393346] text-[#2f2640] dark:text-[#f1eff6] hover:border-[#785daa] dark:hover:border-[#c8b1ec] inline-flex items-center justify-center active:scale-[0.95] carelink-spring cursor-pointer shadow-sm"
              >
                {ambientPlaying ? (
                  <Pause className="w-4 h-4 text-[#785daa] dark:text-[#c8b1ec]" />
                ) : ambientEnded ? (
                  <RotateCcw className="w-4 h-4 text-[#785daa] dark:text-[#c8b1ec]" />
                ) : (
                  <Play className="w-4 h-4 text-[#785daa] dark:text-[#c8b1ec] translate-x-[1px]" />
                )}
              </button>
            )}

            {onToggleTheme && (
              <button
                type="button"
                onClick={onToggleTheme}
                aria-label={theme === 'dark' ? 'Alternar para tema claro' : 'Alternar para tema escuro'}
                title={theme === 'dark' ? 'Tema claro' : 'Tema escuro'}
                className="w-11 h-11 rounded-full bg-white/88 dark:bg-[#1e1927]/88 backdrop-blur-md border border-[#ebe6f3] dark:border-[#393346] text-[#2f2640] dark:text-[#f1eff6] hover:border-[#785daa] dark:hover:border-[#c8b1ec] inline-flex items-center justify-center active:scale-[0.95] carelink-spring cursor-pointer shadow-sm"
              >
                {theme === 'dark' ? (
                  <Sun className="w-[18px] h-[18px] text-[#ded0f6]" />
                ) : (
                  <Moon className="w-[18px] h-[18px] text-[#64498f]" />
                )}
              </button>
            )}

            <button
              type="button"
              onClick={() => onSelectMode('familia')}
              aria-label="Ir direto para a lista"
              title="Fechar apresentação e ver profissionais"
              className="w-11 h-11 rounded-full bg-white/88 dark:bg-[#1e1927]/88 backdrop-blur-md border border-[#ebe6f3] dark:border-[#393346] text-[#2f2640] dark:text-[#f1eff6] hover:border-[#785daa] dark:hover:border-[#c8b1ec] inline-flex items-center justify-center active:scale-[0.95] carelink-spring cursor-pointer shadow-sm"
            >
              <X className="w-[18px] h-[18px]" />
            </button>
          </div>
        </header>

        {/* Sculptural Display Headline + 3 Tactile 3D Entry Doors */}
        <div className="max-w-7xl w-full mx-auto my-auto pt-20 sm:pt-14 lg:py-10">
          <div className="max-w-[36rem] space-y-7">
            <div className="space-y-3.5">
              <p className="text-xs font-semibold text-[#785daa] dark:text-[#c8b1ec]">
                São Paulo e Grande ABC · Cuidado direto com você
              </p>
              <h1 className="carelink-title-arrive font-display text-[clamp(2.2rem,4.6vw,3.85rem)] font-extrabold text-[#2f2640] dark:text-[#f1eff6] leading-[1.03] tracking-[-0.03em] text-balance">
                Encontre cuidado{' '}
                <span className="text-[#64498f] dark:text-[#c8b1ec]">perto de você.</span>
              </h1>
              <p className="text-base sm:text-[19px] text-[#2f2640]/88 dark:text-[#f1eff6]/88 leading-relaxed text-pretty max-w-[32rem]">
                Cuidadores e enfermagem para sua família ou clínica. Converse, conheça por vídeo em 15 min e combine sem taxa escondida.
              </p>
            </div>

            {/* 3 Tactile 3D Entry Doors (.e-portas geometry) */}
            <div
              role="group"
              aria-label="Escolha como você quer entrar"
              className="grid grid-cols-2 gap-3"
            >
              {/* Primary Full-Width Tactile Door */}
              <button
                type="button"
                onClick={() => onSelectMode('familia')}
                className="group col-span-2 min-h-[84px] px-4 sm:px-5 py-3.5 rounded-[28px] carelink-gel-emblem text-white flex items-center justify-between gap-4 text-left active:scale-[0.985] carelink-spring cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#785daa] focus-visible:ring-offset-2"
              >
                <span className="flex items-center gap-3.5 min-w-0">
                  <img
                    src={O3_ASSETS.familiaCuidado}
                    alt=""
                    aria-hidden="true"
                    className="carelink-o3 w-[54px] h-[54px] rounded-[18px] shrink-0 ring-1 ring-white/30"
                  />
                  <span className="min-w-0">
                    <strong className="block font-display text-lg sm:text-[21px] font-bold leading-tight">
                      Preciso de cuidado
                    </strong>
                    <span className="block text-xs sm:text-[13px] text-white/90 truncate mt-0.5">
                      Famílias grátis · escolha cuidado, bairro e turno em 3 toques
                    </span>
                  </span>
                </span>
                <ArrowRight className="w-5 h-5 shrink-0 transition-transform duration-200 group-hover:translate-x-1" />
              </button>

              {/* Left Secondary Tactile Door: Profissional */}
              <button
                type="button"
                onClick={() => onSelectMode('profissional')}
                className="group min-h-[80px] px-3.5 sm:px-4 py-3.5 rounded-[24px] bg-white/92 dark:bg-[#1e1927]/92 backdrop-blur-md border border-[#ebe6f3] dark:border-[#393346] hover:border-[#785daa] hover:bg-[#f3edfd] dark:hover:bg-[#2d2440] text-left flex items-center gap-3 shadow-[0_12px_30px_-16px_rgba(47,38,64,0.18)] active:scale-[0.98] carelink-spring cursor-pointer"
              >
                <img
                  src={O3_ASSETS.enfermagemCoren}
                  alt=""
                  aria-hidden="true"
                  className="carelink-o3 w-11 h-11 sm:w-12 sm:h-12 rounded-2xl shrink-0"
                />
                <span className="min-w-0">
                  <strong className="block text-xs sm:text-[15px] font-bold text-[#2f2640] dark:text-[#f1eff6] leading-tight">
                    Trabalho com cuidado
                  </strong>
                  <span className="block text-[11px] sm:text-xs text-[#645b76] dark:text-[#bab3cb] truncate mt-0.5">
                    60 dias grátis · R$ 0 taxa
                  </span>
                </span>
              </button>

              {/* Right Secondary Tactile Door: Clínica / Empresa */}
              <button
                type="button"
                onClick={() => onSelectMode('pj')}
                className="group min-h-[80px] px-3.5 sm:px-4 py-3.5 rounded-[24px] bg-white/92 dark:bg-[#1e1927]/92 backdrop-blur-md border border-[#ebe6f3] dark:border-[#393346] hover:border-[#785daa] hover:bg-[#f3edfd] dark:hover:bg-[#2d2440] text-left flex items-center gap-3 shadow-[0_12px_30px_-16px_rgba(47,38,64,0.18)] active:scale-[0.98] carelink-spring cursor-pointer"
              >
                <img
                  src={O3_ASSETS.clinicaEquipe}
                  alt=""
                  aria-hidden="true"
                  className="carelink-o3 w-11 h-11 sm:w-12 sm:h-12 rounded-2xl shrink-0"
                />
                <span className="min-w-0">
                  <strong className="block text-xs sm:text-[15px] font-bold text-[#2f2640] dark:text-[#f1eff6] leading-tight">
                    Clínica ou empresa
                  </strong>
                  <span className="block text-[11px] sm:text-xs text-[#645b76] dark:text-[#bab3cb] truncate mt-0.5">
                    Escala · R$ 100/mês Dia 1
                  </span>
                </span>
              </button>
            </div>

            {/* Unified Story & Video Bar + Calm Direct Entry */}
            <div className="pt-1 flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex items-center gap-1.5 p-1.5 pr-2.5 rounded-full bg-white/92 dark:bg-[#1e1927]/92 backdrop-blur-md border border-[#ebe6f3] dark:border-[#393346] shadow-[0_10px_28px_-14px_rgba(47,38,64,0.2)]">
                <button
                  type="button"
                  onClick={() => onOpenHowItWorks('stories')}
                  className="group min-h-[44px] inline-flex items-center gap-2.5 pl-1 pr-2.5 rounded-full text-xs sm:text-sm font-bold text-[#2f2640] dark:text-[#f1eff6] hover:text-[#64498f] dark:hover:text-[#ded0f6] cursor-pointer"
                >
                  <span className="relative w-12 h-8 rounded-full overflow-hidden bg-[#2f2640] ring-2 ring-[#ebe6f3] dark:ring-[#393346] flex items-center justify-center shrink-0">
                    <img
                      src={HERO_NURSE_POSTER}
                      alt=""
                      aria-hidden="true"
                      className="absolute inset-0 w-full h-full object-cover object-top opacity-85"
                    />
                    <span className="relative w-6 h-6 rounded-full carelink-gel-emblem text-white flex items-center justify-center shadow group-hover:scale-105 transition-transform">
                      <Play className="w-2.5 h-2.5 translate-x-[1px] fill-current" />
                    </span>
                  </span>
                  <span>Como funciona (24s)</span>
                </button>
                <span aria-hidden="true" className="h-5 w-px bg-[#ebe6f3] dark:bg-[#393346]" />
                <button
                  type="button"
                  onClick={() => onOpenHowItWorks('video')}
                  className="min-h-[44px] px-3 rounded-full text-xs font-semibold text-[#64498f] dark:text-[#c8b1ec] hover:bg-[#f3edfd] dark:hover:bg-[#2d2440] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Video className="w-3.5 h-3.5 shrink-0" />
                  <span>Vídeo</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => onSelectMode('familia')}
                className="min-h-[44px] px-2 text-sm font-semibold text-[#64498f] dark:text-[#c8b1ec] hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <span>Ver lista direto</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Calm Below-the-Fold Editorial Story */}
      <main className="max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 space-y-16 sm:space-y-20">
        {/* 3-Beat Visual Story */}
        <section aria-label="Como funciona em 3 passos" className="space-y-7">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-semibold text-[#785daa] dark:text-[#c8b1ec]">
              Do primeiro clique até a chegada na porta
            </p>
            <h2 className="font-display text-2xl sm:text-[36px] font-extrabold text-[#2f2640] dark:text-[#f1eff6] leading-[1.08] tracking-[-0.025em] text-balance">
              Simples de escolher. Seguro para abrir a porta.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 sm:gap-5">
            <button
              type="button"
              onClick={() => onSelectMode('familia')}
              className="group md:col-span-5 text-left rounded-[28px] border border-[#ebe6f3] dark:border-[#393346] bg-white dark:bg-[#1e1927] p-6 sm:p-7 flex flex-col justify-between gap-6 carelink-surface hover:border-[#785daa] active:scale-[0.99] carelink-spring cursor-pointer"
            >
              <div className="space-y-3">
                <span className="font-mono text-xs font-bold text-[#785daa] dark:text-[#c8b1ec] tabular-nums">
                  01
                </span>
                <h3 className="font-display text-xl font-bold text-[#2f2640] dark:text-[#f1eff6] leading-snug">
                  Veja quem está livre no seu bairro e no seu dia
                </h3>
                <p className="text-sm text-[#645b76] dark:text-[#bab3cb] leading-relaxed">
                  Escolha entre cuidado diário em casa ou enfermagem com Coren-SP ativo, filtre por dia e turno real e compare perfis lado a lado.
                </p>
              </div>
              <div className="pt-3 border-t border-[#ebe6f3] dark:border-[#393346] flex items-center justify-between text-xs font-semibold text-[#64498f] dark:text-[#ded0f6]">
                <span>Explorar profissionais agora</span>
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </div>
            </button>

            <button
              type="button"
              onClick={() => onOpenHowItWorks('stories')}
              className="group md:col-span-4 text-left rounded-[28px] border border-[#ebe6f3] dark:border-[#393346] bg-white dark:bg-[#1e1927] p-6 sm:p-7 flex flex-col justify-between gap-6 carelink-surface hover:border-[#785daa] active:scale-[0.99] carelink-spring cursor-pointer"
            >
              <div className="space-y-3">
                <span className="font-mono text-xs font-bold text-[#785daa] dark:text-[#c8b1ec] tabular-nums">
                  02
                </span>
                <h3 className="font-display text-xl font-bold text-[#2f2640] dark:text-[#f1eff6] leading-snug">
                  Converse e conheça por vídeo em 15 min
                </h3>
                <p className="text-sm text-[#645b76] dark:text-[#bab3cb] leading-relaxed">
                  Combine horário, rotina e valor direto pelo chat protegido — sem expor seu telefone pessoal antes de fechar.
                </p>
              </div>
              <div className="pt-3 border-t border-[#ebe6f3] dark:border-[#393346] flex items-center justify-between text-xs font-semibold text-[#64498f] dark:text-[#ded0f6]">
                <span>Ver história em 24s</span>
                <Play className="w-3.5 h-3.5 fill-current" />
              </div>
            </button>

            <button
              type="button"
              onClick={() => onOpenHowItWorks('stories')}
              className="group md:col-span-3 text-left rounded-[28px] border border-[#d6c6f5] dark:border-[#4c3c6b] bg-[#f3edfd]/75 dark:bg-[#241c33] p-6 sm:p-7 flex flex-col justify-between gap-6 hover:border-[#785daa] active:scale-[0.99] carelink-spring cursor-pointer"
            >
              <div className="space-y-3">
                <span className="font-mono text-xs font-bold text-[#64498f] dark:text-[#ded0f6] tabular-nums">
                  03
                </span>
                <h3 className="font-display text-xl font-bold text-[#2f2640] dark:text-[#f1eff6] leading-snug">
                  Carteira do Encontro na porta
                </h3>
                <p className="text-sm text-[#645b76] dark:text-[#bab3cb] leading-relaxed">
                  Código único igual nas duas telas para confirmar a chegada com calma. E <strong className="text-[#2f2640] dark:text-white">R$ 0</strong> de comissão sobre o plantão.
                </p>
              </div>
              <p className="font-mono text-xs font-bold text-[#2b7444] dark:text-[#6fdd97] tabular-nums">
                100% do valor vai para quem cuida
              </p>
            </button>
          </div>
        </section>

        {/* Interactive Spring-Physics Privacy Shield Stage */}
        <PrivacyShieldCanvas />

        {/* Calm Hairline-Divided Pricing & Rules Strip */}
        <section
          aria-label="Regras claras para cada perfil"
          className="border-t border-[#ebe6f3] dark:border-[#393346] pt-10 space-y-7"
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 sm:gap-8">
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-[#785daa] dark:text-[#c8b1ec]">
                Para famílias
              </p>
              <p className="font-display text-2xl sm:text-[28px] font-extrabold text-[#2f2640] dark:text-[#f1eff6] tabular-nums">
                Grátis
              </p>
              <p className="text-xs sm:text-sm text-[#645b76] dark:text-[#bab3cb] leading-relaxed">
                Explore, compare perfis e inicie até 5 novas conversas a cada 24 horas sem pagar mensalidade.
              </p>
            </div>

            <div className="space-y-1.5 sm:border-l sm:border-[#ebe6f3] sm:dark:border-[#393346] sm:pl-6">
              <p className="text-xs font-semibold text-[#785daa] dark:text-[#c8b1ec]">
                Para profissionais
              </p>
              <p className="font-display text-2xl sm:text-[28px] font-extrabold text-[#2f2640] dark:text-[#f1eff6] tabular-nums">
                60 dias grátis
              </p>
              <p className="text-xs sm:text-sm text-[#645b76] dark:text-[#bab3cb] leading-relaxed">
                Depois R$ 25/mês, R$ 0 de comissão sobre cada turno e cancelamento em 1 toque quando quiser.
              </p>
            </div>

            <div className="space-y-1.5 sm:border-l sm:border-[#ebe6f3] sm:dark:border-[#393346] sm:pl-6">
              <p className="text-xs font-semibold text-[#785daa] dark:text-[#c8b1ec]">
                Para clínicas e residenciais
              </p>
              <p className="font-display text-2xl sm:text-[28px] font-extrabold text-[#2f2640] dark:text-[#f1eff6] tabular-nums">
                R$ 100/mês
              </p>
              <p className="text-xs sm:text-sm text-[#645b76] dark:text-[#bab3cb] leading-relaxed">
                Acesso desde o Dia 1 para convidar equipes em lote, montar escala rápida e cobrir faltas sem intermediários.
              </p>
            </div>
          </div>

          <div className="pt-2 flex flex-wrap items-center justify-between gap-4">
            <p className="text-xs text-[#645b76] dark:text-[#bab3cb]">
              São Paulo capital e Grande ABC · Verificação de registro profissional e privacidade desde o primeiro clique.
            </p>
            <button
              type="button"
              onClick={() => onSelectMode('familia')}
              className="min-h-[48px] px-6 rounded-full carelink-gel-emblem text-white text-sm font-bold inline-flex items-center gap-2 active:scale-[0.98] carelink-spring cursor-pointer"
            >
              <span>Começar agora</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </section>
      </main>

      {onOpenExecutiveHub && (
        <footer className="px-4 sm:px-6 pt-1 pb-6 pb-safe max-w-6xl w-full mx-auto flex items-center justify-center shrink-0">
          <button
            type="button"
            onClick={onOpenExecutiveHub}
            className="min-h-[44px] px-3 inline-flex items-center text-xs font-medium text-[#645b76] dark:text-[#bab3cb] hover:text-[#2f2640] dark:hover:text-white hover:underline transition-colors cursor-pointer whitespace-nowrap"
          >
            Acesso Institucional &amp; Governança
          </button>
        </footer>
      )}
    </div>
  );
}
