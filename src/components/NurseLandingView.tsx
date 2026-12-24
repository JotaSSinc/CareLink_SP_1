import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  Copy,
  MessageCircle,
  Moon,
  Play,
  Star,
  Sun,
} from 'lucide-react';
import {
  buildExplainerVideoWhatsAppShareUrl,
  buildReferralCode,
  buildWhatsAppReferralShareUrl,
  DPO_INSTITUTIONAL_EMAIL,
  PROFESSIONAL_ECONOMY_PROOF,
  validateExplainerVideoUrl,
} from '../lib/carelinkRules';
import { getRuntimePublicOrigin } from '../lib/cycleAndOpsEngine';
import nurseHeroPhoto from '../assets/images/nurse_invite_hero_1797698667468.webp';
import { BrandLogoMark, BrandWordmark, JssincCmfPartnerBadge } from './BrandLogo';
import { EconomyCalculatorCard } from './EconomyCalculatorCard';
import { ExplainerVideoTrigger } from './ExplainerVideoModal';
import { CareLinkMotionCarousel } from './marketing/CareLinkMotionCarousel';
import { PrivacyShieldCanvas } from './PrivacyShieldCanvas';

const OG_PREVIEW_URL = '/assets/og-carelink-sp.jpg';

interface NurseLandingViewProps {
  theme?: 'light' | 'dark';
  onToggleTheme?: () => void;
  onStartOnboarding: () => void;
  onExploreDirectory: () => void;
  onReturnWelcome?: () => void;
  onOpenVideo?: (initialMode?: 'stories' | 'video') => void;
  onOpenPlans?: () => void;
  explainerVideoUrl?: string;
  referralCode?: string;
  onTrackReferralShare?: () => void;
}

const FAQ_ITEMS = [
  {
    q: 'Meu número de WhatsApp e meu Coren ficam expostos na vitrine?',
    a: 'Não. A vitrine pública exibe apenas Primeiro Nome + Inicial, bairro e especialidades. Seu telefone, CPF, carteira e número literal do Coren ficam privados e protegidos contra coleta automática.',
  },
  {
    q: 'Como funciona a cobrança após os 60 dias grátis?',
    a: 'Você não paga nada nos primeiros 60 dias (limite de 1 trial por CPF). Depois disso, a assinatura profissional custa R$ 25/mês via PIX ou cartão — sem comissão sobre seus plantões.',
  },
  {
    q: 'Posso cancelar quando quiser?',
    a: 'Sim, cancelamento em 1 clique direto em Meu Perfil, sem fidelidade nem multa. Se cancelar durante o período pago, mantém o acesso até o encerramento do ciclo.',
  },
  {
    q: 'Como funciona a privacidade e a LGPD?',
    a: 'Você pode exportar seus dados em JSON ou solicitar anonimização e retirada da vitrine a qualquer momento (LGPD Art. 18). Apenas um hash irreversível é mantido para evitar fraude de segundo trial.',
  },
  {
    q: 'Existe vínculo trabalhista (CLT) ou escala imposta?',
    a: 'Não. O CareLink SP é um diretório SaaS regional: não impõe plantões, não fixa preço de diária, não exige exclusividade e não intermedia pagamentos de turnos.',
  },
] as const;

