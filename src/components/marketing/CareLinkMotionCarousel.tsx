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
    titulo: 'Monte seu cartão e sua semana',
    resumo: 'Escolha seu bairro principal, regiões vizinhas e os dias em que prefere trabalhar.',
    detalhe:
      'Na lista pública aparece só primeiro nome e inicial. Seu telefone e CPF ficam sempre guardados.',
    duracaoLabel: '2 min',
  },
  {
    id: 1,
    numero: '02',
    titulo: 'Conferência privada do documento',
    resumo: 'Envie foto da carteira do Coren-SP ou comprovante em área protegida da moderação.',
    detalhe:
      'O número do seu documento nunca aparece na busca pública, e o selo de conferência destaca seu cartão.',
    duracaoLabel: 'Cofre privado',
  },
  {
    id: 2,
    numero: '03',
    titulo: 'Conversa e vídeo rápido sem taxa',
    resumo: 'Converse com famílias e clínicas no aplicativo antes de passar seu WhatsApp pessoal.',
    detalhe:
      'Combine dias, horários e valor direto entre vocês: R$ 0 de comissão sobre cada plantão.',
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
      id="como-funciona-passos"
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
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#785daa] dark:text-[#c8b1ec]">
              Passo a passo animado · <span className="tabular-nums">3 etapas</span>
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
                className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[#ebe6f3] dark:border-[#393346] bg-white dark:bg-[#1e1927] text-xs font-semibold text-[#2f2640] dark:text-[#f1eff6] hover:border-[#785daa] hover:text-[#785daa] dark:hover:text-[#c8b1ec] active:scale-[0.98] carelink-spring cursor-pointer"
              >
                {manualPaused ? (
                  <>
                    <Play className="w-3.5 h-3.5 text-[#785daa] dark:text-[#c8b1ec]" aria-hidden="true" />
                    Reproduzir
                  </>
                ) : (
                  <>
                    <Pause className="w-3.5 h-3.5 text-[#785daa] dark:text-[#c8b1ec]" aria-hidden="true" />
                    Pausar
                  </>
                )}
              </button>
            )}
          </div>
          <h2 className="font-display text-2xl sm:text-4xl font-extrabold text-[#2f2640] dark:text-[#f1eff6] tracking-[-0.03em] leading-[1.08] text-balance">
            Três passos simples para sair dos grupos lotados
          </h2>
          {prefersReducedMotion && (
            <p className="text-xs text-[#645b76] dark:text-[#bab3cb]">
              Modo movimento reduzido ativo — use os botões abaixo para alternar as etapas.
            </p>
          )}
        </div>

        <div className="space-y-2.5">
          {REEL_STEPS.map((step) => {
            const isActive = activeStep === step.id;
            return (
              <button
                key={step.numero}
                type="button"
                aria-current={isActive ? 'step' : undefined}
                onClick={() => goToStep(step.id, true)}
                className={`w-full min-h-[60px] text-left p-4 sm:p-5 rounded-2xl border active:scale-[0.995] carelink-spring cursor-pointer ${
                  isActive
                    ? 'bg-[#f3edfd] dark:bg-[#2d2440] border-[#785daa] dark:border-[#c8b1ec]'
                    : 'bg-white dark:bg-[#1e1927] border-[#ebe6f3] dark:border-[#393346] hover:border-[#785daa]/50'
                }`}
              >
                <div className="flex items-baseline justify-between gap-3">
                  <span
                    className={`font-display text-base font-bold tracking-[-0.02em] ${
                      isActive ? 'text-[#64498f] dark:text-[#ded0f6]' : 'text-[#2f2640] dark:text-[#f1eff6]'
                    }`}
                  >
                    <span className="font-mono tabular-nums">{step.numero}.</span> {step.titulo}
                  </span>
                  <span className="font-mono text-xs text-[#645b76] dark:text-[#bab3cb] tabular-nums shrink-0">
                    {step.duracaoLabel}
                  </span>
                </div>
                <p className="text-sm text-[#645b76] dark:text-[#bab3cb] mt-1.5 leading-relaxed">
                  {step.resumo}
                </p>
                {isActive && (
                  <p className="text-xs text-[#64498f] dark:text-[#ded0f6] mt-2 leading-relaxed font-medium">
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
              className="min-h-[48px] inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#785daa] dark:bg-[#c8b1ec] text-white dark:text-[#120f18] text-sm font-bold hover:bg-[#64498f] dark:hover:bg-[#ded0f6] active:scale-[0.98] carelink-spring cursor-pointer"
            >
              Criar perfil grátis (60d)
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
            <span className="text-xs text-[#645b76] dark:text-[#bab3cb] tabular-nums">
              Sem cartão · Cancele em 1 toque
            </span>
          </div>
        )}
      </div>

      {/* Right column: CSS-animated short-form Lavanda mobile preview */}
      <div className="lg:col-span-6 flex justify-center min-w-0">
        <div className="w-full max-w-[390px] bg-[#2f2640] dark:bg-[#0e0b15] rounded-[2.25rem] p-3 border border-[#ebe6f3] dark:border-[#393346] shadow-[0_24px_56px_-20px_rgba(47,38,64,0.28)] overflow-hidden">
          <div className="bg-white dark:bg-[#1e1927] rounded-[1.75rem] overflow-hidden min-h-[444px] flex flex-col justify-between">
            {/* Top progress segments */}
            <div className="px-4 pt-3.5 pb-3 border-b border-[#ebe6f3] dark:border-[#393346] space-y-2.5">
              <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Progresso dos passos">
                {REEL_STEPS.map((step) => {
                  const isPast = step.id < activeStep;
                  const isCurrent = step.id === activeStep;
                  return (
                    <button
                      key={step.id}
                      type="button"
                      aria-label={`Ir para etapa ${step.id + 1}: ${step.titulo}`}
                      aria-current={isCurrent ? 'step' : undefined}
                      onClick={() => goToStep(step.id, true)}
                      className="min-h-[44px] flex items-center cursor-pointer rounded-full"
                    >
                      <span className="w-full h-1.5 rounded-full bg-[#ebe6f3] dark:bg-[#393346] overflow-hidden">
                        {isPast && <span className="block h-full w-full bg-[#785daa] dark:bg-[#c8b1ec]" />}
                        {isCurrent && (
                          <span
                            key={`progress-${activeStep}-${prefersReducedMotion ? 'static' : 'anim'}`}
                            onAnimationEnd={handleProgressComplete}
                            className={`block h-full w-full bg-[#785daa] dark:bg-[#c8b1ec] ${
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
                <span className="font-display text-sm font-extrabold text-[#2f2640] dark:text-[#f1eff6] tracking-[-0.03em]">
                  CareLink <span className="text-[#785daa] dark:text-[#c8b1ec]">SP</span>
                </span>
                <span className="font-mono text-[11px] text-[#645b76] dark:text-[#bab3cb] tabular-nums">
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
                    <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-[#785daa] dark:text-[#c8b1ec]">
                      Etapa 01 · Seu cartão
                    </p>
                    <h3 className="font-display text-lg font-bold text-[#2f2640] dark:text-[#f1eff6] tracking-[-0.03em] leading-snug">
                      Bairro e semana definidos em <span className="tabular-nums">2 min</span>
                    </h3>
                  </div>

                  <div className="carelink-reel-item carelink-reel-item-delay-1 bg-[#fbfaff] dark:bg-[#120f18] border border-[#ebe6f3] dark:border-[#393346] rounded-2xl p-4 space-y-3 text-xs">
                    <div className="flex items-center gap-3">
                      <img
                        src="/src/assets/images/pro_mariana_s_1797696362280_400w.webp"
                        alt="Mariana S."
                        className="w-11 h-11 rounded-full object-cover object-top shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="font-display text-sm font-bold leading-snug text-[#2f2640] dark:text-[#f1eff6] truncate">
                          Mariana S.
                        </p>
                        <p className="text-[#645b76] dark:text-[#bab3cb]">Técnica de Enfermagem</p>
                      </div>
                      <span className="font-mono text-[10px] font-semibold text-[#2b7444] dark:text-[#6fdd97] shrink-0">
                        Protegida
                      </span>
                    </div>

                    <div className="flex items-start gap-1.5 text-[#2f2640] dark:text-[#f1eff6] font-medium leading-snug">
                      <MapPin className="w-3.5 h-3.5 text-[#785daa] dark:text-[#c8b1ec] shrink-0 mt-0.5" aria-hidden="true" />
                      <span className="break-words min-w-0">Moema · Vila Mariana · Brooklin</span>
                    </div>

                    <div className="pt-2.5 border-t border-[#ebe6f3] dark:border-[#393346] text-[11px] text-[#645b76] dark:text-[#bab3cb]">
                      Acompanhamento em casa · Pós-operatório · Curativos
                    </div>
                  </div>

                  <div className="carelink-reel-item carelink-reel-item-delay-2 flex items-center justify-between px-4 py-3 rounded-xl bg-[#2f2640] dark:bg-[#3b304f] text-white text-xs font-semibold">
                    <span>60 dias grátis para começar</span>
                    <span className="font-mono tabular-nums text-[#ded0f6]">R$ 0 hoje</span>
                  </div>
                </div>
              )}

              {activeStep === 1 && (
                <div className="space-y-4">
                  <div className="space-y-1">
                    <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-[#785daa] dark:text-[#c8b1ec]">
                      Etapa 02 · Documento conferido
                    </p>
                    <h3 className="font-display text-lg font-bold text-[#2f2640] dark:text-[#f1eff6] tracking-[-0.03em] leading-snug">
                      Coren-SP guardado fora da lista
                    </h3>
                  </div>

                  <div className="carelink-reel-item carelink-reel-item-delay-1 bg-[#fbfaff] dark:bg-[#120f18] border border-[#ebe6f3] dark:border-[#393346] rounded-2xl p-4 space-y-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-[#785daa] text-white flex items-center justify-center shrink-0">
                        <ShieldCheck className="w-5 h-5" aria-hidden="true" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#2f2640] dark:text-[#f1eff6]">Documento conferido</p>
                        <p className="text-xs text-[#785daa] dark:text-[#c8b1ec] font-mono tabular-nums">
                          Registro: ••••••/SP (oculto)
                        </p>
                      </div>
                    </div>
                    <p className="text-xs text-[#645b76] dark:text-[#bab3cb] leading-relaxed">
                      A equipe confere uma vez e coloca o selo no seu cartão — sem mostrar seu número na busca aberta.
                    </p>
                  </div>

                  <div className="carelink-reel-item carelink-reel-item-delay-2 flex items-center justify-between gap-2 text-xs pt-1">
                    <span className="inline-flex items-center gap-1.5 text-[#2b7444] dark:text-[#6fdd97] font-semibold">
                      <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                      Selo visível para famílias
                    </span>
                    <span className="font-mono text-[11px] text-[#645b76] dark:text-[#bab3cb] shrink-0">
                      Dados guardados
                    </span>
                  </div>
                </div>
              )}

              {activeStep === 2 && (
                <div className="space-y-4">
                  <div className="space-y-1">
                    <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-[#785daa] dark:text-[#c8b1ec]">
                      Etapa 03 · Conversa direta
                    </p>
                    <h3 className="font-display text-lg font-bold text-[#2f2640] dark:text-[#f1eff6] tracking-[-0.03em] leading-snug">
                      Combine tudo direto no aplicativo
                    </h3>
                  </div>

                  <div className="space-y-2.5 text-xs">
                    <div className="carelink-reel-item carelink-reel-item-delay-1 bg-[#fbfaff] dark:bg-[#120f18] border border-[#ebe6f3] dark:border-[#393346] rounded-2xl px-3.5 py-2.5 text-[#2f2640] dark:text-[#f1eff6] max-w-[90%]">
                      <p className="font-semibold text-[11px] text-[#645b76] dark:text-[#bab3cb]">
                        Residencial Vila Nova · Moema
                      </p>
                      <p className="mt-0.5 leading-snug">
                        Oi! Precisamos de plantão noturno sexta e sábado, 19h às 07h. Você pode?
                      </p>
                    </div>
                    <div className="carelink-reel-item carelink-reel-item-delay-2 bg-[#785daa] dark:bg-[#4d3f69] text-white rounded-2xl px-3.5 py-2.5 max-w-[88%] ml-auto">
                      <p className="leading-snug">
                        Posso sim! Podemos fazer um vídeo rápido de 15 min e fechar o combinado.
                      </p>
                    </div>
                  </div>

                  <div className="carelink-reel-item carelink-reel-item-delay-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#645b76] dark:text-[#bab3cb] pt-2.5 border-t border-[#ebe6f3] dark:border-[#393346]">
                    <span className="inline-flex items-center gap-1">
                      <Lock className="w-3 h-3 text-[#785daa] dark:text-[#c8b1ec]" aria-hidden="true" />
                      Sem expor tel ou CPF
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono font-semibold text-[#2f2640] dark:text-[#f1eff6] tabular-nums">
                      <MessageSquare className="w-3 h-3 text-[#785daa] dark:text-[#c8b1ec]" aria-hidden="true" />
                      R$ 0 taxa
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Bottom prev/dots/next controls */}
            <div className="px-4 py-3 bg-[#fbfaff] dark:bg-[#120f18] border-t border-[#ebe6f3] dark:border-[#393346] flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={handlePrev}
                aria-label="Etapa anterior"
                className="min-w-[44px] min-h-[44px] rounded-full bg-white dark:bg-[#1e1927] border border-[#ebe6f3] dark:border-[#393346] flex items-center justify-center text-[#2f2640] dark:text-[#f1eff6] hover:border-[#785daa] hover:text-[#785daa] dark:hover:text-[#c8b1ec] active:scale-[0.96] carelink-spring cursor-pointer shrink-0"
              >
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              </button>

              <div className="flex items-center gap-1" role="group" aria-label="Selecionar etapa">
                {REEL_STEPS.map((step) => {
                  const isCurrent = activeStep === step.id;
                  return (
                    <button
                      key={step.id}
                      type="button"
                      aria-pressed={isCurrent}
                      aria-label={`Ver etapa ${step.id + 1}: ${step.titulo}`}
                      onClick={() => goToStep(step.id, true)}
                      className="min-w-[44px] min-h-[44px] flex items-center justify-center active:scale-[0.96] cursor-pointer rounded-full"
                    >
                      <span
                        className={`block h-2.5 rounded-full transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                          isCurrent ? 'w-7 bg-[#785daa] dark:bg-[#c8b1ec]' : 'w-2.5 bg-[#d6cde6] dark:bg-white/25 hover:bg-[#9f86cc]'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={handleNext}
                aria-label="Próxima etapa"
                className="min-w-[44px] min-h-[44px] rounded-full bg-white dark:bg-[#1e1927] border border-[#ebe6f3] dark:border-[#393346] flex items-center justify-center text-[#2f2640] dark:text-[#f1eff6] hover:border-[#785daa] hover:text-[#785daa] dark:hover:text-[#c8b1ec] active:scale-[0.96] carelink-spring cursor-pointer shrink-0"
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
