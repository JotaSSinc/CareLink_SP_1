import { useMemo } from 'react';
import { buildExecutiveDashboardCharts } from '../lib/qualityMetrics';
import type { QaTestCase } from '../lib/qaSuite';
import type { ProfessionalProfile, PublicProfessionalCard } from '../types/carelink';

export interface ExecutiveChartsSectionProps {
  professionals: ReadonlyArray<ProfessionalProfile | PublicProfessionalCard>;
  qaResults: readonly QaTestCase[];
  pjAssinaturaAtiva?: boolean;
  title?: string;
  subtitle?: string;
}

export function ExecutiveChartsSection({
  professionals,
  qaResults,
  pjAssinaturaAtiva = true,
  title = 'Painel Executivo de Saúde, Liquidez & Cobertura',
  subtitle = 'Fonte única calculada ao vivo sobre os testes do repositório e o radar regional SP + Grande ABC.',
}: ExecutiveChartsSectionProps) {
  const charts = useMemo(
    () =>
      buildExecutiveDashboardCharts({
        professionals,
        qaResults,
        pjAssinaturaAtiva,
      }),
    [professionals, qaResults, pjAssinaturaAtiva]
  );

  const {
    metrics,
    maturityMilestones,
    pillarHealth,
    spRadarLiquidity,
    syntheticAccountMix,
  } = charts;

  return (
    <section
      aria-label="Gráficos executivos CareLink SP"
      className="space-y-4 sm:space-y-5"
    >
      <div className="bg-white carelink-surface rounded-[28px] p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 border border-black/[0.06]">
        <div className="space-y-1">
          <p className="font-mono text-[11px] font-semibold text-[#820ad1] uppercase tracking-[0.04em]">
            Visão Executiva Unificada · Zero Divergência
          </p>
          <h2 className="font-display text-lg sm:text-xl font-extrabold text-[#0d0d12] tracking-tight">
            {title}
          </h2>
          <p className="text-xs sm:text-sm text-[#5e5e66] leading-relaxed">
            {subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="rounded-2xl border border-[#bbf7d0] bg-[#ecfdf3] px-3.5 py-2 text-xs text-[#14532d] tabular-nums">
            <span className="font-mono font-bold">
              {metrics.combinedPassed}/{metrics.combinedTotal}
            </span>{' '}
            · {metrics.qaPassed} QA + {metrics.cloudOpsPassed} CloudOps ·{' '}
            <strong className="font-mono">FAIL={metrics.combinedFailed}</strong>
          </div>
          <div className="rounded-2xl border border-[#fde68a] bg-[#fffbeb] px-3.5 py-2 text-xs font-semibold text-[#92400e]">
            D1–D5: Nuvem pendente · NÃO EXECUTADO
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
        {/* Gráfico 1: Evolução da Maturidade de Engenharia */}
        <article className="bg-white carelink-surface rounded-[28px] border border-black/[0.06] p-5 sm:p-6 flex flex-col justify-between gap-5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="font-mono text-[11px] font-semibold text-[#820ad1]">
                01 · EVOLUÇÃO DE QUALIDADE
              </p>
              <h3 className="font-display text-base sm:text-lg font-bold text-[#0d0d12] mt-0.5">
                Maturidade da Engenharia (Fatias 17–37)
              </h3>
              <p className="text-xs text-[#5e5e66] mt-0.5">
                Crescimento contínuo das asserções determinísticas locais sem falhas.
              </p>
            </div>
            <span className="rounded-full bg-[#f6eefc] border border-[#d9b8f1] px-2.5 py-1 font-mono text-[11px] font-bold text-[#6807aa] tabular-nums whitespace-nowrap">
              {metrics.combinedPassed}/{metrics.combinedTotal} atual
            </span>
          </div>

          <div
            role="img"
            aria-label={`Evolução da maturidade de engenharia: ${maturityMilestones
              .map((m) => `${m.label} com ${m.testsCount} testes`)
              .join(', ')}`}
            className="rounded-2xl bg-[#f7f7f9] border border-black/[0.05] px-3 sm:px-4 pt-5 pb-4 overflow-x-auto carelink-slim-scroll"
          >
            <div className="min-w-[540px]">
              <div className="flex items-end justify-between gap-1.5 sm:gap-2 h-44 border-b border-black/[0.1] pb-2">
                {maturityMilestones.map((bar) => (
                  <div
                    key={bar.id}
                    className="flex-1 min-w-[42px] flex flex-col items-center justify-end h-full gap-1.5"
                  >
                    <span
                      className={`font-mono text-[10.5px] font-bold tabular-nums ${
                        bar.isCurrent ? 'text-[#820ad1]' : 'text-[#0d0d12]'
                      }`}
                    >
                      {bar.testsCount}
                    </span>
                    <div className="w-full max-w-[34px] flex-1 flex items-end justify-center">
                      <div
                        className={`w-full rounded-t-xl transition-all ${
                          bar.isCurrent
                            ? 'bg-[#820ad1] shadow-[0_6px_16px_rgba(130,10,209,0.24)]'
                            : 'bg-[#0d0d12]/80'
                        }`}
                        style={{ height: `${bar.heightPct}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
              <div className="flex items-start justify-between gap-1.5 sm:gap-2 pt-2.5 text-center">
                {maturityMilestones.map((bar) => (
                  <div key={`${bar.id}-label`} className="flex-1 min-w-[42px]">
                    <p
                      className={`font-mono text-[10px] font-bold leading-tight break-words ${
                        bar.isCurrent ? 'text-[#820ad1]' : 'text-[#0d0d12]'
                      }`}
                    >
                      {bar.label}
                    </p>
                    <p className="text-[9.5px] leading-tight text-[#5e5e66] break-words mt-0.5">
                      {bar.shortNote}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <p className="text-[11px] text-[#5e5e66] leading-relaxed tabular-nums">
            Unificação total: <strong>{metrics.qaPassed}</strong> regras de domínio/UX (qaSuite) +{' '}
            <strong>{metrics.cloudOpsPassed}</strong> validações Edge/BFF/Web Crypto (cloudOps).
          </p>
        </article>

        {/* Gráfico 2: Saúde por Pilar de Qualidade + D1-D5 Explícito */}
        <article className="bg-white carelink-surface rounded-[28px] border border-black/[0.06] p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-mono text-[11px] font-semibold text-[#820ad1]">
                02 · SAÚDE POR PILAR
              </p>
              <h3 className="font-display text-base sm:text-lg font-bold text-[#0d0d12] mt-0.5">
                Cobertura Clínica, LGPD, Edge &amp; Go-Live
              </h3>
              <p className="text-xs text-[#5e5e66] mt-0.5">
                Separando claramente código validado offline vs. etapas externas de nuvem.
              </p>
            </div>

            <div
              role="img"
              aria-label={`Saúde geral dos 4 pilares locais: ${pillarHealth.overallPct}%`}
              className="relative h-20 w-20 shrink-0 rounded-full flex items-center justify-center"
              style={{ background: pillarHealth.conicGradientCss }}
            >
              <div className="h-[58px] w-[58px] rounded-full bg-white flex flex-col items-center justify-center shadow-inner">
                <span className="font-mono text-sm font-extrabold text-[#0d0d12] tabular-nums leading-none">
                  {pillarHealth.overallPct}%
                </span>
                <span className="text-[9px] font-semibold text-[#15803d] mt-0.5">
                  Local OK
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-2.5">
            {pillarHealth.pillars.map((pillar) => (
              <div
                key={pillar.id}
                className={`rounded-2xl border p-3 space-y-1.5 ${
                  pillar.isPendingCloud
                    ? 'border-[#fde68a] bg-[#fffbeb]/70'
                    : 'border-black/[0.05] bg-[#f7f7f9]'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-1.5 text-xs">
                  <span className="font-semibold text-[#0d0d12]">{pillar.label}</span>
                  <span
                    className={`font-mono text-[10.5px] font-bold px-2 py-0.5 rounded-full tabular-nums ${
                      pillar.isPendingCloud
                        ? 'bg-[#fef3c7] text-[#92400e]'
                        : 'bg-white text-[#0d0d12] border border-black/[0.06]'
                    }`}
                  >
                    {pillar.statusBadge}
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-black/[0.08]">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${pillar.scorePct}%`,
                      backgroundColor: pillar.color,
                    }}
                  />
                </div>
                <p className="text-[11px] text-[#5e5e66] leading-snug">{pillar.detail}</p>
              </div>
            ))}
          </div>
        </article>

        {/* Gráfico 3: Radar Gráfico de Liquidez SP & Grande ABC (10 polos) */}
        <article className="bg-white carelink-surface rounded-[28px] border border-black/[0.06] p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="font-mono text-[11px] font-semibold text-[#820ad1]">
                03 · LIQUIDEZ REGIONAL (10 POLOS)
              </p>
              <h3 className="font-display text-base sm:text-lg font-bold text-[#0d0d12] mt-0.5">
                Radar São Paulo &amp; Grande ABC
              </h3>
              <p className="text-xs text-[#5e5e66] mt-0.5">
                Disponibilidade principal em tempo real e polos prioritários para expansão.
              </p>
            </div>
            <span className="rounded-full bg-[#f7f7f9] border border-black/[0.08] px-2.5 py-1 font-mono text-[11px] font-semibold text-[#0d0d12] tabular-nums whitespace-nowrap">
              {spRadarLiquidity.totalActive} alocações ativas
            </span>
          </div>

          <div className="space-y-2">
            {spRadarLiquidity.poles.map((pole) => {
              const barPct =
                spRadarLiquidity.maxAvailable > 0
                  ? Math.round((pole.totalDisponiveis / spRadarLiquidity.maxAvailable) * 100)
                  : 0;
              const isZero = pole.hasZeroAvailability;
              return (
                <div key={pole.poleId} className="space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-xs">
                    <span className="font-medium text-[#0d0d12] leading-snug break-words min-w-0">
                      {pole.label}
                      <span className="ml-1.5 font-mono text-[10px] text-[#73737c]">
                        {pole.group === 'Grande ABC' ? 'ABC' : 'Capital'}
                      </span>
                    </span>
                    <span
                      className={`font-mono text-[11px] font-bold tabular-nums whitespace-nowrap ${
                        isZero ? 'text-[#b45309]' : 'text-[#0d0d12]'
                      }`}
                    >
                      {isZero
                        ? '0 disponíveis · expansão'
                        : `${pole.totalDisponiveis} disp. (${pole.verificadosCoren} verif.)`}
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-[#efeff3]">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${isZero ? 8 : Math.max(10, barPct)}%`,
                        backgroundColor: isZero ? '#d97706' : '#820ad1',
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {spRadarLiquidity.zeroAvailabilityPoles.length > 0 && (
            <div className="rounded-2xl border border-[#fde68a] bg-[#fffbeb] px-3.5 py-2.5 text-[11px] text-[#92400e] leading-snug">
              <strong>Atenção de oferta:</strong> {spRadarLiquidity.zeroAvailabilityPoles.join(', ')}{' '}
              com 0 profissionais disponíveis agora (polos sinalizados para captação).
            </div>
          )}
        </article>

        {/* Gráfico 4: Mix de Contas & Receita Projetada */}
        <article className="bg-white carelink-surface rounded-[28px] border border-black/[0.06] p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="font-mono text-[11px] font-semibold text-[#820ad1]">
                04 · MIX &amp; RECEITA SINTÉTICA
              </p>
              <h3 className="font-display text-base sm:text-lg font-bold text-[#0d0d12] mt-0.5">
                Composição de Contas no Sandbox
              </h3>
              <p className="text-xs text-[#5e5e66] mt-0.5">
                Distribuição de planos R$ 25/mês (Pro), R$ 100/mês (PJ) e Família gratuita.
              </p>
            </div>
            <span className="rounded-full bg-[#f6eefc] border border-[#d9b8f1] px-2.5 py-1 text-[10.5px] font-bold text-[#6807aa] whitespace-nowrap">
              {syntheticAccountMix.badgeLabel}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-[152px_minmax(0,1fr)] items-center gap-5">
            <div className="flex justify-center">
              <div
                role="img"
                aria-label={`Mix sintético de ${syntheticAccountMix.totalTrackedEntities} contas e receita mensal estimada de ${syntheticAccountMix.estimatedMonthlyMrrLabel}`}
                className="relative h-36 w-36 rounded-full flex items-center justify-center"
                style={{ background: syntheticAccountMix.conicGradientCss }}
              >
                <div className="h-[94px] w-[94px] rounded-full bg-white flex flex-col items-center justify-center text-center px-2 shadow-inner">
                  <span className="text-[9.5px] font-semibold uppercase tracking-wide text-[#5e5e66]">
                    MRR Local
                  </span>
                  <span className="font-mono text-sm font-extrabold text-[#0d0d12] tabular-nums mt-0.5">
                    {syntheticAccountMix.estimatedMonthlyMrrLabel}
                  </span>
                  <span className="text-[9.5px] text-[#820ad1] font-semibold mt-0.5">
                    R$ 0 comissão
                  </span>
                </div>
              </div>
            </div>

            <div className="space-y-2.5">
              {syntheticAccountMix.segments.map((seg) => (
                <div key={seg.id} className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-2 text-[#3a3a40] min-w-0">
                      <span
                        aria-hidden="true"
                        className="inline-block h-2.5 w-2.5 shrink-0 rounded-sm"
                        style={{ backgroundColor: seg.color }}
                      />
                      <span className="leading-snug break-words">{seg.label}</span>
                    </span>
                    <span className="font-mono font-bold text-[#0d0d12] tabular-nums whitespace-nowrap">
                      {seg.count} ({seg.pctNum}%)
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-[#efeff3]">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${Math.max(4, seg.pctNum)}%`,
                        backgroundColor: seg.color,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-black/[0.06] bg-[#f7f7f9] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#3a3a40]">
            <span>
              Regras ativas: Pro 60d grátis (1/CPF/WhatsApp) · Carência 5d · PF 5 chats/24h
            </span>
            <strong className="font-mono text-[#0d0d12] tabular-nums">
              {syntheticAccountMix.totalTrackedEntities} contas rastreadas
            </strong>
          </div>
        </article>
      </div>
    </section>
  );
}
