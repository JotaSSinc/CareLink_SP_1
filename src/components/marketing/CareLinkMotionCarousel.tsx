import { useEffect, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Lock,
  MapPin,
  MessageSquare,
  Pause,
  Play,
  ShieldCheck,
} from 'lucide-react';

interface ReelStep {
  id: 0 | 1 | 2;
  numero: string;
  titulo: string;
  resumo: string;
  detalhe: string;
  duracaoLabel: string;
}

const REEL_STEPS: ReelStep[] = [
  {
    id: 0,
    numero: '01',
    titulo: 'Cadastro rápido por bairro',
    resumo: 'Escolha sua região principal, até 4 bairros vizinhos e sua categoria real.',
    detalhe:
      'Exibição pública protegida: Primeiro Nome + Inicial. Seu telefone e CPF nunca vão para a vitrine.',
    duracaoLabel: '2 min',
  },
  {
    id: 1,
    numero: '02',
    titulo: 'Conferência privada do Coren-SP',
    resumo: 'Envie foto da carteira (PDF/JPG/PNG até 5 MB) para cofre privado de moderação.',
    detalhe:
      'O número literal do Coren-SP fica oculto da vitrine pública, liberando elegibilidade ao Selo regional.',
    duracaoLabel: 'Cofre privado',
  },
  {
    id: 2,
    numero: '03',
    titulo: 'Chat blindado sem comissão',
    resumo: 'Converse direto com famílias e ILPIs do seu bairro sem expor telefone, e-mail ou CPF.',
    detalhe:
      'Combine turnos com total autonomia: R$ 0 de comissão sobre plantão e sem vínculo trabalhista forçado.',
    duracaoLabel: 'R$ 0 taxa',
  },
];

interface CareLinkMotionCarouselProps {
  onStartOnboarding?: () => void;
}

