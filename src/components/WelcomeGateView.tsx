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
    <div className="min-h-[100dvh] flex flex-col bg-[#faf8ff] dark:bg-[#120f18] editorial-ambient-glow text-[#2f2640] dark:text-[#f1eff6]">
      {/* Full-Viewport Luminous Daylight Opening Hero */}
      <section className="relative isolate overflow-hidden min-h-[100dvh] flex flex-col justify-between px-4 sm:px-8 lg:px-14 pt-4 pb-8 sm:py-9 border-b border-[#ebe6f3] dark:border-[#393346]">
        {/* Ambient Nurse Video Backdrop fading brightly into #faf8ff */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
        >
          <div className="absolute inset-y-0 right-0 w-full lg:w-[66%] h-full lg:[mask-image:linear-gradient(90deg,transparent,black_30%)] lg:[-webkit-mask-image:linear-gradient(90deg,transparent,black_30%)]">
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
                className="w-full h-full object-cover object-[52%_14%] opacity-95 dark:opacity-55"
              />
            ) : (
              <img
                src={HERO_NURSE_POSTER}
                alt=""
                decoding="async"
                fetchPriority="high"
                className="w-full h-full object-cover object-[52%_14%] opacity-95 dark:opacity-55 carelink-ambient-breathe"
              />
            )}
          </div>

          {/* Luminous Portrait Soft Lavender-White Veil (clear face, smooth melt into #faf8ff) */}
          <div className="lg:hidden absolute inset-0 bg-gradient-to-b from-[#faf8ff]/10 via-[#faf8ff]/12 to-[#faf8ff] dark:from-[#120f18]/48 dark:via-[#120f18]/36 dark:to-[#120f18]" />
          <div className="lg:hidden absolute inset-x-0 bottom-0 h-[54%] bg-gradient-to-t from-[#faf8ff] via-[#faf8ff]/95 to-transparent dark:from-[#120f18] dark:via-[#120f18]/94 dark:to-transparent" />

          {/* Desktop Horizontal Soft Lavender-White Veil */}
          <div className="hidden lg:block absolute inset-0 bg-gradient-to-r from-[#faf8ff] via-[#faf8ff]/92 to-transparent dark:from-[#120f18] dark:via-[#120f18]/90 dark:to-transparent" />
          <div className="hidden lg:block absolute inset-0 bg-[radial-gradient(ellipse_52%_58%_at_18%_45%,rgba(250,248,255,0.92),transparent_78%)] dark:bg-[radial-gradient(ellipse_52%_58%_at_18%_45%,rgba(18,15,24,0.92),transparent_78%)]" />
        </div>

        {/* Minimalist Floating Top Controls (2 circles on mobile matching reference) */}
        <header className="max-w-7xl w-full mx-auto flex items-center justify-between gap-2 sm:gap-4 shrink-0">
          <BrandWordmark size="responsive" priority />

          <div className="inline-flex items-center gap-2 shrink-0">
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
                className="w-11 h-11 rounded-full bg-white/90 dark:bg-[#1e1927]/90 backdrop-blur-md text-[#2f2640] dark:text-[#f1eff6] hover:bg-white inline-flex items-center justify-center active:scale-[0.95] carelink-spring cursor-pointer shadow-[0_8px_20px_-10px_rgba(47,38,64,0.28)]"
              >
                {ambientPlaying ? (
                  <Pause className="w-4 h-4 text-[#64498f] dark:text-[#c8b1ec]" />
                ) : ambientEnded ? (
                  <RotateCcw className="w-4 h-4 text-[#64498f] dark:text-[#c8b1ec]" />
                ) : (
                  <Play className="w-4 h-4 text-[#64498f] dark:text-[#c8b1ec] translate-x-[1px]" />
                )}
              </button>
            )}

            {onToggleTheme && (
              <button
                type="button"
                onClick={onToggleTheme}
                aria-label={theme === 'dark' ? 'Alternar para tema claro' : 'Alternar para tema escuro'}
                title={theme === 'dark' ? 'Tema claro' : 'Tema escuro'}
                className="hidden sm:inline-flex w-11 h-11 rounded-full bg-white/90 dark:bg-[#1e1927]/90 backdrop-blur-md text-[#2f2640] dark:text-[#f1eff6] hover:bg-white items-center justify-center active:scale-[0.95] carelink-spring cursor-pointer shadow-[0_8px_20px_-10px_rgba(47,38,64,0.28)]"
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
              className="w-11 h-11 rounded-full bg-white/90 dark:bg-[#1e1927]/90 backdrop-blur-md text-[#2f2640] dark:text-[#f1eff6] hover:bg-white inline-flex items-center justify-center active:scale-[0.95] carelink-spring cursor-pointer shadow-[0_8px_20px_-10px_rgba(47,38,64,0.28)]"
            >
              <X className="w-[18px] h-[18px]" />
            </button>
          </div>
        </header>

        {/* Sculptural Display Headline + 3 Rounded-Full Floating Clay Entry Doors */}
        <div className="max-w-7xl w-full mx-auto mt-auto pt-36 sm:pt-16 lg:my-auto lg:py-8">
          <div className="max-w-[34rem] space-y-5 sm:space-y-7">
            <div className="space-y-2.5">
              <h1 className="carelink-title-arrive font-display text-[clamp(2.45rem,4.8vw,3.95rem)] font-extrabold text-[#2f2640] dark:text-[#f1eff6] leading-[1.03] tracking-[-0.038em] text-balance">
                Encontre cuidado{' '}
                <span className="block text-[#6c4f9b] dark:text-[#c8b1ec]">perto de você.</span>
              </h1>
              <p className="text-[16px] sm:text-[18px] text-[#4e4361] dark:text-[#d6cee6] leading-snug text-pretty max-w-[27rem]">
                Cuidadores e enfermagem para sua família ou clínica. Converse, conheça por vídeo e combine o dia.
              </p>
            </div>

            {/* 3 Clean Stadium Pill Entry Doors with Floating 3D Clay Icons */}
            <div
              role="group"
              aria-label="Escolha como você quer entrar"
              className="grid grid-cols-2 gap-3"
            >
              {/* Primary Soft Pastel Lavender Stadium Pill */}
              <button
                type="button"
                onClick={() => onSelectMode('familia')}
                className="group col-span-2 min-h-[72px] px-5 py-2.5 rounded-full carelink-pastel-cta flex items-center justify-between gap-3 text-left active:scale-[0.985] carelink-spring cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#785daa] focus-visible:ring-offset-2"
              >
                <span className="flex items-center gap-3 min-w-0">
                  <span className="carelink-o3-on-dark shrink-0 -my-1">
                    <img
                      src={O3_ASSETS.familiaCuidado}
                      alt=""
                      aria-hidden="true"
                      className="carelink-o3 w-12 h-12 sm:w-14 sm:h-14"
                    />
                  </span>
                  <strong className="font-display text-[18px] sm:text-[20px] font-bold leading-tight text-[#2f2640] dark:text-[#f6f2fe] truncate">
                    Preciso de cuidado
                  </strong>
                </span>
                <ArrowRight className="w-5 h-5 shrink-0 text-[#4c3870] dark:text-[#f6f2fe] transition-transform duration-200 group-hover:translate-x-1" />
              </button>

              {/* Left Secondary Pure-White Stadium Pill: Profissional */}
              <button
                type="button"
                onClick={() => onSelectMode('profissional')}
                className="group min-h-[68px] pl-2.5 pr-3.5 sm:px-4 py-2.5 rounded-full bg-white dark:bg-[#1e1927] hover:bg-[#f6f2fe] dark:hover:bg-[#2d2440] text-left flex items-center gap-2 sm:gap-2.5 shadow-[0_10px_24px_-14px_rgba(47,38,64,0.2)] active:scale-[0.98] carelink-spring cursor-pointer"
              >
                <img
                  src={O3_ASSETS.enfermagemCoren}
                  alt=""
                  aria-hidden="true"
                  className="carelink-o3 w-10 h-10 sm:w-11 sm:h-11 shrink-0"
                />
                <strong className="text-[13px] sm:text-[15px] font-bold text-[#2f2640] dark:text-[#f1eff6] leading-[1.15]">
                  Trabalho com cuidado
                </strong>
              </button>

              {/* Right Secondary Pure-White Stadium Pill: Clínica / Empresa */}
              <button
                type="button"
                onClick={() => onSelectMode('pj')}
                className="group min-h-[68px] pl-2.5 pr-3.5 sm:px-4 py-2.5 rounded-full bg-white dark:bg-[#1e1927] hover:bg-[#f6f2fe] dark:hover:bg-[#2d2440] text-left flex items-center gap-2 sm:gap-2.5 shadow-[0_10px_24px_-14px_rgba(47,38,64,0.2)] active:scale-[0.98] carelink-spring cursor-pointer"
              >
                <img
                  src={O3_ASSETS.clinicaEquipe}
                  alt=""
                  aria-hidden="true"
                  className="carelink-o3 w-10 h-10 sm:w-11 sm:h-11 shrink-0"
                />
                <strong className="text-[13px] sm:text-[15px] font-bold text-[#2f2640] dark:text-[#f1eff6] leading-[1.15]">
                  Clínica ou empresa
                </strong>
              </button>
            </div>

            {/* Clean Standalone Mini Video Preview + Plain Lavender Link */}
            <div className="pt-1 flex items-center gap-3">
              <button
                type="button"
                onClick={() => onOpenHowItWorks('stories')}
                aria-label="Abrir apresentação em histórias de 24 segundos"
                className="group relative w-[112px] h-[64px] rounded-[20px] overflow-hidden bg-[#2f2640] shadow-[0_10px_24px_-14px_rgba(47,38,64,0.3)] flex items-center justify-center shrink-0 cursor-pointer active:scale-[0.97] carelink-spring"
              >
                <img
                  src={HERO_NURSE_POSTER}
                  alt=""
                  aria-hidden="true"
                  className="absolute inset-0 w-full h-full object-cover object-top opacity-92 transition-transform duration-300 group-hover:scale-105"
                />
                <span className="relative w-8 h-8 rounded-full bg-white/92 text-[#64498f] flex items-center justify-center shadow-sm">
                  <Play className="w-3 h-3 translate-x-[0.5px] fill-current" />
                </span>
              </button>

              <button
                type="button"
                onClick={() => onOpenHowItWorks('video')}
                className="min-h-[44px] px-2 rounded-full text-[15px] font-semibold text-[#64498f] dark:text-[#c8b1ec] hover:underline inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Video className="w-4 h-4 shrink-0" />
                <span>Ver o vídeo</span>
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
              className="min-h-[48px] px-6 rounded-full carelink-pastel-cta text-sm font-bold inline-flex items-center gap-2 active:scale-[0.98] carelink-spring cursor-pointer"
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
