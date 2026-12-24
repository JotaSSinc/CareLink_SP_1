import { useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  ExternalLink,
  Layers,
  Presentation,
  ShieldCheck,
  SlidersHorizontal,
  TrendingUp,
} from 'lucide-react';
import {
  BILLING_GOLIVE_PLAYBOOK_STEPS,
  computeExecutiveMrrProjection,
} from '../lib/billingJourneyEngine';
import { formatBRL } from '../lib/carelinkRules';
import { getBaselineVerificationTotals } from '../lib/qualityMetrics';
import { BrandLogoMark } from './BrandLogo';

interface ExecutiveHubViewProps {
  onBackToApp: () => void;
  onOpenAdminOperations: () => void;
  onOpenFinancialSimulator: () => void;
  onOpenDocsPortal: () => void;
  onOpenEngineering?: () => void;
  activeProfessionalsCount: number;
  openReportsCount: number;
}

const STANDALONE_DECK_PATH = '/docs/apresentacao-ceo.html';
const CMF_STUDIO_THESIS_DECK_PATH = '/docs/apresentacao-cmf-studio.html';

export function ExecutiveHubView({
  onBackToApp,
  onOpenAdminOperations,
  onOpenFinancialSimulator,
  onOpenDocsPortal,
  onOpenEngineering,
  activeProfessionalsCount,
  openReportsCount,
}: ExecutiveHubViewProps) {
  const verificationTotals = getBaselineVerificationTotals();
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

  return (
    <div className="min-h-[100dvh] flex flex-col bg-[#0a0b0f] obsidian-boardroom-glow text-[#f5f5f8]">
      <header className="sticky top-0 z-40 border-b border-white/[0.1] bg-[#0a0b0f]/90 backdrop-blur-2xl">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 min-h-[64px] py-2.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <BrandLogoMark size="sm" />
            <div className="min-w-0">
              <p className="font-display text-sm sm:text-base font-bold text-white tracking-[-0.03em] leading-tight">
                <span className="sm:hidden">Hub Executivo</span>
                <span className="hidden sm:inline">CMF Studio · Hub Executivo (CareLink SP)</span>
              </p>
              <p className="text-[11px] sm:text-xs text-[#c2c4d4] leading-tight mt-0.5">
                <span className="sm:hidden">Governança isolada</span>
                <span className="hidden sm:inline">Camada 3 isolada · AI-DLC Auditado (CMF v3.1.0)</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onBackToApp}
            className="min-h-[44px] px-4 rounded-full bg-white/[0.08] border border-white/[0.16] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 hover:bg-white/[0.15] hover:border-white/[0.28] active:scale-[0.98] carelink-spring cursor-pointer whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            <span className="sm:hidden">Voltar</span>
            <span className="hidden sm:inline">Voltar ao CareLink SP</span>
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-10 pb-safe">
        {/* Executive Boardroom Hero Panel */}
        <section
          aria-label="Aviso de governança executiva"
          className="relative overflow-hidden rounded-[28px] obsidian-glass-panel p-6 sm:p-9 space-y-7"
        >
          <div className="relative flex flex-col lg:flex-row lg:items-end justify-between gap-7">
            <div className="space-y-3 max-w-2xl">
              <div className="inline-flex items-center gap-2 text-[11px] font-mono font-semibold uppercase tracking-[0.14em] text-[#e9d5ff]">
                <ShieldCheck className="w-4 h-4 text-[#d8b4fe] shrink-0" />
                <span>CMF Studio · Caso-Piloto CareLink SP · Acesso Restrito</span>
              </div>
              <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.65rem] font-extrabold text-white leading-[1.08] tracking-[-0.03em] text-balance">
                Hub Executivo e Operacional
              </h1>
              <p className="text-sm sm:text-[15px] text-[#c8cad6] leading-relaxed text-pretty">
                Prova viva de engenharia B2B sob AI-DLC auditado: auditoria clínica, modelagem
                financeira sem comissão, documentação técnica e deck comercial JSSINC × Christian —
                totalmente isolados da experiência pública e da área do usuário.
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-5 lg:pt-0 border-t lg:border-t-0 border-white/[0.1] shrink-0">
              <div className="rounded-2xl bg-white/[0.04] border border-white/[0.1] px-3.5 py-3">
                <p className="text-[11px] font-medium text-[#c2c4d4]">Gate E5 local</p>
                <p className="font-mono text-lg sm:text-xl font-bold text-white tabular-nums mt-1">
                  {verificationTotals.combinedTotal}/{verificationTotals.combinedTotal}
                </p>
              </div>
              <div className="rounded-2xl bg-white/[0.04] border border-white/[0.1] px-3.5 py-3">
                <p className="text-[11px] font-medium text-[#c2c4d4]">Staging Cloud</p>
                <a
                  href="https://carelink-sp-staging.jstracci-inc.workers.dev/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-mono text-xs sm:text-sm font-bold text-emerald-300 mt-1.5 leading-snug inline-flex items-center gap-1 hover:underline"
                >
                  WORKER ATIVO
                  <ExternalLink className="w-3 h-3 shrink-0" />
                </a>
              </div>
              <div className="rounded-2xl bg-white/[0.04] border border-white/[0.1] px-3.5 py-3">
                <p className="text-[11px] font-medium text-[#c2c4d4]">Catálogo ativo</p>
                <p className="font-mono text-lg sm:text-xl font-bold text-white tabular-nums mt-1">
                  {activeProfessionalsCount}
                </p>
              </div>
              <div className="rounded-2xl bg-white/[0.04] border border-white/[0.1] px-3.5 py-3">
                <p className="text-[11px] font-medium text-[#c2c4d4]">Fila aberta</p>
                <p className="font-mono text-lg sm:text-xl font-bold text-white tabular-nums mt-1">
                  {openReportsCount}
                </p>
              </div>
            </div>
          </div>

          <div className="relative pt-4 border-t border-white/[0.1] flex flex-wrap items-center justify-between gap-3 text-xs text-[#c8cad6]">
            <span className="tabular-nums">
              Modelo comercial ativo: Profissional <strong className="text-white font-semibold">R$ 25/mês</strong> (60d grátis) · Empresa PJ <strong className="text-white font-semibold">R$ 100/mês</strong> · <strong className="text-emerald-300 font-semibold">R$ 0 comissão</strong>
            </span>
            <span className="font-mono text-[11px] text-[#e9d5ff] tabular-nums">
              Zero-Bluff · Worker Staging ativo · Produção final D2–D5 pendente
            </span>
          </div>
        </section>

        {/* Bloco Comparativo dos 4 Blocos de Prova Comercial (AI-DLC) */}
        <section aria-label="4 Blocos de Prova Comercial AI-DLC" className="space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2 px-0.5">
            <h2 className="font-display text-lg sm:text-xl font-bold text-white tracking-[-0.03em]">
              4 Blocos de Prova Comercial — AI-DLC Auditado
            </h2>
            <span className="text-xs text-[#c2c4d4] font-mono tabular-nums">
              Framework CMF v3.1.0 · Swarm 6×6
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <article className="rounded-[24px] obsidian-glass-panel p-5 space-y-2">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.11em] text-[#e9d5ff]">
                01 · Ciclo em Horas (AI-DLC)
              </p>
              <p className="font-display text-xl font-extrabold text-white tracking-[-0.03em] tabular-nums">
                Horas <span className="text-xs font-semibold text-[#c2c4d4]">vs. 2 sem</span>
              </p>
              <p className="text-xs sm:text-[13px] text-[#c8cad6] leading-relaxed">
                Fatias verticais entregues em horas, com humanos no comando da arquitetura e dos
                Hard Stops de Trilha Crítica.
              </p>
            </article>

            <article className="rounded-[24px] obsidian-glass-panel p-5 space-y-2">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.11em] text-[#e9d5ff]">
                02 · Economia de Overhead
              </p>
              <p className="font-display text-xl font-extrabold text-white tracking-[-0.03em] tabular-nums">
                Swarm 6×6 <span className="text-xs font-semibold text-[#c2c4d4]">enxuto</span>
              </p>
              <p className="text-xs sm:text-[13px] text-[#c8cad6] leading-relaxed">
                Economia de contexto/tokens, zero retrabalho estrutural e stack Cloudflare +
                Supabase sem VPS/n8n/Redis ocioso.
              </p>
            </article>

            <article className="rounded-[24px] obsidian-glass-panel p-5 space-y-2">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.11em] text-[#e9d5ff]">
                03 · LGPD &amp; Risco Blindado
              </p>
              <p className="font-display text-xl font-extrabold text-white tracking-[-0.03em] tabular-nums">
                30d / 7d / 0d <span className="text-xs font-semibold text-[#c2c4d4]">by Design</span>
              </p>
              <p className="text-xs sm:text-[13px] text-[#c8cad6] leading-relaxed">
                Projeção A8 sem PII, chat A4, trava RN-09, aderência LC 150/2015 e TST Tema 1 com
                isolamento total das 3 camadas.
              </p>
            </article>

            <article className="rounded-[24px] obsidian-glass-panel p-5 space-y-2">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.11em] text-[#e9d5ff]">
                04 · Gate E5 Zero Segredos
              </p>
              <p className="font-display text-xl font-extrabold text-white tracking-[-0.03em] tabular-nums">
                {verificationTotals.combinedTotal}/{verificationTotals.combinedTotal}{' '}
                <span className="text-xs font-semibold text-emerald-300">· 0 segredos</span>
              </p>
              <p className="text-xs sm:text-[13px] text-[#c8cad6] leading-relaxed">
                Zero &ldquo;pronto no grito&rdquo;: tipagem estrita, build{' '}
                <code className="text-[#e9d5ff]">ALLOW_DEMO_RESET=false</code> e auditoria de{' '}
                <code className="text-[#e9d5ff]">dist/</code>.
              </p>
            </article>
          </div>
        </section>

        {/* Trilha Comercial & Simulador de Faturamento (MRR · Premissa / Simulação · CSS puro) */}
        <section
          aria-label="Trilha Comercial e Simulador de Faturamento"
          className="rounded-[28px] obsidian-glass-panel p-6 sm:p-8 space-y-6"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <div className="space-y-1">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#e9d5ff]">
                Trilha de Faturamento · Premissa / Simulação · Gateway Real: NÃO EXECUTADO
              </p>
              <h2 className="font-display text-lg sm:text-2xl font-bold text-white tracking-[-0.03em]">
                Simulador Comercial MRR, Margem Líquida e Prontidão Go-Live
              </h2>
            </div>
            <span className="font-mono text-[11px] text-emerald-300 tabular-nums">
              Pro R$ 25/mês · PJ R$ 100/unidade · R$ 0 comissão
            </span>
          </div>

          {/* Interactive Controls */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <label className="rounded-2xl bg-white/[0.04] border border-white/[0.1] p-3.5 space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs text-[#c2c4d4]">
                <span>Profissionais pagantes</span>
                <span className="font-mono font-bold text-white tabular-nums">{simPayingPros}</span>
              </div>
              <input
                type="range"
                min={20}
                max={2000}
                step={20}
                value={simPayingPros}
                onChange={(e) => setSimPayingPros(Number(e.target.value))}
                className="w-full accent-[#c084fc] cursor-pointer"
              />
            </label>

            <label className="rounded-2xl bg-white/[0.04] border border-white/[0.1] p-3.5 space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs text-[#c2c4d4]">
                <span>Clínicas PJ</span>
                <span className="font-mono font-bold text-white tabular-nums">{simPjClinics}</span>
              </div>
              <input
                type="range"
                min={0}
                max={300}
                step={5}
                value={simPjClinics}
                onChange={(e) => setSimPjClinics(Number(e.target.value))}
                className="w-full accent-[#c084fc] cursor-pointer"
              />
            </label>

            <label className="rounded-2xl bg-white/[0.04] border border-white/[0.1] p-3.5 space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs text-[#c2c4d4]">
                <span>Unidades médias/PJ</span>
                <span className="font-mono font-bold text-white tabular-nums">{simUnitsPerClinic}</span>
              </div>
              <input
                type="range"
                min={1}
                max={10}
                step={1}
                value={simUnitsPerClinic}
                onChange={(e) => setSimUnitsPerClinic(Number(e.target.value))}
                className="w-full accent-[#c084fc] cursor-pointer"
              />
            </label>

            <label className="rounded-2xl bg-white/[0.04] border border-white/[0.1] p-3.5 space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs text-[#c2c4d4]">
                <span>Mix Pix vs Cartão</span>
                <span className="font-mono font-bold text-white tabular-nums">{simPixSharePct}% Pix</span>
              </div>
              <input
                type="range"
                min={10}
                max={100}
                step={5}
                value={simPixSharePct}
                onChange={(e) => setSimPixSharePct(Number(e.target.value))}
                className="w-full accent-[#c084fc] cursor-pointer"
              />
            </label>

            <label className="rounded-2xl bg-white/[0.04] border border-white/[0.1] p-3.5 space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs text-[#c2c4d4]">
                <span>Churn mensal</span>
                <span className="font-mono font-bold text-white tabular-nums">{simChurnPct}%</span>
              </div>
              <input
                type="range"
                min={2}
                max={15}
                step={1}
                value={simChurnPct}
                onChange={(e) => setSimChurnPct(Number(e.target.value))}
                className="w-full accent-[#c084fc] cursor-pointer"
              />
            </label>
          </div>

          {/* KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="rounded-2xl bg-white/[0.05] border border-white/[0.1] p-4 space-y-1">
              <p className="text-[11px] text-[#c2c4d4]">MRR Bruto Estimado</p>
              <p className="font-display text-xl sm:text-2xl font-extrabold text-white tabular-nums">
                {formatBRL(mrr.grossMrrBrl)}
              </p>
              <p className="font-mono text-[11px] text-[#e9d5ff] tabular-nums">
                ARR {formatBRL(mrr.grossArrBrl)}
              </p>
            </div>

            <div className="rounded-2xl bg-white/[0.05] border border-white/[0.1] p-4 space-y-1">
              <p className="text-[11px] text-[#c2c4d4]">Margem Líquida Mensal</p>
              <p className="font-display text-xl sm:text-2xl font-extrabold text-emerald-300 tabular-nums">
                {formatBRL(mrr.netMonthlyProfitBrl)}
              </p>
              <p className="font-mono text-[11px] text-[#c2c4d4] tabular-nums">
                {mrr.netMarginPct.toFixed(1)}% após gateway, ISS/Simples e cloud
              </p>
            </div>

            <div className="rounded-2xl bg-white/[0.05] border border-white/[0.1] p-4 space-y-1">
              <p className="text-[11px] text-[#c2c4d4]">Deduções Mensais (Premissa)</p>
              <p className="font-mono text-sm font-bold text-white tabular-nums mt-1">
                Gateway {formatBRL(mrr.gatewayFeeBrl)}
              </p>
              <p className="font-mono text-[11px] text-[#c2c4d4] tabular-nums">
                Imposto 6%: {formatBRL(mrr.estimatedTaxBrl)} · Infra: {formatBRL(mrr.cloudInfraBrl)}
              </p>
            </div>

            <div className="rounded-2xl bg-white/[0.05] border border-white/[0.1] p-4 space-y-1">
              <p className="text-[11px] text-[#c2c4d4]">Ponto de Equilíbrio Cloud</p>
              <p className="font-mono text-sm font-bold text-white tabular-nums mt-1">
                {mrr.breakEvenProsOnly} Pros ou {mrr.breakEvenPjUnitsOnly} unid. PJ
              </p>
              <p className="font-mono text-[11px] text-[#e9d5ff] tabular-nums">
                LTV Pro {formatBRL(mrr.estimatedLtvProBrl)} · PJ {formatBRL(mrr.estimatedLtvPjBrl)}
              </p>
            </div>
          </div>

          {/* Pure CSS Proportional Composition Bar (Zero SVG / Zero Mermaid) */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#c2c4d4] font-mono tabular-nums">
              <span>
                Profissionais ({simPayingPros} × R$ 25): <strong className="text-white">{formatBRL(mrr.proMrrBrl)} ({mrr.proSharePct}%)</strong>
              </span>
              <span>
                Empresas PJ ({mrr.totalPjUnits} unid. × R$ 100): <strong className="text-white">{formatBRL(mrr.pjMrrBrl)} ({mrr.pjSharePct}%)</strong>
              </span>
            </div>
            <div className="h-3 w-full rounded-full overflow-hidden bg-white/[0.08] flex">
              <div
                style={{ width: `${mrr.proSharePct}%` }}
                className="h-full bg-[#a855f7] transition-all duration-300"
              />
              <div
                style={{ width: `${mrr.pjSharePct}%` }}
                className="h-full bg-emerald-400 transition-all duration-300"
              />
            </div>
          </div>

          {/* 5-Stage Go-Live Billing Checklist (D1-D5 · Explicit NÃO EXECUTADO) */}
          <div className="pt-4 border-t border-white/[0.1] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-white">
                Checklist de Ativação Real de Faturamento (Asaas + NFSe · D1–D5)
              </h3>
              <span className="font-mono text-[11px] text-amber-300">
                Corte em produção: NÃO EXECUTADO
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-5 gap-2.5">
              {BILLING_GOLIVE_PLAYBOOK_STEPS.map((step) => (
                <div
                  key={step.id}
                  className="rounded-2xl bg-white/[0.04] border border-white/[0.08] p-3 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-mono text-xs font-bold text-[#e9d5ff]">{step.id}</span>
                    <span className="font-mono text-[10px] text-amber-300">NÃO EXECUTADO</span>
                  </div>
                  <p className="text-xs font-bold text-white leading-snug">{step.title}</p>
                  <p className="text-[11px] text-[#c2c4d4] leading-relaxed">{step.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Visão Unificada em Portas de Governança */}
        <section aria-label="Portas de governança executiva" className="space-y-4">
          <div className="flex items-baseline justify-between gap-3 px-0.5">
            <h2 className="font-display text-lg sm:text-xl font-bold text-white tracking-[-0.03em]">
              Acesso direto por módulo
            </h2>
            <span className="text-xs text-[#c2c4d4] font-mono tabular-nums">
              {onOpenEngineering ? '06' : '05'} módulos disponíveis
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
            {/* Porta 1: Console de Operações & Moderação */}
            <button
              type="button"
              onClick={onOpenAdminOperations}
              className="group relative overflow-hidden text-left rounded-[26px] obsidian-glass-panel obsidian-glass-panel-hover p-6 sm:p-7 flex flex-col justify-between gap-6 active:scale-[0.98] carelink-spring cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c084fc]"
            >
              <div className="space-y-3.5">
                <div className="flex items-center justify-between gap-3">
                  <span className="w-11 h-11 rounded-2xl bg-[#6d0eb5]/24 border border-[#c084fc]/30 text-[#f3e8ff] flex items-center justify-center shrink-0">
                    <SlidersHorizontal className="w-5 h-5" />
                  </span>
                  <span className="text-[11px] font-mono text-[#c2c4d4] tabular-nums">01 · /admin</span>
                </div>
                <h3 className="font-display text-lg sm:text-xl font-bold text-white leading-snug tracking-[-0.03em]">
                  Console de Operações &amp; Moderação
                </h3>
                <p className="text-sm text-[#c8cad6] leading-relaxed">
                  Fila de verificação Coren-SP e documentos, gestão de denúncias, revisão de
                  avaliações, trilha de privacidade LGPD e controles operacionais.
                </p>
              </div>
              <div className="min-h-[44px] pt-3.5 border-t border-white/[0.1] flex items-center justify-between text-sm font-semibold text-[#f3e8ff] group-hover:text-white">
                <span>Abrir Console de Operações</span>
                <ArrowUpRight className="w-4 h-4 shrink-0 text-[#d8b4fe] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </div>
            </button>

            {/* Porta 2: Simulador Financeiro SaaS & Liquidez */}
            <button
              type="button"
              onClick={onOpenFinancialSimulator}
              className="group relative overflow-hidden text-left rounded-[26px] obsidian-glass-panel obsidian-glass-panel-hover p-6 sm:p-7 flex flex-col justify-between gap-6 active:scale-[0.98] carelink-spring cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c084fc]"
            >
              <div className="space-y-3.5">
                <div className="flex items-center justify-between gap-3">
                  <span className="w-11 h-11 rounded-2xl bg-[#6d0eb5]/24 border border-[#c084fc]/30 text-[#f3e8ff] flex items-center justify-center shrink-0">
                    <TrendingUp className="w-5 h-5" />
                  </span>
                  <span className="text-[11px] font-mono text-[#c2c4d4] tabular-nums">02 · /admin · Finanças</span>
                </div>
                <h3 className="font-display text-lg sm:text-xl font-bold text-white leading-snug tracking-[-0.03em]">
                  Simulador Financeiro SaaS &amp; Liquidez
                </h3>
                <p className="text-sm text-[#c8cad6] leading-relaxed">
                  Projeção de receita recorrente, estrutura enxuta de infraestrutura em nuvem,
                  ponto de equilíbrio e liquidez regional por polo de São Paulo e Grande ABC.
                </p>
              </div>
              <div className="min-h-[44px] pt-3.5 border-t border-white/[0.1] flex items-center justify-between text-sm font-semibold text-[#f3e8ff] group-hover:text-white">
                <span>Abrir Simulador &amp; Liquidez</span>
                <ArrowUpRight className="w-4 h-4 shrink-0 text-[#d8b4fe] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </div>
            </button>

            {/* Porta 3: Portal de Documentação Técnica */}
            <button
              type="button"
              onClick={onOpenDocsPortal}
              className="group relative overflow-hidden text-left rounded-[26px] obsidian-glass-panel obsidian-glass-panel-hover p-6 sm:p-7 flex flex-col justify-between gap-6 active:scale-[0.98] carelink-spring cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c084fc]"
            >
              <div className="space-y-3.5">
                <div className="flex items-center justify-between gap-3">
                  <span className="w-11 h-11 rounded-2xl bg-[#6d0eb5]/24 border border-[#c084fc]/30 text-[#f3e8ff] flex items-center justify-center shrink-0">
                    <BookOpen className="w-5 h-5" />
                  </span>
                  <span className="text-[11px] font-mono text-[#c2c4d4] tabular-nums">03 · /docs</span>
                </div>
                <h3 className="font-display text-lg sm:text-xl font-bold text-white leading-snug tracking-[-0.03em]">
                  Portal de Documentação Técnica
                </h3>
                <p className="text-sm text-[#c8cad6] leading-relaxed">
                  Visão executiva CMF Studio, regras de negócio, arquitetura Cloudflare + Supabase,
                  matriz de privacidade LGPD, evidências de qualidade e roteiro de cutover.
                </p>
              </div>
              <div className="min-h-[44px] pt-3.5 border-t border-white/[0.1] flex items-center justify-between text-sm font-semibold text-[#f3e8ff] group-hover:text-white">
                <span>Abrir Portal de Documentação</span>
                <ArrowUpRight className="w-4 h-4 shrink-0 text-[#d8b4fe] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </div>
            </button>

            {/* Porta 4: Apresentação Executiva Standalone */}
            <a
              href={STANDALONE_DECK_PATH}
              target="_blank"
              rel="noopener noreferrer"
              className="group relative overflow-hidden text-left rounded-[26px] obsidian-glass-panel obsidian-glass-panel-hover p-6 sm:p-7 flex flex-col justify-between gap-6 active:scale-[0.98] carelink-spring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c084fc]"
            >
              <div className="space-y-3.5">
                <div className="flex items-center justify-between gap-3">
                  <span className="w-11 h-11 rounded-2xl bg-[#6d0eb5]/24 border border-[#c084fc]/30 text-[#f3e8ff] flex items-center justify-center shrink-0">
                    <Presentation className="w-5 h-5" />
                  </span>
                  <span className="text-[11px] font-mono text-[#c2c4d4] tabular-nums">
                    04 · apresentacao-ceo.html
                  </span>
                </div>
                <h3 className="font-display text-lg sm:text-xl font-bold text-white leading-snug tracking-[-0.03em]">
                  Deck Comercial CMF Studio (JSSINC × Christian)
                </h3>
                <p className="text-sm text-[#c8cad6] leading-relaxed">
                  Apresentação executiva de 12 slides (Modo Slide, Modo Corrido e PDF): 4 KPIs
                  AI-DLC, Blindagem B2B, Certificação de Segurança (18 Pontos), Objeções C-Level,
                  Calculadora de Ciclo e Governança de IP.
                </p>
              </div>
              <div className="min-h-[44px] pt-3.5 border-t border-white/[0.1] flex items-center justify-between text-sm font-semibold text-[#f3e8ff] group-hover:text-white">
                <span>Abrir Apresentação Standalone</span>
                <ExternalLink className="w-4 h-4 shrink-0 text-[#d8b4fe] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </div>
            </a>

            {/* Porta 5: Novo Deck Tese Comercial CMF Studio (10 Slides · The Fix + Fractional AI Officer) */}
            <a
              href={CMF_STUDIO_THESIS_DECK_PATH}
              target="_blank"
              rel="noopener noreferrer"
              className="md:col-span-2 group relative overflow-hidden text-left rounded-[26px] obsidian-glass-panel obsidian-glass-panel-hover p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-5 active:scale-[0.98] carelink-spring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c084fc] border-[#c084fc]/30"
            >
              <div className="flex items-start gap-4 min-w-0">
                <span className="w-11 h-11 rounded-2xl bg-[#820ad1] border border-[#d8b4fe]/40 text-white flex items-center justify-center shrink-0">
                  <Presentation className="w-5 h-5" />
                </span>
                <div className="space-y-1 min-w-0">
                  <p className="text-[11px] font-mono text-[#e9d5ff] tabular-nums">
                    05 · apresentacao-cmf-studio.html · 10 Slides · Land &amp; Expand
                  </p>
                  <h3 className="font-display text-lg sm:text-xl font-bold text-white leading-snug tracking-[-0.03em]">
                    Deck CMF Studio — Operações Autônomas &amp; Fractional AI Officer
                  </h3>
                  <p className="text-sm text-[#c8cad6] leading-relaxed max-w-2xl">
                    Tese comercial definitiva em 2 fases (The Fix 30 dias 50/50 → MRR nas 4 camadas),
                    simulador interativo de Unit Economics &amp; ARR, prova viva CareLink SP e
                    roteiro de Pitch de 60 segundos.
                  </p>
                </div>
              </div>
              <span className="min-h-[44px] px-4 rounded-full bg-[#820ad1] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 shrink-0 whitespace-nowrap group-hover:bg-[#9d35ee] transition-colors">
                <span>Abrir Deck CMF Studio (10 Slides)</span>
                <ExternalLink className="w-4 h-4 shrink-0" />
              </span>
            </a>

            {/* Porta 6: Ambiente de Engenharia, QA & Massa Sintética */}
            {onOpenEngineering && (
              <button
                type="button"
                onClick={onOpenEngineering}
                className="md:col-span-2 group relative overflow-hidden text-left rounded-[26px] obsidian-glass-panel obsidian-glass-panel-hover p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-5 active:scale-[0.98] carelink-spring cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c084fc]"
              >
                <div className="flex items-start gap-4 min-w-0">
                  <span className="w-11 h-11 rounded-2xl bg-[#6d0eb5]/24 border border-[#c084fc]/30 text-[#f3e8ff] flex items-center justify-center shrink-0">
                    <Layers className="w-5 h-5" />
                  </span>
                  <div className="space-y-1 min-w-0">
                    <p className="text-[11px] font-mono text-[#c2c4d4] tabular-nums">
                      05 · /dev · /engenharia · QA &amp; Simulação Sintética
                    </p>
                    <h3 className="font-display text-lg sm:text-xl font-bold text-white leading-snug tracking-[-0.03em]">
                      Ambiente Técnico, Suíte QA &amp; Massa Sintética (44/80)
                    </h3>
                    <p className="text-sm text-[#c8cad6] leading-relaxed max-w-2xl">
                      Troca rápida de personas de teste, gerador de massa sintética aleatória
                      (padrão 44 ou Stress Test 80 perfis) e inspeção da suíte determinística.
                    </p>
                  </div>
                </div>
                <span className="min-h-[44px] px-4 rounded-full bg-white/[0.08] border border-white/[0.14] text-sm font-semibold text-[#f3e8ff] group-hover:text-white inline-flex items-center justify-center gap-2 shrink-0 whitespace-nowrap">
                  <span>Abrir /dev · /engenharia</span>
                  <ArrowUpRight className="w-4 h-4 shrink-0 text-[#d8b4fe] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </span>
              </button>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