export function NurseLandingView({
  theme = 'light',
  onToggleTheme,
  onStartOnboarding,
  onExploreDirectory,
  onReturnWelcome,
  onOpenVideo,
  onOpenPlans,
  explainerVideoUrl,
  referralCode,
  onTrackReferralShare,
}: NurseLandingViewProps) {
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [ogImgFailed, setOgImgFailed] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(null);
  const [showEconomyAccordion, setShowEconomyAccordion] = useState(true);
  const [isHeroCtaVisible, setIsHeroCtaVisible] = useState(true);
  const [isClosingCtaVisible, setIsClosingCtaVisible] = useState(false);

  const heroCtaRef = useRef<HTMLDivElement | null>(null);
  const closingCtaRef = useRef<HTMLDivElement | null>(null);

  // Lightweight IntersectionObserver to avoid duplicating sticky bottom CTA when Hero or Closing CTA is visible
  useEffect(() => {
    if (typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') {
      return;
    }
    const heroNode = heroCtaRef.current;
    const closingNode = closingCtaRef.current;
    if (!heroNode && !closingNode) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.target === heroNode) {
            setIsHeroCtaVisible(entry.isIntersecting);
          } else if (entry.target === closingNode) {
            setIsClosingCtaVisible(entry.isIntersecting);
          }
        }
      },
      { threshold: 0.15 }
    );

    if (heroNode) observer.observe(heroNode);
    if (closingNode) observer.observe(closingNode);
    return () => observer.disconnect();
  }, []);

  const showStickyBottomCta = !isHeroCtaVisible && !isClosingCtaVisible;

  // Dynamic Open Graph + title metadata when mounted on /convite or /sou-enfermeiro
  useEffect(() => {
    const prevTitle = document.title;
    const selectors = [
      'meta[name="description"]',
      'meta[property="og:title"]',
      'meta[property="og:description"]',
      'meta[property="og:image"]',
      'meta[name="twitter:title"]',
      'meta[name="twitter:description"]',
      'meta[name="twitter:image"]',
    ] as const;
    const prevMeta = new Map<string, string>();
    for (const sel of selectors) {
      const el = document.querySelector<HTMLMetaElement>(sel);
      if (el) prevMeta.set(sel, el.getAttribute('content') ?? '');
    }

    const targetTitle = 'CareLink SP — Para Enfermeiros, Técnicos e Cuidadores';
    const targetDesc =
      'Chega de caos nos grupos de WhatsApp. Crie seu perfil grátis por 60 dias e receba contatos diretos de famílias e ILPIs no seu bairro.';

    document.title = targetTitle;

    const setMeta = (selector: string, content: string) => {
      const el = document.querySelector<HTMLMetaElement>(selector);
      if (el) el.setAttribute('content', content);
    };

    const absOgImage =
      typeof window !== 'undefined' ? `${window.location.origin}${OG_PREVIEW_URL}` : OG_PREVIEW_URL;
    setMeta('meta[name="description"]', targetDesc);
    setMeta('meta[property="og:title"]', targetTitle);
    setMeta('meta[property="og:description"]', targetDesc);
    setMeta('meta[property="og:image"]', absOgImage);
    setMeta('meta[name="twitter:title"]', targetTitle);
    setMeta('meta[name="twitter:description"]', targetDesc);
    setMeta('meta[name="twitter:image"]', absOgImage);

    return () => {
      document.title = prevTitle;
      for (const [sel, val] of prevMeta.entries()) {
        setMeta(sel, val);
      }
    };
  }, []);

  const safeRefCode = referralCode || buildReferralCode('pro', 'sou-enfermeiro');
  const safeVideoUrl = validateExplainerVideoUrl(explainerVideoUrl);
  const runtimeOrigin = getRuntimePublicOrigin();
  const shareBundle = buildWhatsAppReferralShareUrl({
    code: safeRefCode,
    label: 'CareLink SP',
    origin: runtimeOrigin,
    kind: 'pro',
  });
  const videoShareBundle = buildExplainerVideoWhatsAppShareUrl({
    origin: runtimeOrigin,
    refCode: safeRefCode,
  });
  const inviteShareUrl = shareBundle.shareUrl;

  const handleCopyInviteLink = () => {
    navigator.clipboard?.writeText(shareBundle.message).catch(() => {});
    setCopiedLink(true);
    onTrackReferralShare?.();
    window.setTimeout(() => setCopiedLink(false), 2000);
  };

  return (
    <div className="min-h-[100dvh] bg-[#fbfaff] dark:bg-[#120f18] text-[#2f2640] dark:text-[#f1eff6] pb-24 md:pb-16">
      {/* Focused Conversion Top Bar — zero horizontal overflow at 360px–390px */}
      <header className="sticky top-0 z-40 bg-[#fbfaff]/92 dark:bg-[#120f18]/92 backdrop-blur-xl border-b border-[#e7e2f1] dark:border-[#393346]">
        <div className="max-w-6xl mx-auto px-3 sm:px-6 h-14 md:h-16 flex items-center justify-between gap-2 sm:gap-5 min-w-0">
          <button
            type="button"
            onClick={onReturnWelcome ?? onExploreDirectory}
            aria-label="CareLink SP — Voltar para a tela inicial"
            className="min-w-0 shrink cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#785daa] rounded-xl min-h-[44px] flex items-center"
          >
            <BrandWordmark size="responsive" priority />
          </button>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#635975] dark:text-[#bab3cb]" aria-label="Links da página">
            {onReturnWelcome && (
              <button
                type="button"
                onClick={onReturnWelcome}
                className="min-h-[44px] hover:text-[#785daa] dark:hover:text-[#c8b1ec] transition-colors whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1.5 font-semibold text-[#785daa] dark:text-[#c8b1ec]"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Início · Trocar perfil
              </button>
            )}
            <a href="#como-funciona" className="min-h-[44px] inline-flex items-center hover:text-[#2f2640] dark:hover:text-[#f1eff6] transition-colors whitespace-nowrap shrink-0">
              Como funciona
            </a>
            <a href="#privacidade" className="min-h-[44px] inline-flex items-center hover:text-[#2f2640] dark:hover:text-[#f1eff6] transition-colors whitespace-nowrap shrink-0">
              Privacidade
            </a>
            <a href="#beneficios" className="min-h-[44px] inline-flex items-center hover:text-[#2f2640] dark:hover:text-[#f1eff6] transition-colors whitespace-nowrap shrink-0">
              Benefícios
            </a>
            {onOpenPlans && (
              <button
                type="button"
                onClick={onOpenPlans}
                className="min-h-[44px] hover:text-[#785daa] dark:hover:text-[#c8b1ec] transition-colors whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1"
              >
                Planos
              </button>
            )}
            <button
              type="button"
              onClick={onExploreDirectory}
              className="min-h-[44px] hover:text-[#2f2640] dark:hover:text-[#f1eff6] transition-colors whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1"
            >
              Ver lista
            </button>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {onToggleTheme && (
              <button
                type="button"
                onClick={onToggleTheme}
                aria-label={theme === 'dark' ? 'Alternar para tema claro' : 'Alternar para tema escuro'}
                title={theme === 'dark' ? 'Tema claro' : 'Tema escuro'}
                className="w-11 h-11 rounded-full bg-white dark:bg-[#1e1927] border border-[#e7e2f1] dark:border-[#393346] text-[#2f2640] dark:text-[#f1eff6] hover:border-[#785daa] inline-flex items-center justify-center active:scale-[0.96] carelink-spring shrink-0 cursor-pointer"
              >
                {theme === 'dark' ? (
                  <Sun className="w-[18px] h-[18px] text-[#ded0f6]" />
                ) : (
                  <Moon className="w-[18px] h-[18px] text-[#64498f]" />
                )}
              </button>
            )}
            {onReturnWelcome && (
              <button
                type="button"
                onClick={onReturnWelcome}
                className="md:hidden min-h-[44px] px-2.5 sm:px-3 py-2 rounded-full bg-white dark:bg-[#1e1927] border border-[#e7e2f1] dark:border-[#393346] text-xs font-semibold text-[#2f2640] dark:text-[#f1eff6] hover:border-[#785daa] hover:text-[#785daa] dark:hover:text-[#c8b1ec] active:scale-[0.98] carelink-spring inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
                <span>Início</span>
              </button>
            )}
            <button
              type="button"
              onClick={onStartOnboarding}
              className="min-h-[44px] px-3.5 sm:px-5 py-2 rounded-full carelink-pastel-cta text-xs font-semibold active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#785daa] focus-visible:ring-offset-2 carelink-spring whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span className="sm:hidden">Criar perfil</span>
              <span className="hidden sm:inline">Criar perfil grátis (60d)</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-6 sm:pt-12 space-y-14 sm:space-y-20">
        {/* Hero Split — Lavanda Acolhedora */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-stretch">
          <div className="lg:col-span-7 bg-white dark:bg-[#1e1927] border border-[#e7e2f1] dark:border-[#393346] rounded-[28px] p-6 sm:p-10 lg:p-12 flex flex-col justify-between carelink-surface">
            <div className="space-y-5">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#785daa] dark:text-[#c8b1ec]">
                São Paulo &amp; Grande ABC · Enfermeiros, Técnicos e Cuidadores
              </p>
              <h1 className="font-display text-[30px] sm:text-[2.75rem] font-extrabold text-[#2f2640] dark:text-[#f1eff6] leading-[1.06] tracking-[-0.03em] text-balance">
                Saia dos grupos lotados. Receba contatos direto no seu bairro.
              </h1>
              <p className="text-sm sm:text-base text-[#635975] dark:text-[#bab3cb] leading-relaxed max-w-lg text-pretty">
                Seu perfil verificado com telefone, CPF e número do Coren guardados — e{' '}
                <span className="font-semibold text-[#2f2640] dark:text-[#f1eff6] tabular-nums">R$ 0</span> de comissão sobre seus plantões.
              </p>
            </div>

            <div className="pt-8 space-y-4">
              <div ref={heroCtaRef} className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={onStartOnboarding}
                  className="min-h-[48px] w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full carelink-pastel-cta text-sm font-bold active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#785daa] focus-visible:ring-offset-2 carelink-spring whitespace-nowrap cursor-pointer"
                >
                  Criar perfil grátis (60 dias)
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={onExploreDirectory}
                  className="min-h-[44px] inline-flex items-center px-4 py-2 text-sm font-semibold text-[#2f2640] dark:text-[#f1eff6] hover:text-[#785daa] dark:hover:text-[#c8b1ec] active:scale-[0.98] carelink-spring whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Ver profissionais no ar
                </button>
              </div>
              <div className="pt-3 border-t border-[#e7e2f1] dark:border-[#393346] flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <p className="text-xs font-medium text-[#635975] dark:text-[#bab3cb] tabular-nums">
                    60 dias grátis · depois R$ 25/mês · cancele em 1 toque
                  </p>
                  {onOpenPlans && (
                    <button
                      type="button"
                      onClick={onOpenPlans}
                      className="text-xs font-semibold text-[#785daa] dark:text-[#c8b1ec] underline underline-offset-4 hover:text-[#5b418b] cursor-pointer"
                    >
                      Ver tabela de planos
                    </button>
                  )}
                </div>
                {onOpenVideo && (
                  <ExplainerVideoTrigger
                    onClick={(mode) => onOpenVideo(mode)}
                    variant="compact"
                    label="Ver como funciona (24s)"
                  />
                )}
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 relative rounded-[28px] overflow-hidden bg-[#efe9fc] dark:bg-[#241c33] min-h-[260px] sm:min-h-[340px] shadow-[0_18px_44px_-24px_rgba(47,38,64,0.28)] carelink-surface">
            {!heroImgFailed ? (
              <img
                src={nurseHeroPhoto}
                alt="Enfermeira brasileira sorrindo em apartamento ensolarado em São Paulo conferindo contatos diretos no celular"
                fetchPriority="high"
                decoding="async"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgFailed(true)}
                className="w-full h-full object-cover object-top"
              />
            ) : (
              <div className="w-full h-full flex items-end p-8 bg-[#2f2640]">
                <p className="font-display text-xl font-bold text-white tracking-[-0.03em]">
                  Sua rotina, seu bairro, sem taxas escondidas.
                </p>
              </div>
            )}
            {onOpenVideo && (
              <button
                type="button"
                onClick={() => onOpenVideo('video')}
                aria-label="Assistir apresentação em vídeo"
                title="Assistir apresentação em vídeo"
                className="absolute top-3.5 right-3.5 z-10 w-11 h-11 rounded-full bg-white/94 dark:bg-[#1e1927]/90 backdrop-blur-md text-[#2f2640] dark:text-[#f1eff6] hover:bg-white flex items-center justify-center shadow-[0_8px_20px_-10px_rgba(47,38,64,0.28)] active:scale-[0.95] carelink-spring cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#785daa]"
              >
                <Play className="w-4 h-4 translate-x-[1px] text-[#64498f] dark:text-[#c8b1ec] fill-current" />
              </button>
            )}
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#120f18]/88 via-[#120f18]/45 to-transparent p-5 sm:p-7">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#ded0f6]">
                Privacidade por padrão
              </p>
              <p className="text-xs sm:text-sm text-white mt-1 leading-snug max-w-md">
                Telefone, CPF e número do Coren ficam fora da lista aberta.
              </p>
            </div>
          </div>
        </section>

        {/* Proof Strip — Quiet Editorial Numbers with tabular-nums */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-[#e7e2f1] dark:bg-[#393346] rounded-[26px] overflow-hidden carelink-surface border border-[#e7e2f1] dark:border-[#393346]">
          {[
            { value: 'R$ 0', label: 'Comissão por plantão', sub: 'Você combina o valor direto' },
            { value: '60 dias', label: 'Grátis para começar', sub: 'Sem cartão no início' },
            { value: '4.545', label: 'Clínicas e residenciais em SP', sub: 'Demanda local recorrente' },
            { value: '660 mil', label: 'Profissionais em SP', sub: 'Capital, ABC e região' },
          ].map((stat) => (
            <div key={stat.label} className="bg-white dark:bg-[#1e1927] p-5 sm:p-7">
              <div className="font-display text-2xl sm:text-[2rem] font-extrabold text-[#2f2640] dark:text-[#f1eff6] tabular-nums tracking-[-0.03em] leading-none">
                {stat.value}
              </div>
              <div className="text-xs sm:text-sm font-semibold text-[#2f2640] dark:text-[#f1eff6] mt-2">{stat.label}</div>
              <div className="text-xs text-[#635975] dark:text-[#bab3cb] mt-0.5">{stat.sub}</div>
            </div>
          ))}
        </section>

        {/* 3-Step Simple Guide (#como-funciona) + Interactive Privacy Shield (#privacidade) */}
        <section id="como-funciona" className="scroll-mt-24 grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          <div className="lg:col-span-6 rounded-[28px] bg-white dark:bg-[#1e1927] border border-[#e7e2f1] dark:border-[#393346] p-6 sm:p-8 flex flex-col justify-between gap-6 carelink-surface">
            <div className="space-y-2">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#785daa] dark:text-[#c8b1ec]">
                Como funciona na prática
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#2f2640] dark:text-[#f1eff6] tracking-[-0.03em] leading-tight">
                Seu trabalho, no seu tempo
              </h2>
              <p className="text-sm text-[#635975] dark:text-[#bab3cb]">
                Três passos simples para começar a receber chamados reais perto de casa.
              </p>
            </div>

            <div className="space-y-3">
              {[
                {
                  step: 'Passo 1',
                  title: 'Monte seu cartão e sua semana livre',
                  desc: 'Escolha bairros, horários que prefere trabalhar e o que faz no dia a dia em menos de 2 minutos.',
                },
                {
                  step: 'Passo 2',
                  title: 'Converse primeiro sem expor seu WhatsApp',
                  desc: 'Famílias e clínicas chamam pelo aplicativo. Você pode fazer um vídeo rápido de 15 min antes do plantão.',
                },
                {
                  step: 'Passo 3',
                  title: 'Confirme com o mesmo número de encontro',
                  desc: 'Na hora do plantão, vocês dois conferem o mesmo código na tela — sem dúvida na portaria.',
                },
              ].map((item) => (
                <div
                  key={item.step}
                  className="rounded-2xl bg-[#fbfaff] dark:bg-[#120f18] border border-[#e7e2f1] dark:border-[#393346] p-4 space-y-1"
                >
                  <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#785daa] dark:text-[#c8b1ec]">
                    {item.step}
                  </p>
                  <h3 className="text-sm sm:text-base font-bold text-[#2f2640] dark:text-[#f1eff6]">
                    {item.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#635975] dark:text-[#bab3cb] leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div
            id="privacidade"
            className="lg:col-span-6 scroll-mt-24 rounded-[28px] bg-white dark:bg-[#1e1927] border border-[#e7e2f1] dark:border-[#393346] p-6 sm:p-8 flex flex-col justify-between gap-4 carelink-surface"
          >
            <div className="space-y-1.5">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#785daa] dark:text-[#c8b1ec]">
                Veja antes de criar sua conta
              </p>
              <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#2f2640] dark:text-[#f1eff6] tracking-[-0.03em]">
                O que fica guardado e o que aparece na lista
              </h2>
            </div>

            <PrivacyShieldCanvas
              sampleName="Mariana C."
              sampleNeighborhood="Moema · Zona Sul"
              sampleCategoryLabel="Enfermeira · Documento verificado"
            />
          </div>
        </section>

        {/* Accordion: Economy Proof & Annual Economy Calculator (pure-CSS 60fps grid transition) */}
        <section
          aria-label="Comparativo de economia para profissionais"
          className="rounded-[28px] bg-white dark:bg-[#1e1927] border border-[#e7e2f1] dark:border-[#393346] carelink-surface overflow-hidden"
        >
          <button
            type="button"
            aria-expanded={showEconomyAccordion}
            onClick={() => setShowEconomyAccordion((v) => !v)}
            className="w-full min-h-[68px] px-6 sm:px-8 py-5 flex items-center justify-between gap-4 text-left hover:bg-[#fbfaff] dark:hover:bg-[#2b263a] active:scale-[0.995] carelink-spring cursor-pointer"
          >
            <div className="space-y-1 min-w-0">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#785daa] dark:text-[#c8b1ec]">
                Calculadora Zero Comissão
              </p>
              <p className="font-display text-base sm:text-xl font-bold text-[#2f2640] dark:text-[#f1eff6] tracking-[-0.03em]">
                Simule sua economia frente às agências tradicionais
              </p>
            </div>
            <ChevronDown
              className={`w-5 h-5 shrink-0 text-[#785daa] dark:text-[#c8b1ec] transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                showEconomyAccordion ? 'rotate-180' : ''
              }`}
            />
          </button>

          <div
            className="carelink-accordion-grid"
            data-open={showEconomyAccordion ? 'true' : 'false'}
            aria-hidden={!showEconomyAccordion}
          >
            <div className="carelink-accordion-inner">
              <div className="border-t border-[#e7e2f1] dark:border-[#393346] p-6 sm:p-8 space-y-6 bg-[#fbfaff]/80 dark:bg-[#120f18]">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                  <div className="space-y-1.5 max-w-2xl">
                    <h2 className="font-display text-xl sm:text-2xl font-bold text-[#2f2640] dark:text-[#f1eff6] tracking-[-0.03em]">
                      {PROFESSIONAL_ECONOMY_PROOF.headline}
                    </h2>
                    <p className="text-sm text-[#635975] dark:text-[#bab3cb] leading-relaxed">
                      {PROFESSIONAL_ECONOMY_PROOF.summary}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onStartOnboarding}
                    tabIndex={showEconomyAccordion ? 0 : -1}
                    className="min-h-[44px] px-5 py-2.5 rounded-full bg-[#2f2640] dark:bg-[#c8b1ec] text-white dark:text-[#120f18] text-xs font-semibold hover:bg-[#4d3f69] dark:hover:bg-[#ded0f6] active:scale-[0.98] carelink-spring whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Criar perfil em 2 min
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {PROFESSIONAL_ECONOMY_PROOF.comparisonItems.map((item) => (
                    <div
                      key={item.label}
                      className="rounded-2xl border border-[#e7e2f1] dark:border-[#393346] bg-white dark:bg-[#1e1927] p-5 space-y-1.5 carelink-card-lift"
                    >
                      <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#635975] dark:text-[#bab3cb]">
                        {item.label}
                      </p>
                      <p className="font-display text-lg font-bold text-[#2f2640] dark:text-[#f1eff6] tabular-nums tracking-[-0.02em]">
                        {item.carelink}
                      </p>
                      <p className="text-xs text-[#635975] dark:text-[#bab3cb] tabular-nums">Agência tradicional: {item.agency}</p>
                    </div>
                  ))}
                </div>
                {showEconomyAccordion && (
                  <EconomyCalculatorCard onPrimaryAction={onStartOnboarding} />
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Official Explainer Video + Animated 24s Stories Showcase */}
        {onOpenVideo && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            <div className="lg:col-span-7">
              <ExplainerVideoTrigger
                onClick={(mode) => onOpenVideo(mode)}
                videoUrl={safeVideoUrl ?? undefined}
                label="Ver apresentação animada (24s)"
              />
            </div>
            <div className="lg:col-span-5 rounded-[24px] border border-[#ebe6f3] dark:border-[#393346] bg-white dark:bg-[#1e1927] p-4 sm:p-5 flex items-center justify-between gap-3 carelink-surface">
              <div className="min-w-0">
                <p className="text-xs font-bold text-[#2f2640] dark:text-[#f1eff6]">
                  Vídeo oficial ou WhatsApp
                </p>
                <p className="text-xs text-[#645b76] dark:text-[#bab3cb] mt-0.5">
                  Assista ao filme completo ou envie para colegas.
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onOpenVideo('video')}
                  className="min-h-[44px] px-3.5 rounded-full bg-[#f3edfd] dark:bg-[#3b304f] text-xs font-semibold text-[#64498f] dark:text-[#ded0f6] hover:bg-[#785daa] hover:text-white cursor-pointer"
                >
                  Vídeo completo
                </button>
                <a
                  href={videoShareBundle.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => onTrackReferralShare?.()}
                  aria-label="Enviar no WhatsApp"
                  className="w-11 h-11 rounded-full bg-[#2b7444] text-white flex items-center justify-center hover:opacity-90"
                >
                  <MessageCircle className="w-4 h-4" />
                </a>
              </div>
            </div>
          </div>
        )}

        {/* Dynamic CSS-animated 3-Step Motion Reel (zero heavy video file) */}
        <CareLinkMotionCarousel onStartOnboarding={onStartOnboarding} />

        {/* Proof of Value — Editorial Bento Lavanda */}
        <section id="beneficios" className="scroll-mt-24 space-y-8">
          <div className="max-w-2xl space-y-2.5">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#785daa] dark:text-[#c8b1ec]">
              Por que profissionais escolhem o CareLink SP
            </p>
            <h2 className="font-display text-2xl sm:text-4xl font-extrabold text-[#2f2640] dark:text-[#f1eff6] tracking-[-0.03em] leading-[1.08] text-balance">
              Você controla seu valor, seus bairros e sua reputação
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <article className="lg:col-span-5 bg-white dark:bg-[#1e1927] border border-[#e7e2f1] dark:border-[#393346] carelink-surface rounded-[28px] p-7 sm:p-8 flex flex-col justify-between gap-8">
              <div className="space-y-3">
                <p className="font-mono text-xs font-semibold text-[#785daa] dark:text-[#c8b1ec] tabular-nums">01</p>
                <h3 className="font-display text-xl font-bold text-[#2f2640] dark:text-[#f1eff6] tracking-[-0.03em]">
                  Sem comissão sobre plantão
                </h3>
                <p className="text-sm text-[#635975] dark:text-[#bab3cb] leading-relaxed">
                  Não intermediamos pagamentos nem descontamos porcentagem do seu turno. O CareLink SP funciona como seu cartão de trabalho verificado em São Paulo.
                </p>
              </div>
              <p className="font-mono text-xs text-[#635975] dark:text-[#bab3cb] pt-4 border-t border-[#e7e2f1] dark:border-[#393346] tabular-nums">
                60 dias grátis · depois R$ 25/mês fixo
              </p>
            </article>

            <article className="lg:col-span-7 bg-[#2f2640] dark:bg-[#2b263a] text-white rounded-[28px] p-7 sm:p-9 flex flex-col justify-between gap-8 border border-[#393346]">
              <div className="space-y-3 max-w-xl">
                <p className="font-mono text-xs font-semibold text-[#c8b1ec] tabular-nums">02</p>
                <h3 className="font-display text-xl sm:text-2xl font-bold text-white tracking-[-0.03em]">
                  Reputação verificada por bairro
                </h3>
                <p className="text-sm text-[#ded0f6] leading-relaxed">
                  Avaliações só podem ser registradas após conversas reais na plataforma. Quem mantém documento conferido, 3 ou mais elogios e nota a partir de 4,7 ganha destaque natural sem pagar por posição.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-4 border-t border-white/15 text-xs text-[#ded0f6]">
                <span className="inline-flex items-center gap-1.5 font-mono text-white tabular-nums">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                  Selo ≥ 4,7 · 3+ avaliações
                </span>
                <span>Sem pagar para aparecer no topo</span>
              </div>
            </article>

            <article className="lg:col-span-7 bg-white dark:bg-[#1e1927] border border-[#e7e2f1] dark:border-[#393346] carelink-surface rounded-[28px] p-7 sm:p-9 flex flex-col justify-between gap-6">
              <div className="space-y-3 max-w-xl">
                <p className="font-mono text-xs font-semibold text-[#785daa] dark:text-[#c8b1ec] tabular-nums">03</p>
                <h3 className="font-display text-xl font-bold text-[#2f2640] dark:text-[#f1eff6] tracking-[-0.03em]">
                  Conversa protegida no aplicativo
                </h3>
                <p className="text-sm text-[#635975] dark:text-[#bab3cb] leading-relaxed">
                  Seu telefone, e-mail, CPF e número do Coren ficam guardados longe de grupos abertos. Combine datas, horários e valores com calma dentro do app antes de passar seu número pessoal.
                </p>
              </div>
              <p className="text-xs text-[#635975] dark:text-[#bab3cb] pt-4 border-t border-[#e7e2f1] dark:border-[#393346]">
                Você pode baixar ou apagar seus dados a qualquer momento pela Lei de Privacidade
              </p>
            </article>

            <article className="lg:col-span-5 bg-white dark:bg-[#1e1927] border border-[#e7e2f1] dark:border-[#393346] carelink-surface rounded-[28px] p-7 sm:p-8 flex flex-col justify-between gap-6">
              <blockquote className="text-sm sm:text-[15px] text-[#2f2640] dark:text-[#f1eff6] leading-relaxed">
                “Antes eu respondia dez grupos ao mesmo tempo só para achar um plantão perto de casa. Agora deixo meus bairros da Zona Sul e minha semana livre atualizados e os contatos já chegam com data e horário.”
              </blockquote>
              <div className="pt-4 border-t border-[#e7e2f1] dark:border-[#393346] text-xs">
                <p className="font-bold text-[#2f2640] dark:text-[#f1eff6]">Mariana S.</p>
                <p className="text-[#635975] dark:text-[#bab3cb] mt-0.5">Técnica de Enfermagem · Moema, SP (perfil ilustrativo)</p>
              </div>
            </article>
          </div>
        </section>

        {/* WhatsApp Share Preview Card */}
        <section className="bg-white dark:bg-[#1e1927] border border-[#e7e2f1] dark:border-[#393346] rounded-[28px] p-6 sm:p-9 grid grid-cols-1 lg:grid-cols-12 gap-7 items-center carelink-surface">
          <div className="lg:col-span-6 space-y-3.5">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#785daa] dark:text-[#c8b1ec]">
              Compartilhe com colegas da equipe
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#2f2640] dark:text-[#f1eff6] tracking-[-0.03em]">
              Link pronto para enviar no WhatsApp
            </h2>
            <p className="text-sm text-[#635975] dark:text-[#bab3cb] leading-relaxed">
              Envie o convite direto nos grupos de enfermagem com prévia limpa e sem expor seus dados pessoais.
            </p>
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={handleCopyInviteLink}
                className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#fbfaff] dark:bg-[#2b263a] border border-[#e7e2f1] dark:border-[#393346] text-xs font-semibold text-[#2f2640] dark:text-[#f1eff6] hover:border-[#785daa] hover:text-[#785daa] dark:hover:text-[#c8b1ec] active:scale-[0.98] carelink-spring cursor-pointer"
              >
                {copiedLink ? <Check className="w-3.5 h-3.5 text-[#147a43] dark:text-[#6fdd97]" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedLink ? 'Convite copiado!' : 'Copiar link de convite'}
              </button>
              <a
                href={shareBundle.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => onTrackReferralShare?.()}
                className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#147a43] text-white text-xs font-semibold hover:bg-[#116437] active:scale-[0.98] carelink-spring"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                Enviar no WhatsApp
              </a>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="border border-[#e7e2f1] dark:border-[#393346] rounded-2xl overflow-hidden bg-[#fbfaff] dark:bg-[#2b263a] max-w-md lg:ml-auto">
              <div className="relative aspect-[16/9] bg-[#2f2640] overflow-hidden">
                {!ogImgFailed ? (
                  <img
                    src={OG_PREVIEW_URL}
                    alt="Prévia CareLink SP com estetoscópio e jaleco branco"
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    onError={() => setOgImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <BrandWordmark size="lg" dark />
                  </div>
                )}
                <div className="absolute top-3 left-3 inline-flex items-center gap-2 rounded-full bg-[#120f18]/80 backdrop-blur-md px-2.5 py-1.5 ring-1 ring-white/15">
                  <BrandLogoMark size="xs" className="!w-5 !h-5 !rounded-[6px] ring-white/20 shadow-none" />
                  <span className="font-display text-[11px] font-bold text-white tracking-[-0.02em]">
                    CareLink SP
                  </span>
                </div>
              </div>
              <div className="p-4 space-y-1 bg-white dark:bg-[#1e1927]">
                <p className="text-[11px] font-mono text-[#635975] dark:text-[#bab3cb] truncate">
                  {inviteShareUrl.replace(/^https?:\/\//, '')}
                </p>
                <p className="text-sm font-bold text-[#2f2640] dark:text-[#f1eff6] leading-snug">
                  CareLink SP — Para Enfermeiros, Técnicos e Cuidadores
                </p>
                <p className="text-xs text-[#635975] dark:text-[#bab3cb] leading-relaxed">
                  Chega de caos nos grupos de WhatsApp. Crie seu perfil grátis por 60 dias e receba contatos diretos no seu bairro.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Concise FAQ Section — Smooth 60fps Pure-CSS Accordion */}
        <section id="faq" className="space-y-6 scroll-mt-24">
          <div className="space-y-2 max-w-2xl">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#785daa] dark:text-[#c8b1ec]">
              Dúvidas frequentes
            </p>
            <h2 className="font-display text-2xl sm:text-4xl font-extrabold text-[#2f2640] dark:text-[#f1eff6] tracking-[-0.03em]">
              Perguntas rápidas antes de começar
            </h2>
          </div>
          <div className="bg-white dark:bg-[#1e1927] border border-[#e7e2f1] dark:border-[#393346] rounded-[28px] divide-y divide-[#e7e2f1] dark:divide-[#393346] overflow-hidden carelink-surface">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaqIdx === idx;
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                    className="w-full min-h-[58px] flex items-center justify-between gap-4 px-6 sm:px-7 py-5 text-left hover:bg-[#fbfaff] dark:hover:bg-[#2b263a] active:scale-[0.995] carelink-spring cursor-pointer"
                  >
                    <span className="font-display text-sm sm:text-base font-bold text-[#2f2640] dark:text-[#f1eff6] tracking-[-0.02em]">
                      {item.q}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 shrink-0 text-[#785daa] dark:text-[#c8b1ec] transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  <div
                    className="carelink-accordion-grid"
                    data-open={isOpen ? 'true' : 'false'}
                    aria-hidden={!isOpen}
                  >
                    <div className="carelink-accordion-inner">
                      <div className="px-6 sm:px-7 pb-6 text-sm text-[#635975] dark:text-[#bab3cb] leading-relaxed max-w-3xl">
                        {item.a}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Closing High-Conversion CTA — Ameixa Editorial Finish */}
        <section className="bg-[#2f2640] dark:bg-[#1e1927] text-white rounded-[30px] p-8 sm:p-14 text-center space-y-5 border border-[#393346]">
          <div className="flex justify-center">
            <BrandLogoMark size="lg" className="ring-1 ring-white/20 shadow-[0_10px_28px_rgba(0,0,0,0.45)]" />
          </div>
          <h2 className="font-display text-2xl sm:text-4xl font-extrabold tracking-[-0.03em] leading-[1.08] text-balance max-w-2xl mx-auto">
            Ative seu perfil profissional agora — <span className="tabular-nums">60 dias</span> grátis
          </h2>
          <p className="text-sm sm:text-base text-[#ded0f6] max-w-xl mx-auto leading-relaxed">
            Leva menos de <span className="tabular-nums">2 minutos</span>. Sem comissão sobre plantões, depois{' '}
            <span className="font-mono font-semibold text-white tabular-nums">R$ 25/mês</span> com cancelamento em 1 toque e privacidade total dos seus dados.
          </p>
          <div ref={closingCtaRef} className="pt-2">
            <button
              type="button"
              onClick={onStartOnboarding}
              className="min-h-[48px] inline-flex items-center justify-center gap-2 px-8 py-4 rounded-full bg-[#785daa] dark:bg-[#c8b1ec] text-white dark:text-[#120f18] text-sm font-bold hover:bg-[#664b96] dark:hover:bg-[#ded0f6] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c8b1ec] focus-visible:ring-offset-2 focus-visible:ring-offset-[#2f2640] carelink-spring cursor-pointer"
            >
              Criar perfil grátis (60d)
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </section>

        <footer className="pt-6 pb-24 md:pb-8 border-t border-[#e7e0f2] dark:border-[#342e44] flex flex-col md:flex-row md:items-end justify-between gap-5 text-[13px] text-[#43375a] dark:text-[#d5cce8]">
          <div className="space-y-1">
            <span className="block text-[11px] font-medium text-[#645b76] dark:text-[#bab3cb]">
              Encarregado de Dados (DPO) · São Paulo &amp; Grande ABC
            </span>
            <a
              href={`mailto:${DPO_INSTITUTIONAL_EMAIL}`}
              className="inline-block text-[13.5px] font-semibold text-[#2f2640] dark:text-white underline decoration-[#c8b1ec] underline-offset-4 hover:text-[#5b418b] dark:hover:text-[#ded0f6]"
            >
              {DPO_INSTITUTIONAL_EMAIL}
            </a>
          </div>
          <JssincCmfPartnerBadge align="end" />
        </footer>
      </main>

      {/* Mobile-only Sticky Bottom CTA — auto-hidden via IntersectionObserver whenever Hero or Closing CTA is visible */}
      <div
        aria-hidden={!showStickyBottomCta}
        className={`md:hidden fixed inset-x-0 bottom-0 z-40 bg-[#fbfaff]/95 dark:bg-[#120f18]/95 backdrop-blur-md border-t border-[#e7e2f1] dark:border-[#393346] px-4 pt-2.5 pb-safe carelink-sticky-bar ${
          showStickyBottomCta
            ? 'translate-y-0 opacity-100 pointer-events-auto'
            : 'translate-y-full opacity-0 pointer-events-none'
        }`}
      >
        <button
          type="button"
          tabIndex={showStickyBottomCta ? 0 : -1}
          onClick={onStartOnboarding}
          className="w-full min-h-[48px] py-2.5 rounded-full carelink-pastel-cta text-sm font-bold active:scale-[0.98] carelink-spring flex items-center justify-center gap-2 cursor-pointer"
        >
          Criar perfil grátis (60d)
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
