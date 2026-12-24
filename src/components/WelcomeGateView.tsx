import { useRef, useState } from 'react';
import {
  ArrowRight,
  Moon,
  Pause,
  Play,
  RotateCcw,
  Sun,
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
      {/* Full-Viewport Calm Opening Hero — Serene Framed Daylight Portrait + Bottom Video Trigger */}
      <section className="relative isolate overflow-hidden min-h-[100dvh] flex flex-col justify-between px-4 sm:px-8 lg:px-14 pt-4 pb-8 sm:py-9 border-b border-[#ebe6f3] dark:border-[#393346]">
        {/* Mobile Backdrop: Calm Portrait Framed Strictly in Upper 48dvh (melts seamlessly into #faf8ff above headline) */}
        <div
          aria-hidden="true"
          className="lg:hidden pointer-events-none absolute inset-x-0 top-0 h-[48dvh] max-h-[430px] -z-10 overflow-hidden"
        >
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
              className="w-full h-full object-cover object-[50%_18%] opacity-95 dark:opacity-55"
            />
          ) : (
            <img
              src={HERO_NURSE_POSTER}
              alt=""
              decoding="async"
              fetchPriority="high"
              className="w-full h-full object-cover object-[50%_18%] opacity-95 dark:opacity-55"
            />
          )}
          <div className="absolute inset-x-0 bottom-0 h-[56%] bg-gradient-to-t from-[#faf8ff] via-[#faf8ff]/72 to-transparent dark:from-[#120f18] dark:via-[#120f18]/78 dark:to-transparent" />
        </div>

        {/* Minimalist Floating Top Controls (brand left; Play/Pause + Close circles right) */}
        <header className="max-w-7xl w-full mx-auto flex items-center justify-between gap-2 sm:gap-4 shrink-0 relative z-10">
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
                title={ambientPlaying ? 'Pausar cena' : 'Animar cena sutil'}
                className="w-11 h-11 rounded-full bg-white/92 dark:bg-[#1e1927]/90 backdrop-blur-md text-[#2f2640] dark:text-[#f1eff6] hover:bg-white inline-flex items-center justify-center active:scale-[0.95] carelink-spring cursor-pointer shadow-[0_8px_20px_-10px_rgba(47,38,64,0.28)]"
              >
                {ambientPlaying ? (
                  <Pause className="w-4 h-4 text-[#2f2640] dark:text-[#c8b1ec]" />
                ) : ambientEnded ? (
                  <RotateCcw className="w-4 h-4 text-[#2f2640] dark:text-[#c8b1ec]" />
                ) : (
                  <Play className="w-4 h-4 text-[#2f2640] dark:text-[#c8b1ec] translate-x-[1px]" />
                )}
              </button>
            )}

            {onToggleTheme && (
              <button
                type="button"
                onClick={onToggleTheme}
                aria-label={theme === 'dark' ? 'Alternar para tema claro' : 'Alternar para tema escuro'}
                title={theme === 'dark' ? 'Tema claro' : 'Tema escuro'}
                className="hidden sm:inline-flex w-11 h-11 rounded-full bg-white/92 dark:bg-[#1e1927]/90 backdrop-blur-md text-[#2f2640] dark:text-[#f1eff6] hover:bg-white items-center justify-center active:scale-[0.95] carelink-spring cursor-pointer shadow-[0_8px_20px_-10px_rgba(47,38,64,0.28)]"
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
              className="w-11 h-11 rounded-full bg-white/92 dark:bg-[#1e1927]/90 backdrop-blur-md text-[#2f2640] dark:text-[#f1eff6] hover:bg-white inline-flex items-center justify-center active:scale-[0.95] carelink-spring cursor-pointer shadow-[0_8px_20px_-10px_rgba(47,38,64,0.28)]"
            >
              <X className="w-[18px] h-[18px]" />
            </button>
          </div>
        </header>

        {/* Main Opening Stage: Mobile Serene Stack | Desktop Balanced 2-Column Editorial Split */}
        <div className="max-w-7xl w-full mx-auto mt-auto pt-[31dvh] sm:pt-[30dvh] lg:my-auto lg:pt-6 lg:pb-4 grid grid-cols-1 lg:grid-cols-12 lg:items-center lg:gap-12">
          <div className="lg:col-span-7 max-w-[34rem] space-y-5 sm:space-y-6">
            <div className="space-y-2.5">
              <h1 className="carelink-title-arrive font-display text-[clamp(2.4rem,4.7vw,3.85rem)] font-extrabold text-[#2f2640] dark:text-[#f1eff6] leading-[1.03] tracking-[-0.038em] text-balance">
                Encontre cuidado{' '}
                <span className="block text-[#6a4b96] dark:text-[#c8b1ec]">perto de você.</span>
              </h1>
              <p className="text-[16px] sm:text-[18px] text-[#4e4361] dark:text-[#d6cee6] leading-[1.42] text-pretty max-w-[27rem]">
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
                className="group col-span-2 min-h-[76px] px-5 py-2.5 rounded-full carelink-pastel-cta ring-2 ring-[#e4dbfa]/85 dark:ring-[#4a3b68]/60 flex items-center justify-between gap-3 text-left active:scale-[0.985] carelink-spring cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#785daa] focus-visible:ring-offset-2"
              >
                <span className="flex items-center gap-3.5 min-w-0">
                  <span className="carelink-o3-on-dark shrink-0 -my-1">
                    <img
                      src={O3_ASSETS.familiaCuidado}
                      alt=""
                      aria-hidden="true"
                      className="carelink-o3 w-14 h-14"
                    />
                  </span>
                  <strong className="font-display text-[19px] sm:text-[21px] font-bold leading-tight text-[#2f2640] dark:text-[#f6f2fe] truncate">
                    Preciso de cuidado
                  </strong>
                </span>
                <ArrowRight className="w-5 h-5 shrink-0 text-[#4c3870] dark:text-[#f6f2fe] transition-transform duration-200 group-hover:translate-x-1" />
              </button>

              {/* Left Secondary Pure-White Stadium Pill: Profissional */}
              <button
                type="button"
                onClick={() => onSelectMode('profissional')}
                className="group min-h-[70px] pl-3 pr-3.5 sm:px-4 py-2.5 rounded-full bg-white dark:bg-[#1e1927] hover:bg-[#f6f2fe] dark:hover:bg-[#2d2440] text-left flex items-center gap-2.5 shadow-[0_10px_24px_-14px_rgba(47,38,64,0.2)] active:scale-[0.98] carelink-spring cursor-pointer"
              >
                <img
                  src={O3_ASSETS.enfermagemCoren}
                  alt=""
                  aria-hidden="true"
                  className="carelink-o3 w-11 h-11 shrink-0"
                />
                <strong className="text-[13.5px] sm:text-[15px] font-bold text-[#2f2640] dark:text-[#f1eff6] leading-[1.15]">
                  Trabalho com cuidado
                </strong>
              </button>

              {/* Right Secondary Pure-White Stadium Pill: Clínica / Empresa */}
              <button
                type="button"
                onClick={() => onSelectMode('pj')}
                className="group min-h-[70px] pl-3 pr-3.5 sm:px-4 py-2.5 rounded-full bg-white dark:bg-[#1e1927] hover:bg-[#f6f2fe] dark:hover:bg-[#2d2440] text-left flex items-center gap-2.5 shadow-[0_10px_24px_-14px_rgba(47,38,64,0.2)] active:scale-[0.98] carelink-spring cursor-pointer"
              >
                <img
                  src={O3_ASSETS.clinicaEquipe}
                  alt=""
                  aria-hidden="true"
                  className="carelink-o3 w-11 h-11 shrink-0"
                />
                <strong className="text-[13.5px] sm:text-[15px] font-bold text-[#2f2640] dark:text-[#f1eff6] leading-[1.15]">
                  Clínica ou empresa
                </strong>
              </button>
            </div>

            {/* Bottom Split Video Preview Mini-Card + Plain Lavender Ver o vídeo Trigger */}
            <div className="pt-1 flex items-center gap-3.5">
              <button
                type="button"
                onClick={() => onOpenHowItWorks('stories')}
                aria-label="Abrir vídeo de apresentação: Quem cuida, perto de quem precisa"
                className="group relative w-[124px] h-[66px] p-1 rounded-[18px] bg-white dark:bg-[#1e1927] shadow-[0_12px_26px_-14px_rgba(47,38,64,0.26)] shrink-0 cursor-pointer active:scale-[0.97] carelink-spring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#785daa]"
              >
                <span className="relative grid grid-cols-[1.08fr_0.92fr] w-full h-full rounded-[14px] overflow-hidden bg-gradient-to-br from-[#ede7fa] via-[#f6f3fd] to-[#ffffff] dark:from-[#2c2340] dark:to-[#1e1927]">
                  <span className="px-2 py-1 flex items-center text-left text-[8.5px] font-extrabold leading-[1.18] text-[#2f2640] dark:text-[#f1eff6]">
                    Quem cuida, perto de quem precisa.
                  </span>
                  <span className="relative h-full overflow-hidden">
                    <img
                      src={HERO_NURSE_POSTER}
                      alt=""
                      aria-hidden="true"
                      className="w-full h-full object-cover object-top transition-transform duration-300 group-hover:scale-105"
                    />
                  </span>
                  <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-[#dfd5fa]/95 dark:bg-[#5c4985]/95 text-[#4a386e] dark:text-white flex items-center justify-center shadow-sm transition-transform duration-200 group-hover:scale-110">
                    <Play className="w-3 h-3 translate-x-[0.5px] fill-current" />
                  </span>
                </span>
              </button>

              <button
                type="button"
                onClick={() => onOpenHowItWorks('video')}
                className="min-h-[44px] px-1 text-[16px] font-bold text-[#64498f] dark:text-[#c8b1ec] hover:underline inline-flex items-center cursor-pointer transition-colors"
              >
                <span>Ver o vídeo</span>
              </button>
            </div>
          </div>

          {/* Desktop Framed Daylight Portrait Card (proportioned, zero stretched background bloat) */}
          <div className="hidden lg:block lg:col-span-5">
            <div className="relative mx-auto max-w-[460px] aspect-[4/5] rounded-[36px] overflow-hidden bg-[#efe9fc] dark:bg-[#1e1927] shadow-[0_28px_60px_-28px_rgba(47,38,64,0.28)]">
              <img
                src={HERO_NURSE_POSTER}
                alt="Profissional de enfermagem em atendimento domiciliar tranquilo"
                decoding="async"
                fetchPriority="high"
                className={`w-full h-full object-cover object-[50%_16%] transition-transform duration-700 ${
                  ambientPlaying ? 'scale-[1.04]' : 'scale-100'
                }`}
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-[34%] bg-gradient-to-t from-[#faf8ff]/90 via-[#faf8ff]/35 to-transparent dark:from-[#120f18]/90 dark:via-[#120f18]/35 dark:to-transparent"
              />
              <button
                type="button"
                onClick={() => onOpenHowItWorks('video')}
                className="absolute bottom-4 left-4 right-4 min-h-[52px] px-4 py-2 rounded-full carelink-floating-bar flex items-center justify-between gap-3 text-left cursor-pointer active:scale-[0.985] carelink-spring"
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <span className="w-9 h-9 rounded-full bg-[#dfd5fa] dark:bg-[#4b3b6e] text-[#4a386e] dark:text-white flex items-center justify-center shrink-0">
                    <Play className="w-3.5 h-3.5 translate-x-[0.5px] fill-current" />
                  </span>
                  <span className="min-w-0">
                    <strong className="block text-xs font-bold text-[#2f2640] dark:text-[#f1eff6] truncate">
                      Assistir apresentação em vídeo
                    </strong>
                    <span className="block text-[11px] text-[#645b76] dark:text-[#bab3cb] truncate">
                      24 segundos · sem cadastro para explorar
                    </span>
                  </span>
                </span>
                <ArrowRight className="w-4 h-4 text-[#64498f] dark:text-[#c8b1ec] shrink-0" />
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
