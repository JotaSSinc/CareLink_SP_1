import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  Copy,
  Maximize2,
  MessageCircle,
  Star,
} from 'lucide-react';
import {
  buildExplainerVideoWhatsAppShareUrl,
  buildReferralCode,
  buildWhatsAppReferralShareUrl,
  PROFESSIONAL_ECONOMY_PROOF,
  validateExplainerVideoUrl,
} from '../lib/carelinkRules';
import { getRuntimePublicOrigin } from '../lib/cycleAndOpsEngine';
import { BrandLogoMark, BrandWordmark } from './BrandLogo';
import { EconomyCalculatorCard } from './EconomyCalculatorCard';
import { ExplainerVideoTrigger } from './ExplainerVideoModal';
import { CareLinkMotionCarousel } from './marketing/CareLinkMotionCarousel';

const NURSE_HERO_URL = '/src/assets/images/nurse_invite_hero_1797698667468.webp';
const OG_PREVIEW_URL = '/assets/og-carelink-sp.jpg';

interface NurseLandingViewProps {
  onStartOnboarding: () => void;
  onExploreDirectory: () => void;
  onReturnWelcome?: () => void;
  onOpenVideo?: () => void;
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
  onStartOnboarding,
  onExploreDirectory,
  onReturnWelcome,
  onOpenVideo,
  explainerVideoUrl,
  referralCode,
  onTrackReferralShare,
}: NurseLandingViewProps) {
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [ogImgFailed, setOgImgFailed] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(null);
  const [showEconomyAccordion, setShowEconomyAccordion] = useState(false);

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
  const isDirectVideo = Boolean(
    safeVideoUrl && /\.(mp4|webm)(\?.*)?$/i.test(safeVideoUrl)
  );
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
    <div className="min-h-[100dvh] bg-[#f7f7f9] text-[#0d0d12] pb-24 md:pb-12">
      {/* Focused Conversion Top Bar (3-zone contract, <=15% sticky cap with bottom CTA) */}
      <header className="sticky top-0 z-40 bg-[#f7f7f9]/90 backdrop-blur-xl border-b border-black/[0.06]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 md:h-16 flex items-center justify-between gap-6">
          <button
            type="button"
            onClick={onReturnWelcome ?? onExploreDirectory}
            aria-label="CareLink SP — Voltar para a tela inicial"
            className="whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#820ad1] rounded-xl min-h-[44px] flex items-center"
          >
            <BrandWordmark size="md" priority />
          </button>

          <nav className="hidden sm:flex items-center gap-6 text-sm font-medium text-[#5e5e66]" aria-label="Links da página">
            {onReturnWelcome && (
              <button
                type="button"
                onClick={onReturnWelcome}
                className="hover:text-[#820ad1] transition-colors whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1 font-semibold text-[#820ad1]"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Início · Trocar perfil
              </button>
            )}
            <a href="#como-funciona" className="hover:text-[#111111] transition-colors whitespace-nowrap shrink-0">
              Como funciona
            </a>
            <a href="#beneficios" className="hover:text-[#111111] transition-colors whitespace-nowrap shrink-0">
              Benefícios
            </a>
            <button
              type="button"
              onClick={onExploreDirectory}
              className="hover:text-[#111111] transition-colors whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1"
            >
              Diretório
            </button>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            {onReturnWelcome && (
              <button
                type="button"
                onClick={onReturnWelcome}
                className="sm:hidden min-h-[44px] px-3 py-2 rounded-full bg-white border border-black/[0.08] text-xs font-semibold text-[#820ad1] hover:border-[#820ad1] inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Início
              </button>
            )}
            <button
              type="button"
              onClick={onStartOnboarding}
              className="min-h-[44px] px-4 sm:px-5 py-2 rounded-full bg-[#820ad1] text-white text-xs font-semibold hover:bg-[#6807aa] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#820ad1] focus-visible:ring-offset-2 carelink-spring whitespace-nowrap shrink-0 cursor-pointer"
            >
              Criar perfil (60d)
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-5 sm:pt-10 space-y-12 sm:space-y-20">
        {/* Hero Split */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          <div className="lg:col-span-6 bg-[#820ad1] text-white rounded-3xl p-6 sm:p-10 flex flex-col justify-between carelink-surface">
            <div className="space-y-4">
              <p className="text-xs font-semibold text-[#ecdcf8] tracking-wide">
                São Paulo · Enfermeiros, Técnicos e Cuidadores
              </p>
              <h1 className="font-display text-2xl sm:text-[2.6rem] font-bold text-white leading-[1.09] tracking-tight text-balance">
                Saia dos grupos lotados. Receba contatos direto no seu bairro.
              </h1>
              <p className="text-sm sm:text-base text-[#f6eefc] leading-relaxed max-w-lg">
                Perfil verificado com Coren oculto na vitrine, escolha dos seus bairros em SP e zero comissão sobre plantões.
              </p>
            </div>

            <div className="pt-7 space-y-3">
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={onStartOnboarding}
                  className="min-h-[48px] w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-white text-[#111111] text-sm font-bold hover:bg-[#f6eefc] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#820ad1] carelink-spring whitespace-nowrap cursor-pointer"
                >
                  Criar perfil grátis (60d)
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={onExploreDirectory}
                  className="min-h-[44px] inline-flex items-center px-3 py-2 text-sm font-medium text-[#ecdcf8] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Ver profissionais no ar
                </button>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <p className="text-xs font-medium text-[#f3e8fc]">
                  Zero comissão · Verificação Coren-SP · 60 dias grátis para profissionais
                </p>
                {onOpenVideo && (
                  <ExplainerVideoTrigger
                    onClick={onOpenVideo}
                    variant="compact"
                    label="Ver vídeo"
                  />
                )}
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 relative rounded-3xl overflow-hidden bg-[#1b032e] min-h-[240px] sm:min-h-[300px] carelink-surface">
            {!heroImgFailed ? (
              <img
                src={NURSE_HERO_URL}
                alt="Enfermeira brasileira sorrindo em apartamento ensolarado em São Paulo conferindo contatos diretos no celular"
                fetchPriority="high"
                decoding="async"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgFailed(true)}
                className="w-full h-full object-cover object-top lg:h-full"
              />
            ) : (
              <div className="w-full h-full flex items-end p-8 bg-gradient-to-br from-[#2d0449] via-[#4e0580] to-[#111111]">
                <p className="font-display text-xl font-bold text-white">
                  Sua rotina, seu bairro, sem taxas ocultas.
                </p>
              </div>
            )}
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent p-5 sm:p-7">
              <p className="text-xs font-semibold text-[#ecdcf8]">
                Privacidade por desenho
              </p>
              <p className="text-xs sm:text-sm text-white mt-0.5 leading-snug max-w-md">
                Telefone, CPF e número do Coren ficam fora da vitrine pública.
              </p>
            </div>
          </div>
        </section>

        {/* Proof Strip (adjacent to Hero claim) */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-[#e6e6eb] border border-[#e6e6eb] rounded-3xl overflow-hidden carelink-surface">
          {[
            { value: 'R$ 0', label: 'Comissão por plantão', sub: 'Você combina o valor direto' },
            { value: '60 dias', label: 'Grátis para começar', sub: 'Sem cartão no início' },
            { value: '4.545', label: 'ILPIs em SP', sub: 'Demanda local recorrente' },
            { value: '660 mil', label: 'Coren-SP', sub: 'Capital, ABC e região' },
          ].map((stat) => (
            <div key={stat.label} className="bg-white p-4 sm:p-6">
              <div className="font-display text-xl sm:text-3xl font-bold text-[#111111] tabular-nums tracking-tight">
                {stat.value}
              </div>
              <div className="text-xs sm:text-sm font-semibold text-[#111111] mt-1">{stat.label}</div>
              <div className="text-[11px] sm:text-xs text-[#5e5e66] mt-0.5">{stat.sub}</div>
            </div>
          ))}
        </section>

        {/* Accordion: Economy Proof & Annual Economy Calculator (collapsed by default) */}
        <section
          aria-label="Comparativo de economia para profissionais"
          className="rounded-[28px] border border-[#e6e6eb] bg-white shadow-[0_2px_12px_rgba(17,17,17,0.04)] overflow-hidden"
        >
          <button
            type="button"
            aria-expanded={showEconomyAccordion}
            onClick={() => setShowEconomyAccordion((v) => !v)}
            className="w-full min-h-[64px] px-6 py-4 flex items-center justify-between gap-4 text-left hover:bg-[#f7f7f9] transition-colors cursor-pointer"
          >
            <div className="space-y-0.5 min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#820ad1]">
                Conta simples e calculadora Zero Comissão
              </p>
              <p className="font-display text-base sm:text-lg font-bold text-[#0d0d12]">
                Simule sua economia vs. agências tradicionais
              </p>
            </div>
            <ChevronDown
              className={`w-5 h-5 shrink-0 text-[#820ad1] transition-transform duration-150 ${
                showEconomyAccordion ? 'rotate-180' : ''
              }`}
            />
          </button>

          {showEconomyAccordion && (
            <div className="border-t border-[#e6e6eb] p-6 sm:p-8 space-y-6 bg-[#f7f7f9]/50">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                <div className="space-y-1 max-w-2xl">
                  <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0d0d12] tracking-tight">
                    {PROFESSIONAL_ECONOMY_PROOF.headline}
                  </h2>
                  <p className="text-sm text-[#5e5e66] leading-relaxed">
                    {PROFESSIONAL_ECONOMY_PROOF.summary}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onStartOnboarding}
                  className="min-h-[44px] px-5 py-2.5 rounded-full bg-[#0d0d12] text-white text-xs font-semibold hover:bg-[#23232e] active:scale-[0.98] carelink-spring whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Criar perfil em ~30s
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {PROFESSIONAL_ECONOMY_PROOF.comparisonItems.map((item) => (
                  <div
                    key={item.label}
                    className="rounded-2xl border border-black/[0.06] bg-white p-4 space-y-1.5 carelink-card-lift"
                  >
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-[#5e5e66]">
                      {item.label}
                    </p>
                    <p className="font-display text-lg font-bold text-[#0d0d12] tabular-nums">
                      {item.carelink}
                    </p>
                    <p className="text-xs text-[#5e5e66]">Agência tradicional: {item.agency}</p>
                  </div>
                ))}
              </div>
              <EconomyCalculatorCard onPrimaryAction={onStartOnboarding} />
            </div>
          )}
        </section>

        {/* Official Explainer Video Showcase (inline 16:9 with fallback trigger) */}
        {safeVideoUrl && isDirectVideo ? (
          <section
            aria-label="Vídeo oficial do CareLink SP"
            className="overflow-hidden rounded-[28px] border border-[#e6e6eb] bg-white shadow-[0_2px_12px_rgba(17,17,17,0.04)] grid grid-cols-1 lg:grid-cols-12 items-stretch"
          >
            <div className="lg:col-span-7 bg-[#0d0d12]">
              <div className="relative aspect-video w-full overflow-hidden">
                <video
                  src={safeVideoUrl}
                  controls
                  playsInline
                  preload="metadata"
                  aria-label="Vídeo oficial do CareLink SP para profissionais de enfermagem"
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
            <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between gap-5">
              <div className="space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#820ad1]">
                  Vídeo oficial
                </p>
                <h2 className="font-display text-xl sm:text-2xl font-bold text-[#111111] tracking-tight leading-snug">
                  Veja como funciona sem comissão por plantão
                </h2>
                <p className="text-sm text-[#5e5e66] leading-relaxed">
                  Radar SP por bairro, proposta direta no chat, Coren conferido e segurança LGPD real.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                {onOpenVideo && (
                  <button
                    type="button"
                    onClick={onOpenVideo}
                    className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-full border border-[#e6e6eb] bg-[#f7f7f9] text-xs font-semibold text-[#111111] hover:border-[#820ad1]/40 hover:bg-[#f2e8fa] hover:text-[#820ad1] active:scale-[0.98] transition-colors cursor-pointer"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                    Expandir
                  </button>
                )}
                <a
                  href={videoShareBundle.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => onTrackReferralShare?.()}
                  className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#15803D] text-white text-xs font-semibold hover:bg-[#166534] active:scale-[0.98] transition-colors"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  Enviar no WhatsApp
                </a>
              </div>
            </div>
          </section>
        ) : onOpenVideo ? (
          <ExplainerVideoTrigger
            onClick={onOpenVideo}
            videoUrl={safeVideoUrl ?? undefined}
            label="Assista como funciona"
          />
        ) : null}

        {/* Dynamic CSS-animated 3-Step Motion Reel (zero heavy video file) */}
        <CareLinkMotionCarousel onStartOnboarding={onStartOnboarding} />

        {/* Proof of Value (Asymmetric editorial bento, no badge sandwich) */}
        <section id="beneficios" className="scroll-mt-24 space-y-6">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-semibold text-[#820ad1]">Por que profissionais migram para o CareLink SP</p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#111111] tracking-tight text-balance">
              Você controla seu valor, seus bairros e sua reputação
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <article className="lg:col-span-5 bg-white carelink-surface rounded-[28px] p-7 flex flex-col justify-between gap-8">
              <div className="space-y-3">
                <p className="font-mono text-xs font-semibold text-[#820ad1]">01</p>
                <h3 className="font-display text-xl font-bold text-[#0d0d12]">
                  Sem comissão sobre plantão
                </h3>
                <p className="text-sm text-[#3a3a40] leading-relaxed">
                  Não intermediamos pagamentos nem descontamos porcentagem do seu turno. O CareLink SP funciona como seu cartão de visitas verificado em São Paulo.
                </p>
              </div>
              <p className="font-mono text-xs text-[#5e5e66] pt-4 border-t border-black/[0.06] tabular-nums">
                60 dias grátis · depois R$ 25/mês fixo
              </p>
            </article>

            <article className="lg:col-span-7 bg-[#111116] text-white rounded-[28px] p-7 sm:p-8 flex flex-col justify-between gap-8 shadow-[0_10px_28px_rgba(13,13,18,0.14)]">
              <div className="space-y-3 max-w-xl">
                <p className="font-mono text-xs font-semibold text-[#c88df5]">02</p>
                <h3 className="font-display text-xl sm:text-2xl font-bold text-white">
                  Reputação verificada por bairro
                </h3>
                <p className="text-sm text-[#e0e0e6] leading-relaxed">
                  Avaliações só podem ser registradas após conversas reais na plataforma. Quem mantém Coren conferido, 3 ou mais elogios e nota a partir de 4,7 conquista o Selo de Recomendação sem pagar por posição.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-4 border-t border-white/15 text-xs text-[#d4d4dc]">
                <span className="inline-flex items-center gap-1.5 font-mono text-white tabular-nums">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                  Selo ≥ 4,7 · 3+ avaliações
                </span>
                <span>Sem leilão pago de ranking</span>
              </div>
            </article>

            <article className="lg:col-span-7 bg-white border border-[#e6e6eb] rounded-3xl p-7 sm:p-8 flex flex-col justify-between gap-6">
              <div className="space-y-3 max-w-xl">
                <p className="font-mono text-xs font-semibold text-[#820ad1]">03</p>
                <h3 className="font-display text-xl font-bold text-[#111111]">
                  Chat blindado com privacidade
                </h3>
                <p className="text-sm text-[#3a3a40] leading-relaxed">
                  Seu telefone, e-mail, CPF e número do Coren ficam protegidos contra coleta automática e grupos abertos. Combine datas, horários e valores com calma dentro do chat antes de compartilhar contato pessoal.
                </p>
              </div>
              <p className="text-xs text-[#5e5e66] pt-4 border-t border-[#f0f0f4]">
                Exclusão e anonimização disponíveis a qualquer momento (LGPD Art. 18)
              </p>
            </article>

            <article className="lg:col-span-5 bg-[#f6eefc] border border-[#d9b8f1] rounded-3xl p-7 flex flex-col justify-between gap-5">
              <blockquote className="text-sm text-[#111111] leading-relaxed">
                “Antes eu respondia dez grupos ao mesmo tempo só para achar um plantão perto de casa. Agora deixo meus bairros da Zona Sul atualizados e as ILPIs já chegam com data e horário.”
              </blockquote>
              <div className="text-xs">
                <p className="font-bold text-[#111111]">Mariana S.</p>
                <p className="text-[#4e0580]">Técnica de Enfermagem · Moema, SP (perfil demonstrativo)</p>
              </div>
            </article>
          </div>
        </section>

        {/* WhatsApp Share Preview Card */}
        <section className="bg-white border border-[#e6e6eb] rounded-3xl p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center carelink-surface">
          <div className="lg:col-span-6 space-y-3">
            <p className="text-xs font-semibold text-[#820ad1]">
              Compartilhe com colegas da equipe
            </p>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#111111] tracking-tight">
              Link pronto para enviar no WhatsApp
            </h2>
            <p className="text-sm text-[#3a3a40] leading-relaxed">
              Envie o convite direto nos grupos de enfermagem com prévia limpa e sem expor seus dados pessoais.
            </p>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleCopyInviteLink}
                className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#f5f5f7] border border-[#d4d4dc] text-xs font-semibold text-[#111111] hover:bg-[#ecdcf8] hover:border-[#820ad1] active:scale-[0.98] carelink-spring cursor-pointer"
              >
                {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedLink ? 'Convite copiado!' : 'Copiar link de convite'}
              </button>
              <a
                href={shareBundle.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => onTrackReferralShare?.()}
                className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#15803D] text-white text-xs font-semibold hover:bg-[#166534] active:scale-[0.98] carelink-spring"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                Enviar no WhatsApp
              </a>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="border border-[#e6e6eb] rounded-2xl overflow-hidden bg-[#f5f5f7] max-w-md lg:ml-auto">
              <div className="relative aspect-[16/9] bg-[#2d0449] overflow-hidden">
                {!ogImgFailed ? (
                  <img
                    src={OG_PREVIEW_URL}
                    alt="Prévia Open Graph CareLink SP com estetoscópio e jaleco branco"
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
                <div className="absolute top-3 left-3 inline-flex items-center gap-2 rounded-full bg-[#0d0d12]/75 backdrop-blur-md px-2.5 py-1.5 ring-1 ring-white/15">
                  <BrandLogoMark size="xs" className="!w-5 !h-5 !rounded-[6px] ring-white/20 shadow-none" />
                  <span className="font-display text-[11px] font-bold text-white tracking-tight">
                    CareLink SP
                  </span>
                </div>
              </div>
              <div className="p-4 space-y-1 bg-white">
                <p className="text-[11px] font-mono text-[#5e5e66] truncate">
                  {inviteShareUrl.replace(/^https?:\/\//, '')}
                </p>
                <p className="text-sm font-bold text-[#111111] leading-snug">
                  CareLink SP — Para Enfermeiros, Técnicos e Cuidadores
                </p>
                <p className="text-xs text-[#5e5e66] leading-relaxed">
                  Chega de caos nos grupos de WhatsApp. Crie seu perfil grátis por 60 dias e receba contatos diretos no seu bairro.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Concise FAQ Section */}
        <section id="faq" className="space-y-6 scroll-mt-24">
          <div className="space-y-1 max-w-2xl">
            <p className="text-xs font-semibold text-[#820ad1]">Dúvidas frequentes</p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#111111] tracking-tight">
              Perguntas rápidas antes de começar
            </h2>
          </div>
          <div className="bg-white border border-[#e6e6eb] rounded-3xl divide-y divide-[#f0f0f4] overflow-hidden">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaqIdx === idx;
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                    className="w-full flex items-center justify-between gap-4 px-6 py-5 text-left hover:bg-[#f5f5f7] transition-colors cursor-pointer"
                  >
                    <span className="font-display text-sm sm:text-base font-bold text-[#111111]">
                      {item.q}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 shrink-0 text-[#820ad1] transition-transform duration-150 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-6 pb-5 text-sm text-[#3a3a40] leading-relaxed max-w-3xl">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Closing High-Conversion CTA */}
        <section className="bg-[#820ad1] text-white rounded-3xl p-8 sm:p-12 text-center space-y-5">
          <div className="flex justify-center">
            <BrandLogoMark size="lg" className="ring-2 ring-white/30 shadow-[0_8px_24px_rgba(13,13,18,0.28)]" />
          </div>
          <h2 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-balance max-w-2xl mx-auto">
            Ative seu perfil profissional agora — 60 dias grátis
          </h2>
          <p className="text-sm sm:text-base text-[#f6eefc] max-w-xl mx-auto">
            Leva menos de 2 minutos. Sem taxa sobre plantões, sem vínculo CLT imposto e com total privacidade dos seus dados.
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={onStartOnboarding}
              className="min-h-[48px] inline-flex items-center gap-2 px-8 py-4 rounded-full bg-white text-[#111111] text-sm font-bold hover:bg-[#f6eefc] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#820ad1] carelink-spring cursor-pointer"
            >
              Criar perfil grátis (60d)
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </section>
      </main>

      {/* Mobile-only Sticky Bottom CTA (compact height + 48px target, aggregate sticky < 15% viewport) */}
      <div className="md:hidden fixed inset-x-0 bottom-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#e6e6eb] px-4 pt-2 pb-safe">
        <button
          type="button"
          onClick={onStartOnboarding}
          className="w-full min-h-[48px] py-2.5 rounded-full bg-[#820ad1] text-white text-sm font-bold hover:bg-[#6807aa] active:scale-[0.98] carelink-spring flex items-center justify-center gap-2 cursor-pointer"
        >
          Criar perfil grátis (60d)
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
