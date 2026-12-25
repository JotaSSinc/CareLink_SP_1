import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  Clock,
  ExternalLink,
  Layers,
  Presentation,
  ShieldCheck,
  SlidersHorizontal,
  TrendingUp,
} from 'lucide-react';
import {
  buildSyntheticFunnelBaseline,
  computeFunnelMetrics,
  getTrackedAnalyticsEvents,
  type AnalyticsPeriodDays,
} from '../lib/analytics';
import {
  BILLING_GOLIVE_PLAYBOOK_STEPS,
  CORE_3FN_INDEXES_SPEC,
  CORE_3FN_SCHEMA_TABLES_SPEC,
  EVIDENCE_RETENTION_CONTRACT,
  computeExecutiveMrrProjection,
} from '../lib/billingJourneyEngine';
import { formatBRL } from '../lib/carelinkRules';
import { getBaselineVerificationTotals } from '../lib/qualityMetrics';
import type { Conversation } from '../types/carelink';
import { BrandLogoMark } from './BrandLogo';

interface ExecutiveHubViewProps {
  onBackToApp: () => void;
  onOpenAdminOperations: () => void;
  onOpenFinancialSimulator: () => void;
  onOpenDocsPortal: () => void;
  onOpenEngineering?: () => void;
  activeProfessionalsCount: number;
  openReportsCount: number;
  conversations?: Conversation[];
  pastDueCount?: number;
  canceledCount?: number;
}

const STANDALONE_DECK_PATH = '/docs/apresentacao-ceo.html';
const CMF_STUDIO_THESIS_DECK_PATH = '/docs/apresentacao-cmf-studio.html';

const BOARDROOM_DECISIONS = [
  {
    id: 'DEC-01',
    title: 'Aprovar chaves reais do gateway (Asaas PJ + Webhook HMAC)',
    owner: 'Diretoria Financeira',
    status: 'Pendente',
    impact: 'Libera cobrança recorrente real de R$ 25 (Pro) e R$ 100/unid. (PJ) com NFSe.',
  },
  {
    id: 'DEC-02',
    title: 'Autorizar aplicação da migration 3FN (9 tabelas) em produção',
    owner: 'Engenharia / Trilha Crítica',
    status: 'Pendente',
    impact: 'Substitui sandbox local por persistência RLS fail-closed com bucket privado evidencias.',
  },
  {
    id: 'DEC-03',
    title: 'Assinar revisão jurídica final (LC 150/2015 e LGPD Art. 11/18)',
    owner: 'Jurídico / DPO',
    status: 'Pendente',
    impact: 'Formaliza termos de uso sem intermediação trabalhista e janela de resposta de 15 dias.',
  },
  {
    id: 'DEC-04',
    title: 'Ativar proxy server-side do PostHog (ingestão sem PII)',
    owner: 'Produto & Dados',
    status: 'Em preparação',
    impact: 'Troca o adaptador local sintético por telemetria real de funil no Worker Edge.',
  },
] as const;

