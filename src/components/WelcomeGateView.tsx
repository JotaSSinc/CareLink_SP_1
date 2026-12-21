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
    <div className="min-h-[100dvh] flex flex-col bg-[#f8f7fa] dark:bg-[#06060a] editorial-ambient-glow text-[#0d0d12] dark:text-[#f5f5f8]">
      {/* Minimalist Concierge Top Bar — zero overflow at 360px */}
      <header className="px-4 sm:px-6 pt-3.5 pb-2 sm:pt-6 sm:pb-3 max-w-4xl w-full mx-auto flex items-center justify-between gap-2 shrink-0">
        <div className="inline-flex items-center min-w-0">
          <BrandWordmark size="md" priority />
        </div>

        <div className="inline-flex items-center gap-1.5 sm:gap-2 shrink-0">
          {onToggleTheme && (
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'Alternar para tema claro Porcelana' : 'Alternar para tema escuro Obsidiana'}
              title={theme === 'dark' ? 'Tema Claro Porcelana' : 'Tema Escuro Obsidiana'}
              className="w-11 h-11 rounded-full border border-black/[0.08] dark:border-white/[0.1] bg-white/85 dark:bg-[#101018]/90 text-[#0d0d12] dark:text-[#f5f5f8] hover:border-[#820ad1] dark:hover:border-[#c084fc] inline-flex items-center justify-center active:scale-[0.95] carelink-spring cursor-pointer shrink-0"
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
            className="min-h-[44px] px-3 sm:px-4 rounded-full text-xs sm:text-sm font-semibold text-[#3a3a40] dark:text-[#d4d4e0] hover:text-[#820ad1] dark:hover:text-[#d8b4fe] inline-flex items-center gap-1.5 carelink-spring cursor-pointer whitespace-nowrap"
          >
            <PlayCircle className="w-4 h-4 text-[#820ad1] dark:text-[#c084fc] shrink-0" />
            <span>Como funciona</span>
          </button>
        </div>
      </header>

      {/* Main Concierge Stage */}
      <main className="flex-1 flex items-center justify-center px-4 sm:px-6 pt-3 pb-6 sm:py-8">
        <div className="w-full max-w-2xl space-y-6 sm:space-y-8">
          {/* Editorial Hero Header */}
          <div className="text-center space-y-2.5 sm:space-y-3.5">
            <p className="font-mono text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.16em] text-[#820ad1] dark:text-[#c084fc]">
              São Paulo &amp; Grande ABC · Curadoria Clínica
            </p>
            <h1 className="font-display text-[28px] sm:text-[42px] font-extrabold text-[#0d0d12] dark:text-white leading-[1.08] tracking-[-0.04em] text-balance">
              Cuidado verificado, sem intermediação.
            </h1>
            <p className="text-sm sm:text-base text-[#52525b] dark:text-[#a1a1b2] leading-relaxed max-w-md mx-auto text-pretty">
              Escolha como você deseja entrar agora.
            </p>
          </div>

          {/* Asymmetric Luxury Bento Entry */}
          <div
            role="group"
            aria-label="Escolha seu perfil de acesso"
            className="space-y-3.5"
          >
            {/* Signature Ultravioleta Card — Profissional */}
            <button
              type="button"
              onClick={() => onSelectMode('profissional')}
              className="group w-full rounded-[26px] sm:rounded-[30px] p-5 sm:p-7 text-left text-white carelink-ultraviolet-card active:scale-[0.985] carelink-spring cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c084fc]"
            >
              <div className="relative z-10 flex items-start justify-between gap-4">
                <div className="space-y-3 min-w-0">
                  <div className="inline-flex items-center gap-2">
                    <span className="w-9 h-9 rounded-xl bg-white/14 border border-white/15 backdrop-blur-md flex items-center justify-center shrink-0">
                      <ShieldCheck className="w-[18px] h-[18px] text-[#f3e8ff]" />
                    </span>
                    <span className="font-mono text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.14em] text-[#e9d5ff]">
                      60 dias grátis · R$ 0 comissão
                    </span>
                  </div>

                  <div className="space-y-1">
                    <p className="font-display text-xl sm:text-2xl font-extrabold tracking-[-0.03em] leading-tight text-white">
                      Profissional
                    </p>
                    <p className="text-xs sm:text-sm text-[#e9d5ff]/90 leading-relaxed max-w-md">
                      Enfermeiros, técnicos, auxiliares e cuidadores.{' '}
                      <span className="font-mono font-semibold text-white tabular-nums">
                        R$ 25/mês
                      </span>{' '}
                      após os 60 dias grátis, com cancelamento em 1 clique.
                    </p>
                  </div>
                </div>

                <span
                  aria-hidden="true"
                  className="w-11 h-11 rounded-full bg-white/14 border border-white/20 backdrop-blur-md flex items-center justify-center shrink-0 text-white group-hover:bg-white/22 transition-colors"
                >
                  <ArrowRight className="w-5 h-5 transition-transform duration-200 group-hover:translate-x-0.5" />
                </span>
              </div>
            </button>

            {/* Companion 2-Column Editorial Row — Família & Clínica / ILPI (PJ) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {/* Família */}
              <button
                type="button"
                onClick={() => onSelectMode('familia')}
                className="group w-full min-h-[124px] rounded-[24px] sm:rounded-[26px] p-5 bg-white dark:bg-[#101018] carelink-surface carelink-card-lift text-left flex flex-col justify-between gap-4 active:scale-[0.985] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#820ad1] dark:focus-visible:ring-[#c084fc]"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="w-11 h-11 rounded-2xl bg-[#f6eefc] dark:bg-[#820ad1]/20 border border-[#d9b8f1]/50 dark:border-[#c084fc]/20 text-[#820ad1] dark:text-[#d8b4fe] flex items-center justify-center shrink-0">
                    <HeartHandshake className="w-5 h-5" />
                  </span>
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#6807aa] dark:text-[#d8b4fe]">
                    Gratuito
                  </span>
                </div>

                <div className="flex items-end justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <p className="font-display text-lg font-bold tracking-[-0.025em] text-[#0d0d12] dark:text-white leading-snug">
                      Família
                    </p>
                    <p className="text-xs sm:text-[13px] text-[#52525b] dark:text-[#a1a1b2] leading-snug">
                      Busca gratuita de profissionais verificados no seu bairro.
                    </p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-[#820ad1] dark:text-[#c084fc] shrink-0 mb-0.5 transition-transform duration-200 group-hover:translate-x-0.5" />
                </div>
              </button>

              {/* Clínica / ILPI (PJ) */}
              <button
                type="button"
                onClick={() => onSelectMode('pj')}
                className="group w-full min-h-[124px] rounded-[24px] sm:rounded-[26px] p-5 bg-white dark:bg-[#101018] carelink-surface carelink-card-lift text-left flex flex-col justify-between gap-4 active:scale-[0.985] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#820ad1] dark:focus-visible:ring-[#c084fc]"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="w-11 h-11 rounded-2xl bg-[#f1f1f6] dark:bg-white/[0.06] border border-black/[0.06] dark:border-white/[0.1] text-[#0d0d12] dark:text-[#f5f5f8] flex items-center justify-center shrink-0">
                    <Building2 className="w-5 h-5" />
                  </span>
                  <span className="font-mono text-[11px] font-semibold tabular-nums text-[#3a3a40] dark:text-[#d4d4e0]">
                    R$ 100/mês
                  </span>
                </div>

                <div className="flex items-end justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <p className="font-display text-lg font-bold tracking-[-0.025em] text-[#0d0d12] dark:text-white leading-snug">
                      Clínica / ILPI (PJ)
                    </p>
                    <p className="text-xs sm:text-[13px] text-[#52525b] dark:text-[#a1a1b2] leading-snug">
                      Sem período grátis · gestão de escalas, lotes e turnos 24h.
                    </p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-[#820ad1] dark:text-[#c084fc] shrink-0 mb-0.5 transition-transform duration-200 group-hover:translate-x-0.5" />
                </div>
              </button>
            </div>
          </div>

          {/* Architectural Trust Strip — Zero Pills */}
          <div className="pt-4 border-t border-black/[0.06] dark:border-white/[0.08] grid grid-cols-3 gap-2 text-center">
            <div>
              <p className="font-mono text-xs sm:text-sm font-bold text-[#0d0d12] dark:text-white tabular-nums">
                R$ 0
              </p>
              <p className="text-[11px] text-[#52525b] dark:text-[#9a9aad]">
                Comissão
              </p>
            </div>
            <div className="border-x border-black/[0.06] dark:border-white/[0.08] px-1">
              <p className="font-mono text-xs sm:text-sm font-bold text-[#0d0d12] dark:text-white tabular-nums">
                10 polos
              </p>
              <p className="text-[11px] text-[#52525b] dark:text-[#9a9aad]">
                SP &amp; ABC
              </p>
            </div>
            <div>
              <p className="font-mono text-xs sm:text-sm font-bold text-[#820ad1] dark:text-[#c084fc]">
                Coren-SP
              </p>
              <p className="text-[11px] text-[#52525b] dark:text-[#9a9aad]">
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
            className="min-h-[44px] px-3 inline-flex items-center text-[11px] font-medium text-[#73737c] dark:text-[#7c7c90] hover:text-[#0d0d12] dark:hover:text-[#e5e5ef] hover:underline transition-colors cursor-pointer whitespace-nowrap"
          >
            Acesso Institucional &amp; Governança
          </button>
        </footer>
      )}
    </div>
  );
}
