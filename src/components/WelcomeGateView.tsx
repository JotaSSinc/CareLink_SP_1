import {
  ArrowRight,
  Building2,
  HeartHandshake,
  Moon,
  PlayCircle,
  ShieldCheck,
  Sun,
} from 'lucide-react';
import type { CareLinkEntryMode } from '../lib/qualityMetrics';
import { BrandWordmark } from './BrandLogo';

interface WelcomeGateViewProps {
  onSelectMode: (mode: CareLinkEntryMode) => void;
  onOpenHowItWorks: () => void;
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
  return (
    <div className="min-h-[100dvh] flex flex-col bg-[#faf9f7] dark:bg-[#0a0b0f] editorial-ambient-glow text-[#111318] dark:text-[#f5f5f8]">
      {/* Minimalist Editorial Top Bar — single logo, zero overlap at 360px */}
      <header className="px-4 sm:px-6 pt-3.5 pb-2 sm:pt-6 sm:pb-3 max-w-4xl w-full mx-auto flex items-center justify-between gap-3 shrink-0">
        <div className="inline-flex items-center min-w-0 shrink">
          <BrandWordmark size="responsive" priority />
        </div>

        <div className="inline-flex items-center gap-1.5 sm:gap-2 shrink-0">
          {onToggleTheme && (
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'Alternar para tema claro Porcelana Seda' : 'Alternar para tema escuro Obsidiana'}
              title={theme === 'dark' ? 'Tema Claro Porcelana Seda' : 'Tema Escuro Obsidiana'}
              className="w-11 h-11 rounded-full border border-[rgba(15,17,23,0.08)] dark:border-white/[0.12] bg-white dark:bg-[#111318] text-[#111318] dark:text-[#f5f5f8] hover:border-[#6d0eb5] dark:hover:border-[#c084fc] inline-flex items-center justify-center active:scale-[0.96] carelink-spring cursor-pointer shrink-0"
            >
              {theme === 'dark' ? (
                <Sun className="w-[18px] h-[18px] text-[#e9d5ff]" />
              ) : (
                <Moon className="w-[18px] h-[18px] text-[#4e0580]" />
              )}
            </button>
          )}
          <button
            type="button"
            onClick={onOpenHowItWorks}
            className="min-h-[44px] px-2.5 sm:px-4 rounded-full text-xs sm:text-sm font-semibold text-[#434753] dark:text-[#d6d7e2] hover:text-[#6d0eb5] dark:hover:text-[#d8b4fe] inline-flex items-center gap-1.5 active:scale-[0.98] carelink-spring cursor-pointer whitespace-nowrap shrink-0"
          >
            <PlayCircle className="w-4 h-4 text-[#6d0eb5] dark:text-[#c084fc] shrink-0" />
            <span>Como funciona</span>
          </button>
        </div>
      </header>