export function CareLinkMotionCarousel({ onStartOnboarding }: CareLinkMotionCarouselProps) {
  const [activeStep, setActiveStep] = useState<0 | 1 | 2>(0);
  const [manualPaused, setManualPaused] = useState(false);
  const [isTouchHolding, setIsTouchHolding] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  // Respect prefers-reduced-motion dynamically
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setPrefersReducedMotion(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  const isPaused = manualPaused || isTouchHolding || prefersReducedMotion;

  const goToStep = (next: 0 | 1 | 2, pauseAuto = false) => {
    setActiveStep(next);
    if (pauseAuto) setManualPaused(true);
  };

  const handlePrev = () => {
    goToStep(((activeStep + 2) % 3) as 0 | 1 | 2, true);
  };

  const handleNext = () => {
    goToStep(((activeStep + 1) % 3) as 0 | 1 | 2, true);
  };

  const handleProgressComplete = () => {
    if (isPaused) return;
    setActiveStep((curr) => ((curr + 1) % 3) as 0 | 1 | 2);
  };

  return (
    <section
      id="como-funciona"
      role="region"
      aria-roledescription="carousel"
      aria-label="Como o CareLink SP funciona em 3 passos"
      data-paused={isPaused ? 'true' : 'false'}
      onPointerDown={(e) => {
        if (e.pointerType === 'touch') setIsTouchHolding(true);
      }}
      onPointerUp={() => setIsTouchHolding(false)}
      onPointerCancel={() => setIsTouchHolding(false)}
      onPointerLeave={() => setIsTouchHolding(false)}
      className="carelink-reel-root scroll-mt-24 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center min-w-0"
    >
      {/* Left column: synchronized narrative controls */}
      <div className="lg:col-span-6 space-y-6 min-w-0">
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6d0eb5] dark:text-[#c084fc]">
              Como funciona na prática · <span className="tabular-nums">3 passos</span>
            </p>
            {!prefersReducedMotion && (
              <button
                type="button"
                onClick={() => setManualPaused((v) => !v)}
                aria-label={
                  manualPaused
                    ? 'Reproduzir demonstração automática'
                    : 'Pausar demonstração automática'
                }
                aria-pressed={manualPaused}
                className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[rgba(15,17,23,0.1)] dark:border-white/[0.12] bg-white dark:bg-[#161622] text-xs font-semibold text-[#111318] dark:text-white hover:border-[#6d0eb5] hover:text-[#6d0eb5] dark:hover:text-[#c084fc] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6d0eb5] carelink-spring cursor-pointer"
              >
                {manualPaused ? (
                  <>
                    <Play className="w-3.5 h-3.5 text-[#6d0eb5] dark:text-[#c084fc]" aria-hidden="true" />
                    Reproduzir
                  </>
                ) : (
                  <>
                    <Pause className="w-3.5 h-3.5 text-[#6d0eb5] dark:text-[#c084fc]" aria-hidden="true" />
                    Pausar
                  </>
                )}
              </button>
            )}
          </div>
          <h2 className="font-display text-2xl sm:text-4xl font-extrabold text-[#111318] dark:text-white tracking-[-0.03em] leading-[1.08] text-balance">
            Três passos rápidos para sair dos grupos lotados
          </h2>
          {prefersReducedMotion && (
            <p className="text-xs text-[#5a5e6b] dark:text-[#a1a1b2]">
              Modo movimento reduzido ativo — use os botões abaixo para alternar os passos.
            </p>
          )}
        </div>

        <div className="divide-y divide-[rgba(15,17,23,0.08)] dark:divide-white/[0.08] border-t border-b border-[rgba(15,17,23,0.08)] dark:border-white/[0.08]">
          {REEL_STEPS.map((step) => {
            const isActive = activeStep === step.id;
            return (
              <button
                key={step.numero}
                type="button"
                aria-current={isActive ? 'step' : undefined}
                onClick={() => goToStep(step.id, true)}
                className={`w-full min-h-[56px] text-left py-4 sm:py-5 px-4 border-l-2 active:scale-[0.995] carelink-spring cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#6d0eb5] ${
                  isActive
                    ? 'bg-white dark:bg-[#101018] border-l-[#6d0eb5] dark:border-l-[#c084fc]'
                    : 'border-l-transparent hover:bg-white/70 dark:hover:bg-[#101018]/70'
                }`}
              >
                <div className="flex items-baseline justify-between gap-3">
                  <span
                    className={`font-display text-base font-bold tracking-[-0.02em] ${
                      isActive ? 'text-[#6d0eb5] dark:text-[#c084fc]' : 'text-[#111318] dark:text-white'
                    }`}
                  >
                    <span className="font-mono tabular-nums">{step.numero}.</span> {step.titulo}
                  </span>
                  <span className="font-mono text-xs text-[#5a5e6b] dark:text-[#a1a1b2] tabular-nums shrink-0">
                    {step.duracaoLabel}
                  </span>
                </div>
                <p className="text-sm text-[#434753] dark:text-[#a1a1b2] mt-1.5 leading-relaxed">
                  {step.resumo}
                </p>
                {isActive && (
                  <p className="text-xs text-[#4e0580] dark:text-[#e9d5ff] mt-2 leading-relaxed font-medium">
                    {step.detalhe}
                  </p>
                )}
              </button>
            );
          })}
        </div>

        {onStartOnboarding && (
          <div className="pt-1 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onStartOnboarding}
              className="min-h-[48px] inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#6d0eb5] text-white text-sm font-bold hover:bg-[#5b0a99] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6d0eb5] focus-visible:ring-offset-2 carelink-spring cursor-pointer"
            >
              Criar perfil grátis (60d)
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
            <span className="text-xs text-[#5a5e6b] dark:text-[#a1a1b2] tabular-nums">
              Sem cartão · Cancele em 1 clique
            </span>
          </div>
        )}
      </div>

      {/* Right column: CSS-animated short-form mobile reel preview */}
      <div className="lg:col-span-6 flex justify-center min-w-0">
        <div className="w-full max-w-[390px] bg-[#111318] rounded-[2.25rem] p-3 border border-white/[0.1] shadow-[0_24px_56px_-20px_rgba(17,19,24,0.32)] overflow-hidden">
          <div className="bg-white dark:bg-[#101018] rounded-[1.75rem] overflow-hidden min-h-[444px] flex flex-col justify-between">
            {/* Top progress segments (pure CSS keyframe synced) */}
            <div className="px-4 pt-3.5 pb-3 border-b border-[rgba(15,17,23,0.08)] dark:border-white/[0.08] space-y-2.5">
              <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Progresso dos passos">
                {REEL_STEPS.map((step) => {
                  const isPast = step.id < activeStep;
                  const isCurrent = step.id === activeStep;
                  return (
                    <button
                      key={step.id}
                      type="button"
                      aria-label={`Ir para passo ${step.id + 1}: ${step.titulo}`}
                      aria-current={isCurrent ? 'step' : undefined}
                      onClick={() => goToStep(step.id, true)}
                      className="min-h-[44px] flex items-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6d0eb5] rounded-full"
                    >
                      <span className="w-full h-1 rounded-full bg-[rgba(15,17,23,0.1)] dark:bg-white/[0.12] overflow-hidden">
                        {isPast && <span className="block h-full w-full bg-[#6d0eb5] dark:bg-[#c084fc]" />}
                        {isCurrent && (
                          <span
                            key={`progress-${activeStep}-${prefersReducedMotion ? 'static' : 'anim'}`}
                            onAnimationEnd={handleProgressComplete}
                            className={`block h-full w-full bg-[#6d0eb5] dark:bg-[#c084fc] ${
                              prefersReducedMotion ? '' : 'carelink-reel-progress-bar'
                            }`}
                          />
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="font-display text-sm font-extrabold text-[#111318] dark:text-white tracking-[-0.03em]">
                  CareLink <span className="text-[#6d0eb5] dark:text-[#c084fc]">SP</span>
                </span>
                <span className="font-mono text-[11px] text-[#5a5e6b] dark:text-[#a1a1b2] tabular-nums">
                  {activeStep + 1} / 3 · {isPaused ? 'pausado' : 'ao vivo'}
                </span>
              </div>
            </div>

            {/* Active animated visual frame */}
            <div
              key={activeStep}
              aria-live="polite"
              aria-atomic="true"
              className="carelink-reel-slide flex-1 p-5 flex flex-col justify-center min-w-0"
            >
              {activeStep === 0 && (
                <div className="space-y-4">
                  <div className="space-y-1">
                    <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-[#6d0eb5] dark:text-[#c084fc]">
                      Estado 01 · Cadastro rápido
                    </p>
                    <h3 className="font-display text-lg font-bold text-[#111318] dark:text-white tracking-[-0.03em] leading-snug">
                      Bairro e categoria definidos em <span className="tabular-nums">2 min</span>
                    </h3>
                  </div>

                  <div className="carelink-reel-item carelink-reel-item-delay-1 bg-[#faf9f7] dark:bg-[#161622] border border-[rgba(15,17,23,0.08)] dark:border-white/[0.08] rounded-2xl p-4 space-y-3 text-xs">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[11px] text-[#5a5e6b] dark:text-[#a1a1b2]">Exibição pública protegida</p>
                        <p className="font-display text-sm font-bold leading-snug text-[#111318] dark:text-white mt-0.5 break-words">
                          Mariana S.
                        </p>
                        <p className="text-[#434753] dark:text-[#d4d4e0]">Técnica de Enfermagem</p>
                      </div>
                      <span className="font-mono text-[10px] font-semibold text-[#6d0eb5] dark:text-[#c084fc] shrink-0">
                        LGPD Art. 18
                      </span>
                    </div>

                    <div className="flex items-start gap-1.5 text-[#111318] dark:text-white font-medium leading-snug">
                      <MapPin className="w-3.5 h-3.5 text-[#6d0eb5] dark:text-[#c084fc] shrink-0 mt-0.5" aria-hidden="true" />
                      <span className="break-words min-w-0">Moema · Vila Mariana · Brooklin</span>
                    </div>

                    <div className="pt-2.5 border-t border-[rgba(15,17,23,0.08)] dark:border-white/[0.08] text-[11px] text-[#5a5e6b] dark:text-[#a1a1b2]">
                      Home Care / NEAD · ILPI / Demências · Pós-operatório
                    </div>
                  </div>

                  <div className="carelink-reel-item carelink-reel-item-delay-2 flex items-center justify-between px-4 py-3 rounded-xl bg-[#111318] dark:bg-[#1e152c] text-white text-xs font-semibold">
                    <span>60 dias grátis no lançamento</span>
                    <span className="font-mono tabular-nums text-[#e9d5ff]">R$ 0 hoje</span>
                  </div>
                </div>
              )}

              {activeStep === 1 && (
                <div className="space-y-4">
                  <div className="space-y-1">
                    <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-[#6d0eb5] dark:text-[#c084fc]">
                      Estado 02 · Coren-SP privado
                    </p>
                    <h3 className="font-display text-lg font-bold text-[#111318] dark:text-white tracking-[-0.03em] leading-snug">
                      Documento conferido em cofre privado
                    </h3>
                  </div>

                  <div className="carelink-reel-item carelink-reel-item-delay-1 bg-[#faf9f7] dark:bg-[#161622] border border-[rgba(15,17,23,0.08)] dark:border-white/[0.08] rounded-2xl p-4 space-y-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-[#6d0eb5] text-white flex items-center justify-center shrink-0">
                        <ShieldCheck className="w-5 h-5" aria-hidden="true" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#111318] dark:text-white">Coren-SP conferido</p>
                        <p className="text-xs text-[#6d0eb5] dark:text-[#c084fc] font-mono tabular-nums">
                          Registro: ••••••/SP (oculto)
                        </p>
                      </div>
                    </div>
                    <p className="text-xs text-[#434753] dark:text-[#a1a1b2] leading-relaxed">
                      PDF/JPG/PNG até 5 MB validado e isolado da vitrine pública — acesso restrito à curadoria via link temporário.
                    </p>
                  </div>

                  <div className="carelink-reel-item carelink-reel-item-delay-2 flex items-center justify-between gap-2 text-xs pt-1">
                    <span className="inline-flex items-center gap-1.5 text-emerald-800 dark:text-emerald-300 font-semibold">
                      <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                      Elegível ao Selo regional
                    </span>
                    <span className="font-mono text-[11px] text-[#5a5e6b] dark:text-[#a1a1b2] shrink-0">
                      Vitrine limpa
                    </span>
                  </div>
                </div>
              )}

              {activeStep === 2 && (
                <div className="space-y-4">
                  <div className="space-y-1">
                    <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-[#6d0eb5] dark:text-[#c084fc]">
                      Estado 03 · Chat blindado
                    </p>
                    <h3 className="font-display text-lg font-bold text-[#111318] dark:text-white tracking-[-0.03em] leading-snug">
                      Contato direto sem comissão
                    </h3>
                  </div>

                  <div className="space-y-2.5 text-xs">
                    <div className="carelink-reel-item carelink-reel-item-delay-1 bg-[#faf9f7] dark:bg-[#161622] border border-[rgba(15,17,23,0.08)] dark:border-white/[0.08] rounded-2xl px-3.5 py-2.5 text-[#111318] dark:text-white max-w-[90%]">
                      <p className="font-semibold text-[11px] text-[#5a5e6b] dark:text-[#a1a1b2]">
                        ILPI Vila Nova · Moema
                      </p>
                      <p className="mt-0.5 leading-snug">
                        Olá! Buscamos plantão noturno sexta e sábado, 19h às 07h. Tem agenda?
                      </p>
                    </div>
                    <div className="carelink-reel-item carelink-reel-item-delay-2 bg-[#111318] dark:bg-[#820ad1] text-white rounded-2xl px-3.5 py-2.5 max-w-[88%] ml-auto">
                      <p className="leading-snug">
                        Tenho agenda sim! Podemos alinhar o combinado direto por aqui.
                      </p>
                    </div>
                  </div>

                  <div className="carelink-reel-item carelink-reel-item-delay-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#5a5e6b] dark:text-[#a1a1b2] pt-2.5 border-t border-[rgba(15,17,23,0.08)] dark:border-white/[0.08]">
                    <span className="inline-flex items-center gap-1">
                      <Lock className="w-3 h-3 text-[#6d0eb5] dark:text-[#c084fc]" aria-hidden="true" />
                      Sem expor tel, e-mail ou CPF
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono font-semibold text-[#111318] dark:text-white tabular-nums">
                      <MessageSquare className="w-3 h-3 text-[#6d0eb5] dark:text-[#c084fc]" aria-hidden="true" />
                      R$ 0 taxa
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Bottom accessible prev/dots/next controls (>= 44x44px touch targets) */}
            <div className="px-4 py-3 bg-[#faf9f7] dark:bg-[#161622] border-t border-[rgba(15,17,23,0.08)] dark:border-white/[0.08] flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={handlePrev}
                aria-label="Passo anterior"
                className="min-w-[44px] min-h-[44px] rounded-full bg-white dark:bg-[#101018] border border-[rgba(15,17,23,0.1)] dark:border-white/[0.1] flex items-center justify-center text-[#111318] dark:text-white hover:border-[#6d0eb5] hover:text-[#6d0eb5] dark:hover:text-[#c084fc] active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6d0eb5] carelink-spring cursor-pointer shrink-0"
              >
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              </button>

              <div className="flex items-center gap-1" role="group" aria-label="Selecionar estado">
                {REEL_STEPS.map((step) => {
                  const isCurrent = activeStep === step.id;
                  return (
                    <button
                      key={step.id}
                      type="button"
                      aria-pressed={isCurrent}
                      aria-label={`Ver passo ${step.id + 1}: ${step.titulo}`}
                      onClick={() => goToStep(step.id, true)}
                      className="min-w-[44px] min-h-[44px] flex items-center justify-center active:scale-[0.96] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6d0eb5] rounded-full"
                    >
                      <span
                        className={`block h-2.5 rounded-full transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                          isCurrent ? 'w-7 bg-[#6d0eb5] dark:bg-[#c084fc]' : 'w-2.5 bg-[#c5c7d2] dark:bg-white/25 hover:bg-[#9d35ee]'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={handleNext}
                aria-label="Próximo passo"
                className="min-w-[44px] min-h-[44px] rounded-full bg-white dark:bg-[#101018] border border-[rgba(15,17,23,0.1)] dark:border-white/[0.1] flex items-center justify-center text-[#111318] dark:text-white hover:border-[#6d0eb5] hover:text-[#6d0eb5] dark:hover:text-[#c084fc] active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6d0eb5] carelink-spring cursor-pointer shrink-0"
              >
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