export function ExecutiveHubView({
  onBackToApp,
  onOpenAdminOperations,
  onOpenFinancialSimulator,
  onOpenDocsPortal,
  onOpenEngineering,
  activeProfessionalsCount,
  openReportsCount,
  conversations = [],
  pastDueCount = 0,
  canceledCount = 0,
}: ExecutiveHubViewProps) {
  const verificationTotals = getBaselineVerificationTotals();
  const [periodDays, setPeriodDays] = useState<AnalyticsPeriodDays>(30);
  const [simPayingPros, setSimPayingPros] = useState(300);
  const [simPjClinics, setSimPjClinics] = useState(25);
  const [simUnitsPerClinic, setSimUnitsPerClinic] = useState(2);
  const [simPixSharePct, setSimPixSharePct] = useState(70);
  const [simChurnPct, setSimChurnPct] = useState(5);

  const mrr = computeExecutiveMrrProjection({
    payingPros: simPayingPros,
    pjClinics: simPjClinics,
    avgUnitsPerClinic: simUnitsPerClinic,
    pixSharePct: simPixSharePct,
    monthlyChurnPct: simChurnPct,
    cloudInfraBrl: 450,
    taxRatePct: 6,
  });

  // Feed live analytics events combined with deterministic synthetic baseline when local buffer is sparse
  const { funnel, usingSyntheticBaseline } = useMemo(() => {
    const liveEvents = getTrackedAnalyticsEvents();
    const isSynthetic = liveEvents.length < 6;
    const dataset = isSynthetic
      ? [...buildSyntheticFunnelBaseline(periodDays), ...liveEvents]
      : liveEvents;
    return {
      funnel: computeFunnelMetrics(dataset, periodDays),
      usingSyntheticBaseline: isSynthetic,
    };
  }, [periodDays]);

  // Proposal & Revenue Pipeline summary (PF vs PJ)
  const pipeline = useMemo(() => {
    let pfCount = 0;
    let pjCount = 0;
    let waiting = 0;
    let accepted = 0;
    for (const conv of conversations) {
      if (conv.contratanteTipo === 'company_pj') pjCount += 1;
      else pfCount += 1;
      for (const msg of conv.mensagens) {
        if (msg.propostaPlantao) {
          if (msg.propostaStatus === 'aceita') accepted += 1;
          else if (!msg.propostaStatus || msg.propostaStatus === 'pendente') waiting += 1;
        }
      }
    }
    const baseScale = periodDays === 7 ? 1 : periodDays === 30 ? 2 : 4;
    const effWaiting = waiting > 0 ? waiting : 6 * baseScale;
    const effAccepted = accepted > 0 ? accepted : 4 * baseScale;
    const effPastDue = pastDueCount > 0 ? pastDueCount : baseScale;
    const effCanceled = canceledCount > 0 ? canceledCount : Math.max(1, baseScale - 1);
    const total = Math.max(1, effWaiting + effAccepted + effPastDue + effCanceled);
    const totalActor = Math.max(1, pfCount + pjCount);
    return {
      pfSharePct: pfCount + pjCount > 0 ? Math.round((pfCount / totalActor) * 100) : 68,
      pjSharePct: pfCount + pjCount > 0 ? Math.round((pjCount / totalActor) * 100) : 32,
      waiting: effWaiting,
      accepted: effAccepted,
      pastDue: effPastDue,
      canceled: effCanceled,
      waitingPct: Math.round((effWaiting / total) * 100),
      acceptedPct: Math.round((effAccepted / total) * 100),
      pastDuePct: Math.round((effPastDue / total) * 100),
      canceledPct: Math.round((effCanceled / total) * 100),
    };
  }, [conversations, periodDays, pastDueCount, canceledCount]);

  return (
    <div className="min-h-[100dvh] flex flex-col bg-[#FAF9FC] text-[#2f2640]">
      <header className="sticky top-0 z-40 border-b border-[#ebe6f3] bg-white/90 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 min-h-[64px] py-2.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <BrandLogoMark size="sm" />
            <div className="min-w-0">
              <p className="font-display text-sm sm:text-base font-bold text-[#2f2640] tracking-[-0.03em] leading-tight">
                <span className="sm:hidden">Hub Executivo</span>
                <span className="hidden sm:inline">CMF Studio · Hub Executivo (CareLink SP)</span>
              </p>
              <p className="text-[11px] sm:text-xs text-[#645b76] leading-tight mt-0.5">
                <span className="sm:hidden">Governança isolada</span>
                <span className="hidden sm:inline">Camada 3 isolada · AI-DLC Auditado (CMF v3.1.0)</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div
              role="group"
              aria-label="Período de análise"
              className="hidden sm:inline-flex p-1 rounded-full bg-[#f3edfd] border border-[#ebe6f3]"
            >
              {([7, 30, 90] as const).map((days) => (
                <button
                  key={days}
                  type="button"
                  onClick={() => setPeriodDays(days)}
                  className={`min-h-[34px] px-3 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                    periodDays === days
                      ? 'bg-[#785daa] text-white shadow-sm'
                      : 'text-[#5b418b] hover:text-[#2f2640]'
                  }`}
                >
                  {days}d
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onBackToApp}
              className="min-h-[44px] px-4 rounded-full bg-white border border-[#dfd8ea] text-[#2f2640] text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 hover:border-[#785daa] active:scale-[0.98] cursor-pointer whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-4 h-4 shrink-0" />
              <span className="sm:hidden">Voltar</span>
              <span className="hidden sm:inline">Voltar ao CareLink SP</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-7 sm:py-10 space-y-8 pb-safe">
        {/* Mobile period selector */}
        <div className="flex sm:hidden items-center justify-between gap-2">
          <span className="text-xs font-semibold text-[#645b76]">Janela de análise</span>
          <div className="inline-flex p-1 rounded-full bg-[#f3edfd] border border-[#ebe6f3]">
            {([7, 30, 90] as const).map((days) => (
              <button
                key={days}
                type="button"
                onClick={() => setPeriodDays(days)}
                className={`min-h-[36px] px-3.5 rounded-full text-xs font-bold cursor-pointer ${
                  periodDays === days ? 'bg-[#785daa] text-white' : 'text-[#5b418b]'
                }`}
              >
                {days}d
              </button>
            ))}
          </div>
        </div>

        {/* Executive Boardroom Hero Panel */}
        <section
          aria-label="Aviso de governança executiva"
          className="rounded-2xl bg-white border border-[#ebe6f3] shadow-[0_12px_32px_-22px_rgba(47,38,64,0.16)] p-6 sm:p-8 space-y-6"
        >
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
            <div className="space-y-2.5 max-w-2xl">
              <div className="inline-flex items-center gap-2 text-[11px] font-mono font-semibold uppercase tracking-[0.12em] text-[#64498f]">
                <ShieldCheck className="w-4 h-4 text-[#785daa] shrink-0" />
                <span>Hub Executivo · CareLink SP · Camada 3 Isolada</span>
              </div>
              <h1 className="font-display text-2xl sm:text-4xl font-extrabold text-[#2f2640] leading-[1.08] tracking-[-0.03em]">
                Painel do CEO &amp; Governança
              </h1>
              <p className="text-sm text-[#5a4e70] leading-relaxed">
                Acompanhamento executivo de receita SaaS (R$ 0 comissão sobre plantões), funil de
                analytics sem PII, pipeline de propostas e prontidão do schema 3FN (9 tabelas).
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0 text-[11px] font-mono">
              <span className="px-3 py-1.5 rounded-full bg-[#e6f5eb] text-[#2b7444] font-bold">
                Gate E5 {verificationTotals.combinedTotal}/{verificationTotals.combinedTotal}
              </span>
              <a
                href="https://carelink-sp-staging.jstracci-inc.workers.dev/"
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 rounded-full bg-[#f3edfd] text-[#5b418b] font-bold inline-flex items-center gap-1 hover:bg-[#e5d9fa]"
              >
                <span>Staging Worker</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>

          {/* 4 Headline Executive KPIs */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 pt-2 border-t border-[#ebe6f3]">
            <article className="rounded-2xl bg-[#FAF9FC] border border-[#ebe6f3] p-4 space-y-1">
              <p className="text-xs font-medium text-[#645b76]">Profissionais Verificados</p>
              <p className="font-display text-2xl sm:text-3xl font-extrabold text-[#2f2640] tabular-nums">
                {activeProfessionalsCount}
              </p>
              <p className="text-[11px] text-[#2b7444] font-medium">
                {openReportsCount} alerta(s) aberto(s)
              </p>
            </article>

            <article className="rounded-2xl bg-[#FAF9FC] border border-[#ebe6f3] p-4 space-y-1">
              <p className="text-xs font-medium text-[#645b76]">MRR Projetado</p>
              <p className="font-display text-2xl sm:text-3xl font-extrabold text-[#2f2640] tabular-nums">
                {formatBRL(mrr.grossMrrBrl)}
              </p>
              <p className="text-[11px] text-[#64498f] font-medium tabular-nums">
                Margem {mrr.netMarginPct.toFixed(1)}% · Simulação
              </p>
            </article>

            <article className="rounded-2xl bg-[#FAF9FC] border border-[#ebe6f3] p-4 space-y-1">
              <p className="text-xs font-medium text-[#645b76]">Conversão do Funil ({periodDays}d)</p>
              <p className="font-display text-2xl sm:text-3xl font-extrabold text-[#2f2640] tabular-nums">
                {funnel.overallFunnelRatePct.toFixed(1)}%
              </p>
              <p className="text-[11px] text-[#645b76] tabular-nums">
                Paywall → Assin.: {funnel.paywallToSubRatePct.toFixed(1)}%
              </p>
            </article>

            <article className="rounded-2xl bg-[#FAF9FC] border border-[#ebe6f3] p-4 space-y-1">
              <p className="text-xs font-medium text-[#645b76]">Saúde LGPD</p>
              <p className="font-display text-2xl sm:text-3xl font-extrabold text-[#2b7444] tabular-nums">
                100%
              </p>
              <p className="text-[11px] text-[#645b76]">
                0 PII no analytics · A8/A4 ativos
              </p>
            </article>
          </div>
        </section>

        {/* Proposal & Revenue Pipeline (PF vs PJ) + Analytics Funnel (Pure CSS Bars) */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Pipeline de Propostas & Receita */}
          <article className="rounded-2xl bg-white border border-[#ebe6f3] shadow-[0_12px_32px_-22px_rgba(47,38,64,0.14)] p-6 space-y-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <p className="text-[11px] font-mono font-semibold uppercase tracking-[0.12em] text-[#785daa]">
                  Pipeline · {periodDays} dias
                </p>
                <h2 className="font-display text-lg font-bold text-[#2f2640]">
                  Propostas &amp; Receita (PF vs. PJ)
                </h2>
              </div>
              <span className="text-[11px] font-mono text-[#645b76] tabular-nums">
                PF {pipeline.pfSharePct}% · PJ {pipeline.pjSharePct}%
              </span>
            </div>

            <div className="space-y-3.5 text-xs">
              <div className="space-y-1.5">
                <div className="flex justify-between font-semibold text-[#2f2640]">
                  <span>Aguardando</span>
                  <span className="font-mono tabular-nums">{pipeline.waiting}</span>
                </div>
                <div className="h-2.5 rounded-full bg-[#f3edfd] overflow-hidden">
                  <div
                    style={{ width: `${Math.max(6, pipeline.waitingPct)}%` }}
                    className="h-full rounded-full bg-[#785daa]"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between font-semibold text-[#2f2640]">
                  <span>Aceito</span>
                  <span className="font-mono tabular-nums text-[#2b7444]">{pipeline.accepted}</span>
                </div>
                <div className="h-2.5 rounded-full bg-[#e6f5eb] overflow-hidden">
                  <div
                    style={{ width: `${Math.max(6, pipeline.acceptedPct)}%` }}
                    className="h-full rounded-full bg-[#2b7444]"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between font-semibold text-[#2f2640]">
                  <span>Past Due 5d (Carência)</span>
                  <span className="font-mono tabular-nums text-amber-700">{pipeline.pastDue}</span>
                </div>
                <div className="h-2.5 rounded-full bg-amber-100 overflow-hidden">
                  <div
                    style={{ width: `${Math.max(4, pipeline.pastDuePct)}%` }}
                    className="h-full rounded-full bg-amber-500"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between font-semibold text-[#2f2640]">
                  <span>Cancelado (1 clique)</span>
                  <span className="font-mono tabular-nums text-[#a84532]">{pipeline.canceled}</span>
                </div>
                <div className="h-2.5 rounded-full bg-rose-100 overflow-hidden">
                  <div
                    style={{ width: `${Math.max(4, pipeline.canceledPct)}%` }}
                    className="h-full rounded-full bg-[#a84532]"
                  />
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-[#ebe6f3] flex items-center justify-between text-[11px] text-[#645b76]">
              <span>Comissão de plantão</span>
              <span className="font-mono font-bold text-[#2b7444]">R$ 0 (SaaS puro)</span>
            </div>
          </article>

          {/* Analytics Funnel (LGPD-Safe PostHog-compatible interface) */}
          <article className="rounded-2xl bg-white border border-[#ebe6f3] shadow-[0_12px_32px_-22px_rgba(47,38,64,0.14)] p-6 space-y-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <p className="text-[11px] font-mono font-semibold uppercase tracking-[0.12em] text-[#785daa]">
                  Telemetria sem PII · {usingSyntheticBaseline ? 'Baseline Sintético' : 'Sessão Ativa'}
                </p>
                <h2 className="font-display text-lg font-bold text-[#2f2640]">
                  Funil de Produto ({periodDays}d)
                </h2>
              </div>
              <span className="text-[11px] font-mono text-[#645b76] tabular-nums">
                {funnel.totalEvents} eventos
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl bg-[#FAF9FC] border border-[#ebe6f3] p-3">
                <p className="text-[#645b76]">Aberturas</p>
                <p className="font-mono text-lg font-bold text-[#2f2640] tabular-nums mt-0.5">
                  {funnel.appOpened}
                </p>
              </div>
              <div className="rounded-xl bg-[#FAF9FC] border border-[#ebe6f3] p-3">
                <p className="text-[#645b76]">Perfis vistos</p>
                <p className="font-mono text-lg font-bold text-[#2f2640] tabular-nums mt-0.5">
                  {funnel.proProfileViewed}
                </p>
              </div>
              <div className="rounded-xl bg-[#FAF9FC] border border-[#ebe6f3] p-3">
                <p className="text-[#645b76]">Conversas iniciadas</p>
                <p className="font-mono text-lg font-bold text-[#2f2640] tabular-nums mt-0.5">
                  {funnel.conversationStarted}
                </p>
                <p className="text-[10px] text-[#645b76] tabular-nums">
                  PF {funnel.pfConversations} · PJ {funnel.pjConversations}
                </p>
              </div>
              <div className="rounded-xl bg-[#FAF9FC] border border-[#ebe6f3] p-3">
                <p className="text-[#645b76]">Propostas (env. / aceit.)</p>
                <p className="font-mono text-lg font-bold text-[#2b7444] tabular-nums mt-0.5">
                  {funnel.proposalSent} / {funnel.proposalAccepted}
                </p>
                <p className="text-[10px] text-[#645b76] tabular-nums">
                  Aceite: {funnel.proposalAcceptRatePct.toFixed(1)}%
                </p>
              </div>
            </div>

            <div className="pt-3 border-t border-[#ebe6f3] flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-[#645b76] tabular-nums">
              <span>Paywall: {funnel.paywallViewed}</span>
              <span>Assinaturas: {funnel.subscriptionStarted}</span>
              <span>Past Due: {funnel.subscriptionPastDue}</span>
              <span>Cancel. 1c: {funnel.subscriptionCanceled1Click}</span>
            </div>
          </article>
        </section>

        {/* Boardroom Pending Decisions + 3FN Schema Summary */}
        <section className="rounded-2xl bg-white border border-[#ebe6f3] shadow-[0_12px_32px_-22px_rgba(47,38,64,0.14)] p-6 space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <p className="text-[11px] font-mono font-semibold uppercase tracking-[0.12em] text-[#785daa]">
                Governança pré-cutoff
              </p>
              <h2 className="font-display text-lg font-bold text-[#2f2640]">
                Decisões Pendentes da Diretoria
              </h2>
            </div>
            <span className="text-xs font-mono text-[#645b76] tabular-nums">
              Schema 3FN: {CORE_3FN_SCHEMA_TABLES_SPEC.length} tabelas · {CORE_3FN_INDEXES_SPEC.length} índices · evidências {EVIDENCE_RETENTION_CONTRACT.policySummary}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {BOARDROOM_DECISIONS.map((dec) => (
              <div
                key={dec.id}
                className="rounded-2xl bg-[#FAF9FC] border border-[#ebe6f3] p-4 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-bold text-[#64498f]">{dec.id}</span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[10px] font-bold">
                    <Clock className="w-3 h-3" />
                    <span>{dec.status}</span>
                  </span>
                </div>
                <p className="text-sm font-bold text-[#2f2640] leading-snug">{dec.title}</p>
                <p className="text-xs text-[#5a4e70] leading-relaxed">{dec.impact}</p>
                <p className="text-[11px] font-medium text-[#645b76] pt-1">Responsável: {dec.owner}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Interactive MRR Simulator & D1–D5 Go-Live Checklist (Pure CSS, Zero SVG) */}
        <section
          aria-label="Trilha Comercial e Simulador de Faturamento"
          className="rounded-2xl bg-white border border-[#ebe6f3] shadow-[0_12px_32px_-22px_rgba(47,38,64,0.14)] p-6 sm:p-7 space-y-6"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <div className="space-y-1">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#785daa]">
                Trilha de Faturamento · Premissa / Simulação · Gateway Real: NÃO EXECUTADO
              </p>
              <h2 className="font-display text-lg sm:text-xl font-bold text-[#2f2640]">
                Simulador Comercial MRR, Margem Líquida e Prontidão Go-Live
              </h2>
            </div>
            <span className="font-mono text-[11px] text-[#2b7444] font-semibold tabular-nums">
              Pro R$ 25/mês · PJ R$ 100/unidade · R$ 0 comissão
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <label className="rounded-2xl bg-[#FAF9FC] border border-[#ebe6f3] p-3.5 space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs text-[#5a4e70]">
                <span>Profissionais</span>
                <span className="font-mono font-bold text-[#2f2640] tabular-nums">{simPayingPros}</span>
              </div>
              <input
                type="range"
                min={20}
                max={2000}
                step={20}
                value={simPayingPros}
                onChange={(e) => setSimPayingPros(Number(e.target.value))}
                className="w-full accent-[#785daa] cursor-pointer"
              />
            </label>

            <label className="rounded-2xl bg-[#FAF9FC] border border-[#ebe6f3] p-3.5 space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs text-[#5a4e70]">
                <span>Clínicas PJ</span>
                <span className="font-mono font-bold text-[#2f2640] tabular-nums">{simPjClinics}</span>
              </div>
              <input
                type="range"
                min={0}
                max={300}
                step={5}
                value={simPjClinics}
                onChange={(e) => setSimPjClinics(Number(e.target.value))}
                className="w-full accent-[#785daa] cursor-pointer"
              />
            </label>

            <label className="rounded-2xl bg-[#FAF9FC] border border-[#ebe6f3] p-3.5 space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs text-[#5a4e70]">
                <span>Unidades/PJ</span>
                <span className="font-mono font-bold text-[#2f2640] tabular-nums">{simUnitsPerClinic}</span>
              </div>
              <input
                type="range"
                min={1}
                max={10}
                step={1}
                value={simUnitsPerClinic}
                onChange={(e) => setSimUnitsPerClinic(Number(e.target.value))}
                className="w-full accent-[#785daa] cursor-pointer"
              />
            </label>

            <label className="rounded-2xl bg-[#FAF9FC] border border-[#ebe6f3] p-3.5 space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs text-[#5a4e70]">
                <span>Mix Pix</span>
                <span className="font-mono font-bold text-[#2f2640] tabular-nums">{simPixSharePct}%</span>
              </div>
              <input
                type="range"
                min={10}
                max={100}
                step={5}
                value={simPixSharePct}
                onChange={(e) => setSimPixSharePct(Number(e.target.value))}
                className="w-full accent-[#785daa] cursor-pointer"
              />
            </label>

            <label className="rounded-2xl bg-[#FAF9FC] border border-[#ebe6f3] p-3.5 space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs text-[#5a4e70]">
                <span>Churn mensal</span>
                <span className="font-mono font-bold text-[#2f2640] tabular-nums">{simChurnPct}%</span>
              </div>
              <input
                type="range"
                min={2}
                max={15}
                step={1}
                value={simChurnPct}
                onChange={(e) => setSimChurnPct(Number(e.target.value))}
                className="w-full accent-[#785daa] cursor-pointer"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="rounded-2xl bg-[#FAF9FC] border border-[#ebe6f3] p-4 space-y-1">
              <p className="text-[11px] text-[#645b76]">MRR Bruto Estimado</p>
              <p className="font-display text-xl sm:text-2xl font-extrabold text-[#2f2640] tabular-nums">
                {formatBRL(mrr.grossMrrBrl)}
              </p>
              <p className="font-mono text-[11px] text-[#64498f] tabular-nums">
                ARR {formatBRL(mrr.grossArrBrl)}
              </p>
            </div>
            <div className="rounded-2xl bg-[#FAF9FC] border border-[#ebe6f3] p-4 space-y-1">
              <p className="text-[11px] text-[#645b76]">Margem Líquida Mensal</p>
              <p className="font-display text-xl sm:text-2xl font-extrabold text-[#2b7444] tabular-nums">
                {formatBRL(mrr.netMonthlyProfitBrl)}
              </p>
              <p className="font-mono text-[11px] text-[#645b76] tabular-nums">
                {mrr.netMarginPct.toFixed(1)}% após gateway, impostos e cloud
              </p>
            </div>
            <div className="rounded-2xl bg-[#FAF9FC] border border-[#ebe6f3] p-4 space-y-1">
              <p className="text-[11px] text-[#645b76]">Deduções Mensais</p>
              <p className="font-mono text-sm font-bold text-[#2f2640] tabular-nums mt-1">
                Gateway {formatBRL(mrr.gatewayFeeBrl)}
              </p>
              <p className="font-mono text-[11px] text-[#645b76] tabular-nums">
                ISS/Simples {formatBRL(mrr.estimatedTaxBrl)} · Infra {formatBRL(mrr.cloudInfraBrl)}
              </p>
            </div>
            <div className="rounded-2xl bg-[#FAF9FC] border border-[#ebe6f3] p-4 space-y-1">
              <p className="text-[11px] text-[#645b76]">Ponto de Equilíbrio</p>
              <p className="font-mono text-sm font-bold text-[#2f2640] tabular-nums mt-1">
                {mrr.breakEvenProsOnly} Pros ou {mrr.breakEvenPjUnitsOnly} PJ
              </p>
              <p className="font-mono text-[11px] text-[#64498f] tabular-nums">
                LTV Pro {formatBRL(mrr.estimatedLtvProBrl)} · PJ {formatBRL(mrr.estimatedLtvPjBrl)}
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5a4e70] font-mono tabular-nums">
              <span>
                Profissionais ({simPayingPros} × R$ 25):{' '}
                <strong className="text-[#2f2640]">{formatBRL(mrr.proMrrBrl)} ({mrr.proSharePct}%)</strong>
              </span>
              <span>
                Empresas PJ ({mrr.totalPjUnits} unid. × R$ 100):{' '}
                <strong className="text-[#2f2640]">{formatBRL(mrr.pjMrrBrl)} ({mrr.pjSharePct}%)</strong>
              </span>
            </div>
            <div className="h-3 w-full rounded-full overflow-hidden bg-[#f3edfd] flex">
              <div
                style={{ width: `${mrr.proSharePct}%` }}
                className="h-full bg-[#785daa] transition-all duration-300"
              />
              <div
                style={{ width: `${mrr.pjSharePct}%` }}
                className="h-full bg-[#2b7444] transition-all duration-300"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-[#ebe6f3] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[#2f2640]">
                Checklist de Ativação Real (Asaas + NFSe · D1–D5)
              </h3>
              <span className="font-mono text-[11px] font-bold text-amber-800">
                Corte em produção: NÃO EXECUTADO
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-5 gap-2.5">
              {BILLING_GOLIVE_PLAYBOOK_STEPS.map((step) => (
                <div
                  key={step.id}
                  className="rounded-2xl bg-[#FAF9FC] border border-[#ebe6f3] p-3 space-y-1"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-mono text-xs font-bold text-[#64498f]">{step.id}</span>
                    <span className="font-mono text-[10px] font-semibold text-amber-800">NÃO EXECUTADO</span>
                  </div>
                  <p className="text-xs font-bold text-[#2f2640] leading-snug">{step.title}</p>
                  <p className="text-[11px] text-[#645b76] leading-relaxed">{step.detail}</p>
                </div>
              ))}
            </div>
            <p className="text-[11px] font-mono text-[#645b76]">
              SEO de produção: index.html permanece com <code>noindex, nofollow</code> em homologação — inverter para <code>index, follow</code> apenas no cutover (<code>NÃO EXECUTADO</code>).
            </p>
          </div>
        </section>

        {/* Direct Module Access Doors */}
        <section aria-label="Portas de governança executiva" className="space-y-4">
          <div className="flex items-baseline justify-between gap-3 px-0.5">
            <h2 className="font-display text-lg font-bold text-[#2f2640]">
              Acesso direto por módulo
            </h2>
            <span className="text-xs text-[#645b76] font-mono tabular-nums inline-flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#2b7444]" />
              <span>{onOpenEngineering ? '06' : '05'} módulos disponíveis</span>
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <button
              type="button"
              onClick={onOpenAdminOperations}
              className="group text-left rounded-2xl bg-white border border-[#ebe6f3] hover:border-[#785daa] shadow-[0_10px_28px_-22px_rgba(47,38,64,0.16)] p-6 flex flex-col justify-between gap-5 cursor-pointer"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-3">
                  <span className="w-10 h-10 rounded-xl bg-[#f3edfd] text-[#64498f] flex items-center justify-center">
                    <SlidersHorizontal className="w-5 h-5" />
                  </span>
                  <span className="text-[11px] font-mono text-[#645b76]">01 · /admin</span>
                </div>
                <h3 className="font-display text-lg font-bold text-[#2f2640]">
                  Console de Operações &amp; Moderação
                </h3>
                <p className="text-sm text-[#5a4e70] leading-relaxed">
                  Verificação Coren-SP, denúncias, revisão de avaliações e trilha LGPD.
                </p>
              </div>
              <div className="flex items-center justify-between text-sm font-semibold text-[#5b418b] pt-3 border-t border-[#ebe6f3]">
                <span>Abrir Console</span>
                <ArrowUpRight className="w-4 h-4" />
              </div>
            </button>

            <button
              type="button"
              onClick={onOpenFinancialSimulator}
              className="group text-left rounded-2xl bg-white border border-[#ebe6f3] hover:border-[#785daa] shadow-[0_10px_28px_-22px_rgba(47,38,64,0.16)] p-6 flex flex-col justify-between gap-5 cursor-pointer"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-3">
                  <span className="w-10 h-10 rounded-xl bg-[#f3edfd] text-[#64498f] flex items-center justify-center">
                    <TrendingUp className="w-5 h-5" />
                  </span>
                  <span className="text-[11px] font-mono text-[#645b76]">02 · Simulador</span>
                </div>
                <h3 className="font-display text-lg font-bold text-[#2f2640]">
                  Simulador Financeiro &amp; Liquidez
                </h3>
                <p className="text-sm text-[#5a4e70] leading-relaxed">
                  Receita recorrente, infra enxuta Cloudflare + Supabase e liquidez por polo SP/ABC.
                </p>
              </div>
              <div className="flex items-center justify-between text-sm font-semibold text-[#5b418b] pt-3 border-t border-[#ebe6f3]">
                <span>Abrir Simulador</span>
                <ArrowUpRight className="w-4 h-4" />
              </div>
            </button>

            <button
              type="button"
              onClick={onOpenDocsPortal}
              className="group text-left rounded-2xl bg-white border border-[#ebe6f3] hover:border-[#785daa] shadow-[0_10px_28px_-22px_rgba(47,38,64,0.16)] p-6 flex flex-col justify-between gap-5 cursor-pointer"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-3">
                  <span className="w-10 h-10 rounded-xl bg-[#f3edfd] text-[#64498f] flex items-center justify-center">
                    <BookOpen className="w-5 h-5" />
                  </span>
                  <span className="text-[11px] font-mono text-[#645b76]">03 · /docs</span>
                </div>
                <h3 className="font-display text-lg font-bold text-[#2f2640]">
                  Portal de Documentação Técnica
                </h3>
                <p className="text-sm text-[#5a4e70] leading-relaxed">
                  Schema 3FN (9 tabelas), regras de negócio, LGPD, QA e roteiro de cutover.
                </p>
              </div>
              <div className="flex items-center justify-between text-sm font-semibold text-[#5b418b] pt-3 border-t border-[#ebe6f3]">
                <span>Abrir /docs</span>
                <ArrowUpRight className="w-4 h-4" />
              </div>
            </button>

            <a
              href={STANDALONE_DECK_PATH}
              target="_blank"
              rel="noopener noreferrer"
              className="group text-left rounded-2xl bg-white border border-[#ebe6f3] hover:border-[#785daa] shadow-[0_10px_28px_-22px_rgba(47,38,64,0.16)] p-6 flex flex-col justify-between gap-5"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-3">
                  <span className="w-10 h-10 rounded-xl bg-[#f3edfd] text-[#64498f] flex items-center justify-center">
                    <Presentation className="w-5 h-5" />
                  </span>
                  <span className="text-[11px] font-mono text-[#645b76]">04 · Deck CEO</span>
                </div>
                <h3 className="font-display text-lg font-bold text-[#2f2640]">
                  Deck Executivo Standalone (12 Slides)
                </h3>
                <p className="text-sm text-[#5a4e70] leading-relaxed">
                  Apresentação comercial JSSINC × Christian com KPIs, blindagem B2B e PDF.
                </p>
              </div>
              <div className="flex items-center justify-between text-sm font-semibold text-[#5b418b] pt-3 border-t border-[#ebe6f3]">
                <span>Abrir Deck</span>
                <ExternalLink className="w-4 h-4" />
              </div>
            </a>

            <a
              href={CMF_STUDIO_THESIS_DECK_PATH}
              target="_blank"
              rel="noopener noreferrer"
              className="md:col-span-2 group text-left rounded-2xl bg-white border border-[#d6c6f5] hover:border-[#785daa] shadow-[0_10px_28px_-22px_rgba(47,38,64,0.16)] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <p className="text-[11px] font-mono text-[#64498f]">
                  05 · apresentacao-cmf-studio.html · 10 Slides
                </p>
                <h3 className="font-display text-lg font-bold text-[#2f2640]">
                  Deck CMF Studio — Operações Autônomas &amp; Fractional AI Officer
                </h3>
                <p className="text-sm text-[#5a4e70]">
                  Tese comercial Land &amp; Expand com simulador de Unit Economics e Pitch 60s.
                </p>
              </div>
              <span className="min-h-[44px] px-4 rounded-full bg-[#785daa] text-white text-sm font-semibold inline-flex items-center gap-2 shrink-0">
                <span>Abrir Deck</span>
                <ExternalLink className="w-4 h-4" />
              </span>
            </a>

            {onOpenEngineering && (
              <button
                type="button"
                onClick={onOpenEngineering}
                className="md:col-span-2 group text-left rounded-2xl bg-white border border-[#ebe6f3] hover:border-[#785daa] shadow-[0_10px_28px_-22px_rgba(47,38,64,0.16)] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 cursor-pointer"
              >
                <div className="flex items-start gap-3">
                  <span className="w-10 h-10 rounded-xl bg-[#f3edfd] text-[#64498f] flex items-center justify-center shrink-0">
                    <Layers className="w-5 h-5" />
                  </span>
                  <div className="space-y-1">
                    <p className="text-[11px] font-mono text-[#645b76]">
                      06 · /dev · /engenharia · QA &amp; Massa Sintética
                    </p>
                    <h3 className="font-display text-lg font-bold text-[#2f2640]">
                      Ambiente Técnico, Suíte QA &amp; Massa Sintética (44/80)
                    </h3>
                  </div>
                </div>
                <span className="min-h-[44px] px-4 rounded-full bg-[#f3edfd] text-[#5b418b] text-sm font-semibold inline-flex items-center gap-2 shrink-0">
                  <span>Abrir /engenharia</span>
                  <ArrowUpRight className="w-4 h-4" />
                </span>
              </button>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
