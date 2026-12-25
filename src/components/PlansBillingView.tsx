import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  CreditCard,
  FileText,
  Moon,
  PauseCircle,
  QrCode,
  ShieldCheck,
  Sparkles,
  Sun,
} from 'lucide-react';
import { O3_ASSETS } from '../assets/o3Assets';
import {
  computePjAgencySavingsSummary,
  DPO_INSTITUTIONAL_EMAIL,
  formatBRL,
  MAX_PJ_BILLABLE_UNITS,
  OFFICIAL_PLAN_PRICES_BRL,
} from '../lib/carelinkRules';
import type { Conversation } from '../types/carelink';
import { trackCareLinkEvent } from '../lib/analytics';
import { BrandWordmark, JssincCmfPartnerBadge } from './BrandLogo';
import { EconomyCalculatorCard } from './EconomyCalculatorCard';

interface PlansBillingViewProps {
  conversations?: Conversation[];
  theme?: 'light' | 'dark';
  onToggleTheme?: () => void;
  onBack: () => void;
  onExploreFamily: () => void;
  onStartProOnboarding: () => void;
  onOpenCheckoutPro: () => void;
  onOpenCheckoutPj: (units: number) => void;
}

const BILLING_FAQ = [
  {
    q: 'A família paga alguma taxa ou assinatura para procurar cuidado?',
    a: 'Não. Para famílias (pessoa física) o uso é totalmente gratuito, com limite de até 5 novas conversas a cada 24 horas para manter a caixa dos profissionais organizada.',
  },
  {
    q: 'Como funcionam os 60 dias grátis para profissionais?',
    a: 'Ao criar seu perfil profissional, você usa o CareLink SP por 60 dias sem cadastrar cartão (limite de 1 período grátis por CPF e WhatsApp). Depois disso, a assinatura custa R$ 25/mês fixos — sem comissão sobre seus plantões.',
  },
  {
    q: 'Clínicas e residenciais (PJ) também têm período grátis?',
    a: 'Não. O plano empresarial começa desde o 1º dia por R$ 100/mês por unidade ativa (de 1 a 50 unidades), com busca direta, grade semanal da equipe e emissão de recibo/NFSe mensal.',
  },
  {
    q: 'O que acontece se o pagamento atrasar ou se eu precisar pausar?',
    a: 'Se houver falha no Pix ou cartão, você tem 5 dias de carência mantendo seu perfil visível. Profissionais também podem pausar o perfil por até 30 dias sem perder avaliações ou cancelar em 1 clique sem multa.',
  },
  {
    q: 'O CareLink SP retém porcentagem dos plantões combinados?',
    a: 'Nunca. O valor da diária ou do turno é combinado e pago diretamente entre família/clínica e profissional, com R$ 0 de comissão e sem vínculo trabalhista CLT.',
  },
] as const;

const BILLING_TRAIL_STEPS = [
  {
    step: '01',
    title: 'Escolha seu perfil',
    desc: 'Família grátis, profissional com 60 dias livres ou clínica PJ desde o 1º dia.',
  },
  {
    step: '02',
    title: 'Pix ou Cartão transparente',
    desc: 'Sem taxa escondida, sem comissão por turno e proteção contra cobrança duplicada.',
  },
  {
    step: '03',
    title: 'Recibo / NFSe na hora',
    desc: 'Espelho de comprovante com protocolo e código de serviço pronto para seu controle.',
  },
  {
    step: '04',
    title: 'Liberdade total',
    desc: 'Carência amigável de 5 dias, pausa de 30 dias ou cancelamento em 1 clique.',
  },
] as const;

