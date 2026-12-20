import { ArrowRight, Building2, HeartHandshake, PlayCircle, ShieldCheck } from 'lucide-react';
import type { CareLinkEntryMode } from '../lib/qualityMetrics';
import { BrandWordmark } from './BrandLogo';

interface WelcomeGateViewProps {
  onSelectMode: (mode: CareLinkEntryMode) => void;
  onOpenHowItWorks: () => void;
  onOpenExecutiveHub?: () => void;
}

export function WelcomeGateView({
  onSelectMode,
  onOpenHowItWorks,
  onOpenExecutiveHub,
}: WelcomeGateViewProps) {
  const choices: Array<{
    mode: CareLinkEntryMode;
    title: string;
    subtitle: string;
    icon: typeof HeartHandshake;
    highlighted?: boolean;
  }> = [
    {
      mode: 'familia',
      title: 'Preciso de cuidado (Família)',
      subtitle: 'Profissionais com Coren-SP no seu bairro.',
      icon: HeartHandshake,
    },
    {
      mode: 'pj',
      title: 'Sou Clínica ou ILPI (Empresa PJ)',
      subtitle: 'Escala por turno, sem comissão por plantão.',
      icon: Building2,
    },
    {
      mode: 'profissional',
      title: 'Sou Enfermeiro, Técnico ou Cuidador',
      subtitle: '60 dias grátis com telefone e registro protegidos.',
      icon: ShieldCheck,
      highlighted: true,
    },
  ];

  return (
    <div className="min-h-[100dvh] flex flex-col bg-[#f7f7f9] editorial-ambient-glow text-[#0d0d12]">
      <header className="px-4 sm:px-6 pt-3 pb-2 sm:pt-5 sm:pb-3 max-w-3xl w-full mx-auto flex items-center justify-between gap-3 shrink-0">
        <div className="inline-flex items-center gap-2">
          <BrandWordmark size="md" priority />
        </div>
        <button
          type="button"
          onClick={onOpenHowItWorks}
          className="min-h-[44px] px-3.5 py-2 rounded-full bg-white border border-black/[0.08] text-xs font-semibold text-[#0d0d12] hover:border-[#820ad1] hover:text-[#820ad1] inline-flex items-center gap-1.5 carelink-spring cursor-pointer whitespace-nowrap"
        >
          <PlayCircle className="w-4 h-4 text-[#820ad1] shrink-0" />
          <span>Como funciona</span>
        </button>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 sm:px-6 pt-2 pb-4 sm:py-6">
        <div className="w-full max-w-xl sm:max-w-2xl space-y-4 sm:space-y-6">
          <div className="text-center space-y-1.5 sm:space-y-2.5">
            <h1 className="font-display text-[24px] sm:text-4xl font-extrabold text-[#0d0d12] leading-[1.12] tracking-[-0.03em] text-balance">
              Cuidado verificado em São Paulo e Grande ABC.
            </h1>
            <p className="text-sm sm:text-base text-[#5e5e66] leading-relaxed text-pretty">
              Escolha como você deseja entrar agora.
            </p>
          </div>

          <div
            role="group"
            aria-label="Escolha seu perfil de acesso"
            className="space-y-2.5 sm:space-y-3"
          >
            {choices.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.mode}
                  type="button"
                  onClick={() => onSelectMode(item.mode)}
                  className={`group w-full min-h-[72px] sm:min-h-[80px] rounded-[22px] sm:rounded-[26px] px-4 py-3.5 sm:p-5 border text-left flex items-center justify-between gap-3 sm:gap-4 active:scale-[0.99] carelink-spring cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#820ad1] ${
                    item.highlighted
                      ? 'bg-[#820ad1] border-[#820ad1] text-white shadow-[0_12px_30px_rgba(130,10,209,0.22)] hover:bg-[#6807aa]'
                      : 'bg-white border-black/[0.07] text-[#0d0d12] shadow-[0_4px_18px_rgba(13,13,18,0.04)] hover:border-[#820ad1]/45'
                  }`}
                >
                  <div className="flex items-center gap-3 sm:gap-4 min-w-0">
                    <span
                      className={`w-11 h-11 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl shrink-0 flex items-center justify-center ${
                        item.highlighted
                          ? 'bg-white/15 text-white'
                          : 'bg-[#f6eefc] text-[#820ad1]'
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                    </span>
                    <div className="min-w-0 space-y-0.5">
                      <p className="font-display text-[15px] sm:text-lg font-bold leading-snug">
                        {item.title}
                      </p>
                      <p
                        className={`text-xs sm:text-sm leading-snug ${
                          item.highlighted ? 'text-[#f3e8fc]' : 'text-[#5e5e66]'
                        }`}
                      >
                        {item.subtitle}
                      </p>
                    </div>
                  </div>
                  <ArrowRight
                    className={`w-4 h-4 sm:w-5 sm:h-5 shrink-0 transition-transform group-hover:translate-x-0.5 ${
                      item.highlighted ? 'text-white' : 'text-[#820ad1]'
                    }`}
                  />
                </button>
              );
            })}
          </div>

          <p className="text-center text-xs leading-relaxed text-[#5e5e66] text-pretty">
            Zero comissão por plantão · Coren-SP conferido · Troque de modo quando quiser
          </p>
        </div>
      </main>

      {onOpenExecutiveHub && (
        <footer className="px-4 sm:px-6 pt-1 pb-4 pb-safe max-w-3xl w-full mx-auto flex items-center justify-center shrink-0">
          <button
            type="button"
            onClick={onOpenExecutiveHub}
            className="min-h-[44px] px-3 inline-flex items-center text-[11px] font-medium text-[#73737c] hover:text-[#0d0d12] hover:underline transition-colors cursor-pointer whitespace-nowrap"
          >
            Acesso Institucional &amp; Governança
          </button>
        </footer>
      )}
    </div>
  );
}