      {/* Main Editorial Stage */}
      <main className="flex-1 flex items-center justify-center px-4 sm:px-6 pt-3 pb-7 sm:py-10">
        <div className="w-full max-w-2xl space-y-6 sm:space-y-9">
          {/* Editorial Hero Header */}
          <div className="text-center space-y-2.5 sm:space-y-3.5">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6d0eb5] dark:text-[#d8b4fe] whitespace-nowrap">
              São Paulo &amp; ABC · Curadoria
            </p>
            <h1 className="font-display text-[29px] sm:text-[44px] font-extrabold text-[#111318] dark:text-white leading-[1.06] tracking-[-0.03em] text-balance">
              Cuidado verificado, sem intermediação.
            </h1>
            <p className="text-sm sm:text-base text-[#434753] dark:text-[#b6b8c9] leading-relaxed max-w-md mx-auto text-pretty">
              Escolha como você deseja entrar agora.
            </p>
          </div>

          {/* Editorial 3-Profile Entry Stack */}
          <div
            role="group"
            aria-label="Escolha seu perfil de acesso"
            className="space-y-3.5 sm:space-y-4"
          >
            {/* Profissional — Elevated White with Surgical Ultraviolet Micro-Highlight & Focal CTA */}
            <button
              type="button"
              onClick={() => onSelectMode('profissional')}
              className="group w-full rounded-[24px] sm:rounded-[28px] p-5 sm:p-7 text-left bg-white dark:bg-[#111318] carelink-editorial-focus carelink-card-lift active:scale-[0.98] carelink-spring cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6d0eb5] dark:focus-visible:ring-[#c084fc]"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 sm:gap-5">
                <div className="space-y-2.5 sm:space-y-3 min-w-0">
                  <div className="flex items-center gap-3">
                    <span className="w-10 h-10 rounded-xl bg-[#f6eefc] dark:bg-[#6d0eb5]/20 border border-[#6d0eb5]/15 dark:border-[#c084fc]/25 text-[#6d0eb5] dark:text-[#d8b4fe] inline-flex items-center justify-center shrink-0">
                      <ShieldCheck className="w-5 h-5" />
                    </span>
                    <div className="min-w-0">
                      <p className="font-mono text-[11px] font-semibold text-[#6d0eb5] dark:text-[#d8b4fe] tabular-nums leading-snug">
                        <span className="whitespace-nowrap">60 dias grátis</span> · <span className="whitespace-nowrap">R$ 25/mês</span>
                      </p>
                      <p className="font-display text-xl sm:text-2xl font-extrabold tracking-[-0.03em] leading-tight text-[#111318] dark:text-white mt-0.5">
                        Profissional
                      </p>
                    </div>
                  </div>

                  <p className="text-[13px] sm:text-sm text-[#434753] dark:text-[#c4c6d4] leading-relaxed max-w-md text-pretty">
                    Enfermeiros, técnicos, auxiliares e cuidadores.{' '}
                    <span className="font-mono font-semibold text-[#111318] dark:text-white tabular-nums whitespace-nowrap">
                      R$ 0
                    </span>{' '}
                    de comissão e cancelamento em{' '}
                    <span className="whitespace-nowrap">1 clique</span>.
                  </p>
                </div>

                <span
                  aria-hidden="true"
                  className="min-h-[44px] px-5 py-2.5 rounded-full bg-[#6d0eb5] group-hover:bg-[#5b0a99] text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 shrink-0 carelink-spring"
                >
                  <span>Entrar</span>
                  <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                </span>
              </div>
            </button>

            {/* Companion 2-Column Editorial Row — Família & Clínica / ILPI (PJ) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
              {/* Família */}
              <button
                type="button"
                onClick={() => onSelectMode('familia')}
                className="group w-full min-h-[144px] rounded-[24px] p-5 sm:p-6 bg-white dark:bg-[#111318] carelink-surface carelink-card-lift text-left flex flex-col justify-between gap-4 active:scale-[0.98] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6d0eb5] dark:focus-visible:ring-[#c084fc]"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="w-10 h-10 rounded-xl bg-[#faf9f7] dark:bg-white/[0.06] border border-[rgba(15,17,23,0.08)] dark:border-white/[0.1] text-[#111318] dark:text-[#f5f5f8] flex items-center justify-center shrink-0">
                    <HeartHandshake className="w-5 h-5" />
                  </span>
                  <span className="font-mono text-xs font-semibold tabular-nums text-[#434753] dark:text-[#d6d7e2]">
                    Gratuito · R$ 0
                  </span>
                </div>

                <div className="flex items-end justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <p className="font-display text-lg font-bold tracking-[-0.03em] text-[#111318] dark:text-white leading-snug">
                      Família
                    </p>
                    <p className="text-xs sm:text-[13px] text-[#434753] dark:text-[#b6b8c9] leading-relaxed">
                      Busca gratuita de profissionais verificados no seu bairro.
                    </p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-[#6d0eb5] dark:text-[#c084fc] shrink-0 mb-0.5 transition-transform duration-200 group-hover:translate-x-0.5" />
                </div>
              </button>

              {/* Clínica / ILPI (PJ) */}
              <button
                type="button"
                onClick={() => onSelectMode('pj')}
                className="group w-full min-h-[144px] rounded-[24px] p-5 sm:p-6 bg-white dark:bg-[#111318] carelink-surface carelink-card-lift text-left flex flex-col justify-between gap-4 active:scale-[0.98] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6d0eb5] dark:focus-visible:ring-[#c084fc]"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="w-10 h-10 rounded-xl bg-[#faf9f7] dark:bg-white/[0.06] border border-[rgba(15,17,23,0.08)] dark:border-white/[0.1] text-[#111318] dark:text-[#f5f5f8] flex items-center justify-center shrink-0">
                    <Building2 className="w-5 h-5" />
                  </span>
                  <span className="font-mono text-xs font-semibold tabular-nums text-[#111318] dark:text-white">
                    R$ 100/mês
                  </span>
                </div>

                <div className="flex items-end justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <p className="font-display text-lg font-bold tracking-[-0.03em] text-[#111318] dark:text-white leading-snug">
                      Clínica / ILPI (PJ)
                    </p>
                    <p className="text-xs sm:text-[13px] text-[#434753] dark:text-[#b6b8c9] leading-relaxed">
                      Sem período grátis · gestão de escalas, lotes e turnos 24h.
                    </p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-[#6d0eb5] dark:text-[#c084fc] shrink-0 mb-0.5 transition-transform duration-200 group-hover:translate-x-0.5" />
                </div>
              </button>
            </div>
          </div>

          {/* Architectural Trust Strip — Pure Typography & Hairlines */}
          <div className="pt-5 border-t border-[rgba(15,17,23,0.08)] dark:border-white/[0.1] grid grid-cols-3 gap-2 text-center">
            <div>
              <p className="font-mono text-xs sm:text-sm font-bold text-[#111318] dark:text-white tabular-nums">
                R$ 0
              </p>
              <p className="text-xs text-[#5a5e6b] dark:text-[#b6b8c9] mt-0.5">
                Comissão
              </p>
            </div>
            <div className="border-x border-[rgba(15,17,23,0.08)] dark:border-white/[0.1] px-1">
              <p className="font-mono text-xs sm:text-sm font-bold text-[#111318] dark:text-white tabular-nums">
                10 polos
              </p>
              <p className="text-xs text-[#5a5e6b] dark:text-[#b6b8c9] mt-0.5">
                SP &amp; ABC
              </p>
            </div>
            <div>
              <p className="font-mono text-xs sm:text-sm font-bold text-[#6d0eb5] dark:text-[#d8b4fe]">
                Coren-SP
              </p>
              <p className="text-xs text-[#5a5e6b] dark:text-[#b6b8c9] mt-0.5">
                Conferido
              </p>
            </div>
          </div>
        </div>
      </main>

      {onOpenExecutiveHub && (
        <footer className="px-4 sm:px-6 pt-1 pb-4 pb-safe max-w-4xl w-full mx-auto flex items-center justify-center shrink-0">
          <button
            type="button"
            onClick={onOpenExecutiveHub}
            className="min-h-[44px] px-3 inline-flex items-center text-xs font-medium text-[#5a5e6b] dark:text-[#b6b8c9] hover:text-[#111318] dark:hover:text-white hover:underline transition-colors cursor-pointer whitespace-nowrap"
          >
            Acesso Institucional &amp; Governança
          </button>
        </footer>
      )}
    </div>
  );
}