export function PlansBillingView({
  conversations = [],
  theme = 'light',
  onToggleTheme,
  onBack,
  onExploreFamily,
  onStartProOnboarding,
  onOpenCheckoutPro,
  onOpenCheckoutPj,
}: PlansBillingViewProps) {
  const [pjUnits, setPjUnits] = useState<number>(1);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  const pjMonthlyTotal = pjUnits * OFFICIAL_PLAN_PRICES_BRL.company_pj;
  const pjSavings = computePjAgencySavingsSummary({
    activeUnitsCount: pjUnits,
    conversations,
  });

  return (
    <div className="min-h-[100dvh] bg-[#faf8ff] dark:bg-[#120f18] text-[#2f2640] dark:text-[#f1eff6] pb-16">
      <header className="sticky top-0 z-40 bg-[#faf8ff]/92 dark:bg-[#120f18]/92 backdrop-blur-xl border-b border-[#ebe6f3] dark:border-[#393346]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBack}
            aria-label="Voltar ao CareLink SP"
            className="min-h-[44px] inline-flex items-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#785daa] rounded-xl"
          >
            <BrandWordmark size="responsive" priority />
          </button>

          <div className="inline-flex items-center gap-2 shrink-0">
            {onToggleTheme && (
              <button
                type="button"
                onClick={onToggleTheme}
                aria-label={theme === 'dark' ? 'Alternar para tema claro' : 'Alternar para tema escuro'}
                title={theme === 'dark' ? 'Tema claro' : 'Tema escuro'}
                className="w-11 h-11 rounded-full bg-white dark:bg-[#1e1927] border border-[#ebe6f3] dark:border-[#393346] text-[#2f2640] dark:text-[#f1eff6] hover:border-[#785daa] inline-flex items-center justify-center active:scale-[0.96] carelink-spring cursor-pointer"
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
              onClick={onBack}
              className="min-h-[44px] px-4 rounded-full bg-white dark:bg-[#1e1927] border border-[#ebe6f3] dark:border-[#393346] text-xs font-semibold text-[#2f2640] dark:text-[#f1eff6] hover:border-[#785daa] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Voltar</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 sm:pt-12 space-y-12">
        {/* Editorial Hero */}
        <section className="max-w-3xl space-y-3">
          <p className="text-xs font-semibold text-[#785daa] dark:text-[#c8b1ec]">
            Planos e faturamento transparente · São Paulo e Grande ABC
          </p>
          <h1 className="font-display text-[32px] sm:text-[2.75rem] font-extrabold text-[#2f2640] dark:text-[#f1eff6] leading-[1.06] tracking-[-0.03em] text-balance">
            Transparência total.{' '}
            <span className="text-[#785daa] dark:text-[#c8b1ec]">R$ 0 de comissão</span>{' '}
            sobre seus plantões.
          </h1>
          <p className="text-sm sm:text-base text-[#5a4e70] dark:text-[#cfc6e2] leading-relaxed">
            O CareLink SP não é agência: quem combina o turno e o pagamento são vocês. Nossas assinaturas mantêm a verificação ativa, o chat protegido e o suporte em São Paulo.
          </p>
        </section>

        {/* 3 Clear Plan Cards */}
        <section aria-label="Comparativo de planos" className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-stretch">
          {/* Card 1: Famílias PF */}
          <article className="rounded-[28px] bg-white dark:bg-[#1e1927] dark:border dark:border-[#393346] shadow-[0_14px_36px_-22px_rgba(47,38,64,0.18)] p-6 sm:p-7 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <img
                  src={O3_ASSETS.familiaCuidado}
                  alt=""
                  aria-hidden="true"
                  className="w-12 h-12 object-contain shrink-0"
                />
                <div>
                  <p className="text-xs font-semibold text-[#785daa] dark:text-[#c8b1ec]">Para famílias</p>
                  <h2 className="font-display text-xl font-bold text-[#2f2640] dark:text-[#f1eff6]">
                    Conta Família
                  </h2>
                </div>
              </div>

              <div className="pt-1">
                <p className="font-display text-3xl font-extrabold text-[#2f2640] dark:text-[#f1eff6] tabular-nums">
                  Grátis
                </p>
                <p className="text-xs text-[#645b76] dark:text-[#bab3cb] mt-1">
                  Sem mensalidade e sem cartão
                </p>
              </div>

              <ul className="space-y-2.5 text-sm text-[#4e4361] dark:text-[#cfc6e2] pt-2 border-t border-[#ebe6f3] dark:border-[#393346]">
                <li className="flex items-start gap-2">
                  <Check className="w-4 h-4 text-[#2b7444] dark:text-[#6fdd97] shrink-0 mt-0.5" />
                  <span>Busca livre por bairro, tipo de cuidado e horário</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="w-4 h-4 text-[#2b7444] dark:text-[#6fdd97] shrink-0 mt-0.5" />
                  <span>Até 5 novas conversas protegidas a cada 24h</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="w-4 h-4 text-[#2b7444] dark:text-[#6fdd97] shrink-0 mt-0.5" />
                  <span>Convite de vídeo de 15 min antes de combinar</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="w-4 h-4 text-[#2b7444] dark:text-[#6fdd97] shrink-0 mt-0.5" />
                  <span>Carteira do Encontro e avaliações verificadas</span>
                </li>
              </ul>
            </div>

            <button
              type="button"
              onClick={onExploreFamily}
              className="w-full min-h-[48px] px-5 rounded-full bg-[#f3edfd] dark:bg-[#3b304f] text-[#5b418b] dark:text-[#ded0f6] hover:bg-[#e7dcfa] text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Buscar cuidado grátis</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </article>

          {/* Card 2: Profissionais (Highlighted Lavanda) */}
          <article className="rounded-[28px] bg-white dark:bg-[#1e1927] ring-2 ring-[#cbb7f2] dark:ring-[#9d83cf] shadow-[0_18px_42px_-20px_rgba(120,93,170,0.28)] p-6 sm:p-7 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <img
                    src={O3_ASSETS.enfermagemCoren}
                    alt=""
                    aria-hidden="true"
                    className="w-12 h-12 object-contain shrink-0"
                  />
                  <div>
                    <p className="text-xs font-semibold text-[#785daa] dark:text-[#c8b1ec]">
                      Enfermagem e cuidadores
                    </p>
                    <h2 className="font-display text-xl font-bold text-[#2f2640] dark:text-[#f1eff6]">
                      Profissional
                    </h2>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#f3edfd] dark:bg-[#3b304f] px-2.5 py-1 text-[11px] font-bold text-[#64498f] dark:text-[#ded0f6]">
                  <Sparkles className="w-3 h-3" />
                  60d grátis
                </span>
              </div>

              <div className="pt-1">
                <div className="flex items-baseline gap-1.5">
                  <span className="font-display text-3xl font-extrabold text-[#2f2640] dark:text-[#f1eff6] tabular-nums">
                    {formatBRL(OFFICIAL_PLAN_PRICES_BRL.professional)}
                  </span>
                  <span className="text-xs font-medium text-[#645b76] dark:text-[#bab3cb]">/mês após 60 dias</span>
                </div>
                <p className="text-xs text-[#2b7444] dark:text-[#6fdd97] font-semibold mt-1">
                  R$ 0 de comissão · fique com 100% do seu plantão
                </p>
              </div>

              <ul className="space-y-2.5 text-sm text-[#4e4361] dark:text-[#cfc6e2] pt-2 border-t border-[#ebe6f3] dark:border-[#393346]">
                <li className="flex items-start gap-2">
                  <Check className="w-4 h-4 text-[#785daa] dark:text-[#c8b1ec] shrink-0 mt-0.5" />
                  <span>60 dias grátis para testar (1 período por CPF)</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="w-4 h-4 text-[#785daa] dark:text-[#c8b1ec] shrink-0 mt-0.5" />
                  <span>Cartão público sem expor WhatsApp, CPF ou Coren</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="w-4 h-4 text-[#785daa] dark:text-[#c8b1ec] shrink-0 mt-0.5" />
                  <span>Agenda semanal, selo verificado e Passaporte PNG</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="w-4 h-4 text-[#785daa] dark:text-[#c8b1ec] shrink-0 mt-0.5" />
                  <span>Carência de 5 dias, pausa 30d e cancelamento em 1 toque</span>
                </li>
              </ul>
            </div>

            <div className="space-y-2">
              <button
                type="button"
                onClick={onStartProOnboarding}
                className="w-full min-h-[48px] px-5 rounded-full carelink-pastel-cta text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Começar 60 dias grátis</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  trackCareLinkEvent('paywall_viewed', { plan_type: 'pf' });
                  onOpenCheckoutPro();
                }}
                className="w-full min-h-[44px] px-4 rounded-full text-xs font-semibold text-[#64498f] dark:text-[#c8b1ec] hover:underline cursor-pointer"
              >
                Já tenho perfil · ativar ou renovar (R$ 25/mês)
              </button>
            </div>
          </article>

          {/* Card 3: Clínicas & ILPIs PJ */}
          <article className="rounded-[28px] bg-white dark:bg-[#1e1927] dark:border dark:border-[#393346] shadow-[0_14px_36px_-22px_rgba(47,38,64,0.18)] p-6 sm:p-7 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <img
                  src={O3_ASSETS.clinicaEquipe}
                  alt=""
                  aria-hidden="true"
                  className="w-12 h-12 object-contain shrink-0"
                />
                <div>
                  <p className="text-xs font-semibold text-[#785daa] dark:text-[#c8b1ec]">
                    Clínicas e residenciais PJ
                  </p>
                  <h2 className="font-display text-xl font-bold text-[#2f2640] dark:text-[#f1eff6]">
                    Empresa PJ
                  </h2>
                </div>
              </div>

              <div className="pt-1">
                <div className="flex items-baseline gap-1.5">
                  <span className="font-display text-3xl font-extrabold text-[#2f2640] dark:text-[#f1eff6] tabular-nums">
                    {formatBRL(pjMonthlyTotal)}
                  </span>
                  <span className="text-xs font-medium text-[#645b76] dark:text-[#bab3cb]">
                    /mês ({pjUnits} {pjUnits === 1 ? 'unidade' : 'unidades'})
                  </span>
                </div>
                <p className="text-xs text-[#645b76] dark:text-[#bab3cb] mt-1">
                  R$ 100 por unidade ativa · início desde o 1º dia (sem trial)
                </p>
              </div>

              {/* Interactive PJ Unit Stepper (1..50) */}
              <div className="rounded-2xl bg-[#f3edfd]/75 dark:bg-[#272133] p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#2f2640] dark:text-[#f1eff6]">
                    Quantas unidades? (1 a {MAX_PJ_BILLABLE_UNITS})
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      aria-label="Reduzir unidades PJ"
                      disabled={pjUnits <= 1}
                      onClick={() => setPjUnits((u) => Math.max(1, u - 1))}
                      className="min-w-[44px] min-h-[44px] rounded-full bg-white dark:bg-[#1e1927] text-sm font-bold text-[#2f2640] dark:text-white disabled:opacity-40 cursor-pointer"
                    >
                      −
                    </button>
                    <span className="w-7 text-center font-mono text-sm font-bold text-[#2f2640] dark:text-white tabular-nums">
                      {pjUnits}
                    </span>
                    <button
                      type="button"
                      aria-label="Aumentar unidades PJ"
                      disabled={pjUnits >= MAX_PJ_BILLABLE_UNITS}
                      onClick={() => setPjUnits((u) => Math.min(MAX_PJ_BILLABLE_UNITS, u + 1))}
                      className="min-w-[44px] min-h-[44px] rounded-full bg-white dark:bg-[#1e1927] text-sm font-bold text-[#2f2640] dark:text-white disabled:opacity-40 cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                </div>
                <p className="text-[11px] font-medium text-[#2b7444] dark:text-[#6fdd97]">
                  {pjSavings.headline}
                </p>
              </div>

              <ul className="space-y-2.5 text-sm text-[#4e4361] dark:text-[#cfc6e2] pt-1">
                <li className="flex items-start gap-2">
                  <Check className="w-4 h-4 text-[#2b7444] dark:text-[#6fdd97] shrink-0 mt-0.5" />
                  <span>Busca direta sem limite de conversas por dia</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="w-4 h-4 text-[#2b7444] dark:text-[#6fdd97] shrink-0 mt-0.5" />
                  <span>Grade de equipe 7×2 e alerta de cobertura rápida</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="w-4 h-4 text-[#2b7444] dark:text-[#6fdd97] shrink-0 mt-0.5" />
                  <span>Espelho de NFSe mensal (LC 116 · 01.05) por CNPJ</span>
                </li>
              </ul>
            </div>

            <button
              type="button"
              onClick={() => {
                trackCareLinkEvent('paywall_viewed', { plan_type: 'pj' });
                onOpenCheckoutPj(pjUnits);
              }}
              className="w-full min-h-[48px] px-5 rounded-full carelink-pastel-cta text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Ativar Empresa PJ ({formatBRL(pjMonthlyTotal)})</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </article>
        </section>

        {/* 4-Step Transparent Billing Trail */}
        <section
          aria-label="Como funciona a cobrança"
          className="rounded-[28px] bg-white dark:bg-[#1e1927] dark:border dark:border-[#393346] shadow-[0_14px_36px_-22px_rgba(47,38,64,0.18)] p-6 sm:p-8 space-y-6"
        >
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-[#785daa] dark:text-[#c8b1ec]">
                Trilha de faturamento sem surpresas
              </p>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-[#2f2640] dark:text-[#f1eff6]">
                Do primeiro acesso ao recibo mensal
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-[#645b76] dark:text-[#bab3cb]">
              <span className="inline-flex items-center gap-1.5">
                <QrCode className="w-3.5 h-3.5 text-[#785daa] dark:text-[#c8b1ec]" />
                Pix Recorrente
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CreditCard className="w-3.5 h-3.5 text-[#785daa] dark:text-[#c8b1ec]" />
                Cartão de Crédito
              </span>
              <span className="inline-flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-[#785daa] dark:text-[#c8b1ec]" />
                Recibo RPS/NFSe
              </span>
              <span className="inline-flex items-center gap-1.5">
                <PauseCircle className="w-3.5 h-3.5 text-[#785daa] dark:text-[#c8b1ec]" />
                Pausa 30d
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {BILLING_TRAIL_STEPS.map((item) => (
              <div
                key={item.step}
                className="rounded-2xl bg-[#f3edfd]/65 dark:bg-[#272133] p-4 space-y-1.5"
              >
                <span className="font-mono text-xs font-bold text-[#785daa] dark:text-[#c8b1ec] tabular-nums">
                  {item.step}
                </span>
                <h3 className="text-sm font-bold text-[#2f2640] dark:text-[#f1eff6]">
                  {item.title}
                </h3>
                <p className="text-xs text-[#5a4e70] dark:text-[#cfc6e2] leading-relaxed">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>

          <div className="flex items-center gap-2 text-xs text-[#5a4e70] dark:text-[#cfc6e2] pt-2 border-t border-[#ebe6f3] dark:border-[#393346]">
            <ShieldCheck className="w-4 h-4 text-[#2b7444] dark:text-[#6fdd97] shrink-0" />
            <span>
              Direito de arrependimento garantido por 7 dias pelo Código de Defesa do Consumidor e cancelamento imediato direto na área da conta.
            </span>
          </div>
        </section>

        {/* Interactive Economy Calculator */}
        <section aria-label="Calculadora de economia sem agência">
          <EconomyCalculatorCard onPrimaryAction={onStartProOnboarding} />
        </section>

        {/* Billing FAQ */}
        <section aria-label="Dúvidas sobre planos e pagamentos" className="space-y-4">
          <div className="carelink-section-line flex items-baseline justify-between gap-4 pb-3 border-b border-[#e7e0f2] dark:border-[#342e44]">
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#2f2640] dark:text-[#f1eff6]">
              Dúvidas frequentes sobre faturamento
            </h2>
            <span className="hidden sm:inline font-mono text-[11px] uppercase tracking-[0.12em] text-[#5a4e70] dark:text-[#c8b1ec]">
              Sem fidelidade · CDC 7d
            </span>
          </div>
          <div className="rounded-[28px] bg-white dark:bg-[#1e1927] dark:border dark:border-[#393346] shadow-[0_14px_36px_-22px_rgba(47,38,64,0.18)] divide-y divide-[#ebe6f3] dark:divide-[#393346] overflow-hidden">
            {BILLING_FAQ.map((item, idx) => {
              const isOpen = openFaqIdx === idx;
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                    className="w-full min-h-[56px] px-5 sm:px-6 py-4 flex items-center justify-between gap-4 text-left hover:bg-[#faf8ff] dark:hover:bg-[#272133] cursor-pointer"
                  >
                    <span className="text-sm font-bold text-[#2f2640] dark:text-[#f1eff6]">
                      {item.q}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 shrink-0 text-[#785daa] dark:text-[#c8b1ec] transition-transform duration-200 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 sm:px-6 pb-5 text-sm text-[#5a4e70] dark:text-[#cfc6e2] leading-relaxed">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        <footer className="pt-6 pb-8 border-t border-[#e7e0f2] dark:border-[#342e44] flex flex-col md:flex-row md:items-end justify-between gap-5 text-[13px] text-[#43375a] dark:text-[#d5cce8]">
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
    </div>
  );
}
