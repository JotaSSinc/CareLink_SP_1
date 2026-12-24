import { useState } from 'react';
import {
  ArrowRight,
  Moon,
  Play,
  Sun,
  X,
} from 'lucide-react';
import type { CareLinkEntryMode } from '../lib/qualityMetrics';
import { O3_ASSETS } from '../assets/o3Assets';
import welcomeHeroNurseFrame from '../assets/images/welcome_hero_nurse_frame.jpg';
import welcomeVideoThumbFrame from '../assets/images/welcome_video_thumb_frame.jpg';
import welcomeCaregiverPortrait from '../assets/images/welcome_caregiver_portrait_1798126463704.jpg';
import { BrandWordmark } from './BrandLogo';

interface WelcomeGateViewProps {
  onSelectMode: (mode: CareLinkEntryMode) => void;
  onOpenHowItWorks: (initialMode?: 'stories' | 'video') => void;
  onOpenLogin?: () => void;
  onOpenExecutiveHub?: () => void;
  theme?: 'light' | 'dark';
  onToggleTheme?: () => void;
}

export function WelcomeGateView({
  onSelectMode,
  onOpenHowItWorks,
  onOpenLogin,
  onOpenExecutiveHub,
  theme = 'light',
  onToggleTheme,
}: WelcomeGateViewProps) {
  const [portraitFailed, setPortraitFailed] = useState(false);
  const [thumbFailed, setThumbFailed] = useState(false);

  const heroPortraitSrc = portraitFailed ? welcomeCaregiverPortrait : welcomeHeroNurseFrame;
  const thumbPortraitSrc = thumbFailed ? welcomeCaregiverPortrait : welcomeVideoThumbFrame;

  return (
    <div className="min-h-[100dvh] lg:h-[100dvh] lg:overflow-hidden flex flex-col justify-between bg-[#faf8ff] dark:bg-[#120f18] text-[#2f2640] dark:text-[#f1eff6] overflow-x-hidden">
      {/* Full-Viewport Calm Opening Hero — Exact Reference Layout (Mobile 100dvh + Desktop Editorial Split) */}
      <section className="relative isolate flex-1 min-h-[100dvh] flex flex-col justify-between px-5 sm:px-8 lg:px-14 pt-4 pb-6 sm:py-7">
        {/* Mobile Backdrop: Exact Soft Frame from carelink-em-pe_ef095b2e.mp4 Melting into #faf8ff */}
        <div
          aria-hidden="true"
          className="lg:hidden pointer-events-none absolute inset-x-0 top-0 h-[50dvh] min-h-[290px] max-h-[450px] -z-10 overflow-hidden bg-gradient-to-b from-[#ebe4df] to-[#faf8ff] dark:from-[#241c33] dark:to-[#120f18]"
        >
          <img
            src={heroPortraitSrc}
            alt=""
            decoding="async"
            fetchPriority="high"
            referrerPolicy="no-referrer"
            onError={() => setPortraitFailed(true)}
            className="w-full h-full object-cover object-[50%_18%] scale-[1.12] opacity-95 dark:opacity-55"
          />
          {/* Subtle top veil so logo and circular Play/X read crisply */}
          <div className="absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-[#faf8ff]/55 via-[#faf8ff]/18 to-transparent dark:from-[#120f18]/75 dark:via-[#120f18]/25 dark:to-transparent" />
          {/* Silky bottom melt into pure off-white/lavender behind headline */}
          <div className="absolute inset-x-0 bottom-0 h-[56%] bg-gradient-to-t from-[#faf8ff] via-[#faf8ff]/88 to-transparent dark:from-[#120f18] dark:via-[#120f18]/90 dark:to-transparent" />
        </div>

        {/* Floating Top Controls: Logo left | Play video + Close right */}
        <header className="max-w-7xl w-full mx-auto flex items-center justify-between gap-3 shrink-0 relative z-10">
          <BrandWordmark size="md" priority />

          <div className="inline-flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onOpenHowItWorks('video')}
              aria-label="Assistir vídeo de apresentação"
              title="Assistir apresentação em vídeo"
              className="w-11 h-11 rounded-full bg-white/95 dark:bg-[#1e1927]/90 backdrop-blur-md text-[#2f2640] dark:text-[#f1eff6] hover:bg-white inline-flex items-center justify-center active:scale-[0.95] carelink-spring cursor-pointer shadow-[0_8px_22px_-10px_rgba(47,38,64,0.22)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#785daa]"
            >
              <Play className="w-[18px] h-[18px] stroke-[1.9] text-[#2f2640] dark:text-[#c8b1ec] translate-x-[1px]" />
            </button>

            {onToggleTheme && (
              <button
                type="button"
                onClick={onToggleTheme}
                aria-label={theme === 'dark' ? 'Alternar para tema claro' : 'Alternar para tema escuro'}
                title={theme === 'dark' ? 'Tema claro' : 'Tema escuro'}
                className="inline-flex w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-white/95 dark:bg-[#1e1927]/90 backdrop-blur-md text-[#2f2640] dark:text-[#f1eff6] hover:bg-white items-center justify-center active:scale-[0.95] carelink-spring cursor-pointer shadow-[0_8px_22px_-10px_rgba(47,38,64,0.22)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#785daa]"
              >
                {theme === 'dark' ? (
                  <Sun className="w-[17px] h-[17px] sm:w-[18px] sm:h-[18px] text-[#ded0f6]" />
                ) : (
                  <Moon className="w-[17px] h-[17px] sm:w-[18px] sm:h-[18px] text-[#64498f]" />
                )}
              </button>
            )}

            <button
              type="button"
              onClick={() => onSelectMode('familia')}
              aria-label="Ir direto para a lista"
              title="Fechar apresentação e ver profissionais"
              className="w-11 h-11 rounded-full bg-white/95 dark:bg-[#1e1927]/90 backdrop-blur-md text-[#2f2640] dark:text-[#f1eff6] hover:bg-white inline-flex items-center justify-center active:scale-[0.95] carelink-spring cursor-pointer shadow-[0_8px_22px_-10px_rgba(47,38,64,0.22)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#785daa]"
            >
              <X className="w-[19px] h-[19px] stroke-[1.9]" />
            </button>
          </div>
        </header>

        {/* Main Opening Stage: Clean Mobile Stack | Balanced Desktop 2-Column Editorial Split */}
        <div className="max-w-7xl w-full mx-auto mt-auto pt-[28dvh] sm:pt-[30dvh] lg:my-auto lg:pt-2 lg:pb-2 grid grid-cols-1 lg:grid-cols-12 lg:items-center lg:gap-12">
          <div className="lg:col-span-7 max-w-[34rem] space-y-5 sm:space-y-6">
            <div className="space-y-3">
              <h1 className="carelink-title-arrive font-display text-[clamp(2.35rem,4.7vw,3.9rem)] font-extrabold text-[#2f2640] dark:text-[#f1eff6] leading-[1.03] tracking-[-0.038em] text-balance">
                Encontre cuidado{' '}
                <span className="block text-[#6a4b96] dark:text-[#c8b1ec]">perto de você.</span>
              </h1>
              <p className="text-[16px] sm:text-[17.5px] text-[#4e4361] dark:text-[#d6cee6] leading-[1.45] text-pretty max-w-[26.5rem]">
                Cuidadores e enfermagem para sua família ou clínica. Converse, conheça por vídeo e combine o dia.
              </p>
            </div>

            {/* 3 Reference Stadium Pill Entry Doors */}
            <div
              role="group"
              aria-label="Escolha como você quer entrar"
              className="grid grid-cols-2 gap-3"
            >
              {/* Primary Pastel Lavender Capsule */}
              <button
                type="button"
                onClick={() => onSelectMode('familia')}
                className="group col-span-2 min-h-[80px] sm:min-h-[86px] pl-3.5 pr-6 py-2 rounded-full carelink-pastel-cta border border-[#ded3fa]/85 dark:border-[#534273] flex items-center justify-between gap-3 text-left active:scale-[0.985] carelink-spring cursor-pointer shadow-[0_14px_30px_-14px_rgba(120,93,170,0.48),inset_0_2px_0_rgba(255,255,255,0.62)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#785daa] focus-visible:ring-offset-2"
              >
                <span className="flex items-center gap-3 sm:gap-4 min-w-0">
                  <span className="carelink-o3-on-dark shrink-0">
                    <img
                      src={O3_ASSETS.familiaCuidado}
                      alt=""
                      aria-hidden="true"
                      className="carelink-o3 w-[60px] h-[60px] sm:w-[68px] sm:h-[68px]"
                    />
                  </span>
                  <strong className="font-display text-[19px] sm:text-[22px] font-bold leading-tight text-[#2f2640] dark:text-[#f6f2fe] truncate">
                    Preciso de cuidado
                  </strong>
                </span>
                <ArrowRight className="w-[22px] h-[22px] shrink-0 text-[#43335e] dark:text-[#f6f2fe] transition-transform duration-200 group-hover:translate-x-1" />
              </button>

              {/* Left Secondary White Capsule: Profissional */}
              <button
                type="button"
                onClick={() => onSelectMode('profissional')}
                className="group min-h-[68px] sm:min-h-[72px] px-3.5 sm:px-4 py-2 rounded-full bg-white dark:bg-[#1e1927] border border-[#ebe6f3]/80 dark:border-[#393346] hover:bg-[#f6f2fe] dark:hover:bg-[#2d2440] text-left flex items-center gap-2.5 sm:gap-3 shadow-[0_10px_24px_-14px_rgba(47,38,64,0.18)] active:scale-[0.98] carelink-spring cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#785daa]"
              >
                <img
                  src={O3_ASSETS.enfermagemCoren}
                  alt=""
                  aria-hidden="true"
                  className="carelink-o3 w-11 h-11 sm:w-12 sm:h-12 shrink-0"
                />
                <strong className="text-[14px] sm:text-[15.5px] font-bold text-[#2f2640] dark:text-[#f1eff6] leading-[1.16]">
                  <span className="block">Trabalho com</span>
                  <span className="block">cuidado</span>
                </strong>
              </button>

              {/* Right Secondary White Capsule: Clínica ou empresa */}
              <button
                type="button"
                onClick={() => onSelectMode('pj')}
                className="group min-h-[68px] sm:min-h-[72px] px-3.5 sm:px-4 py-2 rounded-full bg-white dark:bg-[#1e1927] border border-[#ebe6f3]/80 dark:border-[#393346] hover:bg-[#f6f2fe] dark:hover:bg-[#2d2440] text-left flex items-center gap-2.5 sm:gap-3 shadow-[0_10px_24px_-14px_rgba(47,38,64,0.18)] active:scale-[0.98] carelink-spring cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#785daa]"
              >
                <img
                  src={O3_ASSETS.clinicaEquipe}
                  alt=""
                  aria-hidden="true"
                  className="carelink-o3 w-11 h-11 sm:w-12 sm:h-12 shrink-0"
                />
                <strong className="text-[14px] sm:text-[15.5px] font-bold text-[#2f2640] dark:text-[#f1eff6] leading-[1.16]">
                  <span className="block">Clínica ou</span>
                  <span className="block">empresa</span>
                </strong>
              </button>
            </div>

            {/* Bottom Row Matching Reference Screenshot: Split Video Mini-Card + Ver o vídeo | Já tenho conta */}
            <div className="pt-2 flex items-center justify-between gap-2">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => onOpenHowItWorks('video')}
                  aria-label="Abrir vídeo de apresentação: Quem cuida, perto de quem precisa"
                  className="group relative w-[112px] sm:w-[126px] h-[58px] sm:h-[64px] p-1 rounded-[18px] bg-white dark:bg-[#1e1927] border border-[#ebe6f3]/90 dark:border-[#393346] shadow-[0_12px_26px_-12px_rgba(47,38,64,0.22)] shrink-0 cursor-pointer active:scale-[0.97] carelink-spring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#785daa]"
                >
                  <span className="relative grid grid-cols-[1.06fr_0.94fr] w-full h-full rounded-[13px] overflow-hidden bg-gradient-to-br from-[#ede7fa] via-[#f6f3fd] to-[#ffffff] dark:from-[#2c2340] dark:to-[#1e1927]">
                    <span className="pl-1.5 pr-1 py-1 flex items-center text-left text-[7.5px] sm:text-[8.5px] font-extrabold leading-[1.14] text-[#2f2640] dark:text-[#f1eff6]">
                      Quem cuida, perto de quem precisa.
                    </span>
                    <span className="relative h-full overflow-hidden rounded-[9px]">
                      <img
                        src={thumbPortraitSrc}
                        alt=""
                        aria-hidden="true"
                        referrerPolicy="no-referrer"
                        onError={() => setThumbFailed(true)}
                        className="w-full h-full object-cover object-top transition-transform duration-300 group-hover:scale-105"
                      />
                    </span>
                    <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-[#dcd2fa]/95 dark:bg-[#5c4985]/95 text-[#43335e] dark:text-white flex items-center justify-center shadow-sm transition-transform duration-200 group-hover:scale-110">
                      <Play className="w-2.5 h-2.5 sm:w-3 sm:h-3 translate-x-[0.5px] fill-current" />
                    </span>
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => onOpenHowItWorks('video')}
                  className="min-h-[44px] px-0.5 text-[15px] sm:text-[16px] font-bold text-[#64498f] dark:text-[#c8b1ec] hover:underline inline-flex items-center cursor-pointer transition-colors whitespace-nowrap"
                >
                  <span>Ver o vídeo</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => (onOpenLogin ? onOpenLogin() : onSelectMode('familia'))}
                className="min-h-[44px] px-1 text-[14px] sm:text-[15px] font-medium text-[#5c5073] dark:text-[#d6cee6] hover:text-[#64498f] dark:hover:text-[#c8b1ec] underline decoration-[#5c5073]/55 underline-offset-4 inline-flex items-center cursor-pointer transition-colors whitespace-nowrap shrink-0"
              >
                Já tenho conta
              </button>
            </div>
          </div>

          {/* Desktop Framed Vertical Video Opening Card (Exact Frame from carelink-em-pe_ef095b2e.mp4) */}
          <div className="hidden lg:block lg:col-span-5">
            <div className="relative mx-auto max-w-[420px] aspect-[4/5] rounded-[36px] overflow-hidden bg-gradient-to-b from-[#ebe4df] to-[#faf8ff] dark:from-[#241c33] dark:to-[#1e1927] shadow-[0_28px_60px_-28px_rgba(47,38,64,0.28)]">
              <img
                src={thumbPortraitSrc}
                alt="Cuidadora e profissional de enfermagem usando o celular em ambiente tranquilo"
                decoding="async"
                fetchPriority="high"
                referrerPolicy="no-referrer"
                onError={() => setThumbFailed(true)}
                className="w-full h-full object-cover object-top"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-[34%] bg-gradient-to-t from-[#faf8ff]/90 via-[#faf8ff]/35 to-transparent dark:from-[#120f18]/90 dark:via-[#120f18]/35 dark:to-transparent"
              />
              <button
                type="button"
                onClick={() => onOpenHowItWorks('video')}
                className="absolute bottom-4 left-4 right-4 min-h-[54px] px-4 py-2 rounded-full carelink-floating-bar flex items-center justify-between gap-3 text-left cursor-pointer active:scale-[0.985] carelink-spring"
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <span className="w-9 h-9 rounded-full bg-[#dfd5fa] dark:bg-[#4b3b6e] text-[#43335e] dark:text-white flex items-center justify-center shrink-0">
                    <Play className="w-3.5 h-3.5 translate-x-[0.5px] fill-current" />
                  </span>
                  <span className="min-w-0">
                    <strong className="block text-xs font-bold text-[#2f2640] dark:text-[#f1eff6] truncate">
                      Assistir apresentação em vídeo
                    </strong>
                    <span className="block text-[11px] text-[#645b76] dark:text-[#bab3cb] truncate">
                      31 segundos · sem cadastro para explorar
                    </span>
                  </span>
                </span>
                <ArrowRight className="w-4 h-4 text-[#64498f] dark:text-[#c8b1ec] shrink-0" />
              </button>
            </div>
          </div>
        </div>

        {/* Desktop-only subtle bottom links so mobile 100dvh stays 100% pure & uncluttered like reference */}
        <footer className="hidden sm:flex max-w-7xl w-full mx-auto pt-2 pb-safe items-center justify-between gap-3 text-[11px] text-[#645b76] dark:text-[#bab3cb] shrink-0">
          <button
            type="button"
            onClick={() => onOpenHowItWorks('stories')}
            className="min-h-[36px] inline-flex items-center hover:text-[#64498f] dark:hover:text-[#ded0f6] hover:underline cursor-pointer"
          >
            Ver passo a passo
          </button>
          {onOpenExecutiveHub && (
            <button
              type="button"
              onClick={onOpenExecutiveHub}
              className="min-h-[36px] inline-flex items-center hover:text-[#2f2640] dark:hover:text-white hover:underline cursor-pointer whitespace-nowrap"
            >
              Acesso Institucional &amp; Governança
            </button>
          )}
        </footer>
      </section>
    </div>
  );
}
