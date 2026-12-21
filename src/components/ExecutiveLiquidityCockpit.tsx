import { useMemo } from 'react';
import { formatBRL, sanitizeReferralCode } from '../lib/carelinkRules';
import { renderLocalPartnerPosterCanvas } from '../lib/shiftPassport';
import {
  buildExecutiveLiquidityCockpit,
  type RetentionSegment,
} from '../lib/qualityMetrics';
import type {
  Conversation,
  FeatureFlags,
  ModerationReport,
  ProfessionalProfile,
} from '../types/carelink';

export interface ExecutiveLiquidityCockpitProps {
  professionals: readonly ProfessionalProfile[];
  conversations: readonly Conversation[];
  reports: readonly ModerationReport[];
  featureFlags: FeatureFlags;
  pjAssinaturaAtiva?: boolean;
}

const RETENTION_SEGMENT_META: ReadonlyArray<{
  key: RetentionSegment;
  label: string;
  color: string;
}> = [
  { key: 'novo', label: 'Novo (≤7d)', color: '#820ad1' },
  { key: 'ativo_semanal', label: 'Ativo Semanal', color: '#15803d' },
  { key: 'reativado', label: 'Reativado', color: '#0284c7' },
  { key: 'em_risco_7d', label: 'Em Risco (7–14d)', color: '#d97706' },
  { key: 'inativo', label: 'Inativo (>14d)', color: '#dc2626' },
];

export function ExecutiveLiquidityCockpit({
  professionals,
  conversations,
  reports,
  featureFlags,
  pjAssinaturaAtiva = true,
}: ExecutiveLiquidityCockpitProps) {
  const cockpit = useMemo(
    () =>
      buildExecutiveLiquidityCockpit({
        professionals,
        conversations,
        reports,
        featureFlags,
        pjAssinaturaAtiva,
      }),
    [professionals, conversations, reports, featureFlags, pjAssinaturaAtiva]
  );

  const {
    dataOriginLabel,
    medianResponseTimeMin,
    trialToPaidFunnel,
    currSummary,
    unitEconomicsSimulated,
    abGuardrails,
  } = cockpit;

  const maxSegmentCount = Math.max(
    1,
    ...RETENTION_SEGMENT_META.map((s) => currSummary.counts[s.key])
  );

  return (
    <section
      aria-label="Cockpit Executivo de Liquidez, Retenção CURR e Guardrails A/B"
      className="space-y-4 sm:space-y-5"
    >
      <div className="bg-white carelink-surface rounded-[28px] border border-black/[0.06] p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="font-mono text-[11px] font-semibold text-[#820ad1] uppercase tracking-[0.04em]">
            Camada 3 (/admin) · Liquidez, Retenção (CURR) &amp; Guardrails A/B
          </p>
          <h2 className="font-display text-lg sm:text-xl font-extrabold text-[#0d0d12] tracking-tight">
            Cockpit Executivo de Unit Economics &amp; Retenção
          </h2>
          <p className="text-xs sm:text-sm text-[#5e5e66] leading-relaxed">
            Acompanhamento de oferta/demanda por polo, mediana de resposta, funil Trial 60d → Pago, CURR semanal e travas de experimentos A/B.
          </p>
        </div>

        <span className="inline-flex items-center rounded-2xl border border-[#fde68a] bg-[#fffbeb] px-3.5 py-2 text-xs font-semibold text-[#92400e] shrink-0">
          {dataOriginLabel}
        </span>
      </div>

      {/* KPI Strip: Mediana Resposta, Funil Trial->Pago, CURR, Unit Economics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
        <div className="bg-white carelink-surface rounded-[24px] border border-black/[0.06] p-4 space-y-1">
          <p className="text-[11px] font-semibold text-[#5e5e66]">
            Mediana de Resposta (ativos)
          </p>
          <p className="font-mono text-2xl font-extrabold text-[#0d0d12] tabular-nums">
            {medianResponseTimeMin > 0 ? `${medianResponseTimeMin} min` : '—'}
          </p>
          <p className="text-[11px] text-[#5e5e66]">
            Meta operacional de liquidez: ≤ 15 min
          </p>
        </div>

        <div className="bg-white carelink-surface rounded-[24px] border border-black/[0.06] p-4 space-y-1">
          <p className="text-[11px] font-semibold text-[#5e5e66]">
            Funil Trial 60d → Pago
          </p>
          <p className="font-mono text-2xl font-extrabold text-[#820ad1] tabular-nums">
            {trialToPaidFunnel.conversionPct.toFixed(1).replace('.', ',')}%
          </p>
          <p className="text-[11px] text-[#5e5e66] tabular-nums">
            {trialToPaidFunnel.paidActive} pagos · {trialToPaidFunnel.inTrial} em trial ·{' '}
            {trialToPaidFunnel.graceOrPaused} carência/pausados
          </p>
        </div>

        <div className="bg-white carelink-surface rounded-[24px] border border-black/[0.06] p-4 space-y-1">
          <p className="text-[11px] font-semibold text-[#5e5e66]">
            CURR (Retenção Semanal)
          </p>
          <p
            className={`font-mono text-2xl font-extrabold tabular-nums ${
              currSummary.isHealthyCurr ? 'text-[#15803d]' : 'text-[#b45309]'
            }`}
          >
            {currSummary.currPct.toFixed(1).replace('.', ',')}%
          </p>
          <p className="text-[11px] text-[#5e5e66] tabular-nums">
            {currSummary.retainedCurrentWeek}/{currSummary.previousWeekActive} retidos ·{' '}
            {currSummary.totalTracked} contas avaliadas
          </p>
        </div>

        <div className="bg-[#111116] text-white rounded-[24px] p-4 space-y-1 shadow-[0_8px_24px_rgba(13,13,18,0.14)]">
          <p className="text-[11px] font-semibold text-[#c88df5]">
            Unit Economics (LTV / CAC simulado)
          </p>
          <p className="font-mono text-2xl font-extrabold text-white tabular-nums">
            {unitEconomicsSimulated.ltvToCacRatio.toFixed(2).replace('.', ',')}×
          </p>
          <p className="text-[11px] text-[#c4c4d0] tabular-nums">
            LTV {formatBRL(unitEconomicsSimulated.simulatedLtvBrl)} · CAC{' '}
            {formatBRL(unitEconomicsSimulated.assumedCacBrl)} · R$ 0 comissão
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
        {/* Retenção por Coorte (5 Segmentos CURR) */}
        <article className="bg-white carelink-surface rounded-[28px] border border-black/[0.06] p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="font-mono text-[11px] font-semibold text-[#820ad1]">
                RETENÇÃO &amp; CICLO DE VIDA (CURR)
              </p>
              <h3 className="font-display text-base sm:text-lg font-bold text-[#0d0d12] mt-0.5">
                Distribuição dos 5 Segmentos de Retenção
              </h3>
            </div>
            <span className="rounded-full bg-[#f7f7f9] border border-black/[0.08] px-2.5 py-1 font-mono text-[11px] font-semibold text-[#0d0d12] tabular-nums">
              Meta CURR ≥ 65%
            </span>
          </div>

          <div className="space-y-2.5">
            {RETENTION_SEGMENT_META.map((seg) => {
              const count = currSummary.counts[seg.key];
              const pct = Math.round((count / maxSegmentCount) * 100);
              return (
                <div key={seg.key} className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-[#0d0d12]">{seg.label}</span>
                    <span className="font-mono font-bold text-[#0d0d12] tabular-nums">
                      {count} conta(s)
                    </span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-[#efeff3]">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${count === 0 ? 4 : Math.max(12, pct)}%`,
                        backgroundColor: seg.color,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="rounded-2xl border border-black/[0.06] bg-[#f7f7f9] px-3.5 py-2.5 text-[11px] text-[#3a3a40] leading-relaxed">
            Planos fixos preservados: <strong>Profissional R$ 25/mês</strong> (60d grátis, 1 trial/CPF+WhatsApp),{' '}
            <strong>PJ R$ 100/mês</strong> (Dia 1) e <strong>Família PF gratuita</strong> (5 chats/24h) · ARPU simulado:{' '}
            <strong className="font-mono">{formatBRL(unitEconomicsSimulated.estimatedArpuBrl)}</strong>.
          </div>
        </article>

        {/* Guardrails A/B & Oferta/Demanda Crítica */}
        <article className="bg-white carelink-surface rounded-[28px] border border-black/[0.06] p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="font-mono text-[11px] font-semibold text-[#820ad1]">
                GOVERNANÇA DE EXPERIMENTOS
              </p>
              <h3 className="font-display text-base sm:text-lg font-bold text-[#0d0d12] mt-0.5">
                Guardrails A/B (Trava Automática de Risco)
              </h3>
            </div>
            <span className="rounded-full bg-[#f6eefc] border border-[#d9b8f1] px-2.5 py-1 font-mono text-[11px] font-bold text-[#6807aa]">
              {abGuardrails.filter((g) => g.status === 'liberado').length}/{abGuardrails.length} liberados
            </span>
          </div>

          <div className="space-y-2.5">
            {abGuardrails.map((exp) => {
              const isPaused = exp.status === 'pausado_guardrail';
              return (
                <div
                  key={exp.id}
                  className={`rounded-2xl border p-3.5 space-y-1.5 ${
                    isPaused
                      ? 'border-red-200 bg-red-50/70'
                      : 'border-black/[0.06] bg-[#f7f7f9]'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-[#0d0d12]">{exp.title}</span>
                    <span
                      className={`font-mono text-[10.5px] font-bold px-2.5 py-0.5 rounded-full ${
                        isPaused
                          ? 'bg-red-100 text-red-800'
                          : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                      }`}
                    >
                      {isPaused ? 'Pausado · Guardrail' : 'Liberado'}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#3a3a40]">{exp.variantSummary}</p>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] pt-1 border-t border-black/[0.05]">
                    <span className="text-[#5e5e66]">{exp.triggerReason}</span>
                    <span className="font-mono font-semibold text-[#0d0d12] tabular-nums">
                      {exp.metricLabel}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </article>
      </div>

      {/* Kit Offline-to-Online A4 PNG (Parceiros Locais) */}
      <article className="bg-white carelink-surface rounded-[28px] border border-black/[0.06] p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="font-mono text-[11px] font-semibold text-[#820ad1] uppercase tracking-[0.04em]">
              Kit Offline-to-Online · Aquisição Hiperlocal A4
            </p>
            <h3 className="font-display text-base sm:text-lg font-bold text-[#0d0d12] mt-0.5">
              Gerador de Cartaz A4 com QR Code Nativo
            </h3>
            <p className="text-xs text-[#5e5e66] leading-relaxed">
              Crie cartazes imprimíveis (1200×1697) para farmácias, condomínios e clínicas parceiras nos 4 clusters-âncora, com código opaco sanitizado.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#f6eefc] border border-[#d9b8f1] text-xs font-bold text-[#6807aa] shrink-0">
            QR Canvas Nativo · Zero SVG
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-[#5e5e66]">Cluster Âncora</label>
            <select
              id="partner-cluster-select"
              aria-label="Selecionar Cluster Âncora para o Cartaz A4"
              defaultValue="Zona Sul / Moema · Itaim"
              className="w-full min-h-[44px] px-3 py-2 text-xs rounded-xl border border-black/[0.08] bg-[#f7f7f9] text-[#0d0d12] font-medium focus:outline-none focus:ring-2 focus:ring-[#820ad1]"
            >
              <option value="Zona Sul / Moema · Itaim">Zona Sul / Moema · Itaim</option>
              <option value="Centro / Paulista · Jardins">Centro / Paulista · Jardins</option>
              <option value="Grande ABC Âncora · Santo André">Grande ABC Âncora · Santo André</option>
              <option value="Zona Leste / Tatuapé · Anália Franco">Zona Leste / Tatuapé · Anália Franco</option>
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor="partner-code-input" className="text-[11px] font-semibold text-[#5e5e66]">Código Opaco do Parceiro</label>
            <input
              id="partner-code-input"
              type="text"
              defaultValue="parceiro-moema-sul"
              maxLength={32}
              className="w-full min-h-[44px] px-3.5 py-2 text-xs font-mono rounded-xl border border-black/[0.08] bg-[#f7f7f9] text-[#0d0d12] focus:outline-none focus:ring-2 focus:ring-[#820ad1]"
            />
          </div>

          <div className="flex items-end">
            <button
              type="button"
              onClick={() => {
                const selectEl = document.getElementById('partner-cluster-select') as HTMLSelectElement | null;
                const inputEl = document.getElementById('partner-code-input') as HTMLInputElement | null;
                const canvasEl = document.getElementById('partner-poster-preview-canvas') as HTMLCanvasElement | null;
                if (!canvasEl) return;

                const clusterName = selectEl?.value || 'Zona Sul / Moema';
                const rawCode = inputEl?.value || 'parceiro-local';
                const safeCode = sanitizeReferralCode(rawCode) ?? 'parceiro-rede-sp';

                const bairrosMap: Record<string, string[]> = {
                  'Zona Sul / Moema · Itaim': ['Moema', 'Itaim Bibi', 'Vila Mariana', 'Brooklin', 'Campo Belo'],
                  'Centro / Paulista · Jardins': ['Avenida Paulista', 'Jardins', 'Consolação', 'Higienópolis', 'Cerqueira César'],
                  'Grande ABC Âncora · Santo André': ['Santo André', 'São Bernardo do Campo', 'São Caetano do Sul', 'Diadema'],
                  'Zona Leste / Tatuapé · Anália Franco': ['Tatuapé', 'Anália Franco', 'Mooca', 'Vila Formosa'],
                };
                const bairros = bairrosMap[clusterName] ?? ['São Paulo', 'Grande ABC'];
                const publicUrl = `https://carelinksp.com.br/?ref=${encodeURIComponent(safeCode)}`;

                renderLocalPartnerPosterCanvas(canvasEl, {
                  clusterName,
                  bairros,
                  partnerRefCode: safeCode,
                  publicUrl,
                });
              }}
              className="w-full min-h-[44px] rounded-full bg-[#820ad1] text-white text-xs font-bold hover:bg-[#6807aa] carelink-spring cursor-pointer"
            >
              Gerar / Atualizar Cartaz A4
            </button>
          </div>
        </div>

        {/* Canvas Preview Container */}
        <div className="rounded-2xl border border-black/[0.08] bg-[#f7f7f9] p-4 text-center space-y-3">
          <p className="text-xs text-[#5e5e66]">
            Pré-visualização gerada em HTML5 Canvas (1200×1697) com QR Code Web Standard puro em Canvas nativo:
          </p>
          <div className="max-w-[280px] mx-auto overflow-hidden rounded-2xl border border-black/[0.1] shadow-md bg-white">
            <canvas
              id="partner-poster-preview-canvas"
              className="w-full h-auto block"
              aria-label="Prévia do cartaz A4 do parceiro"
            />
          </div>
          <button
            type="button"
            onClick={() => {
              const canvasEl = document.getElementById('partner-poster-preview-canvas') as HTMLCanvasElement | null;
              if (!canvasEl || canvasEl.width === 0) return;
              const link = document.createElement('a');
              link.download = 'carelink-sp-cartaz-parceiro-a4.png';
              link.href = canvasEl.toDataURL('image/png');
              link.click();
            }}
            className="min-h-[44px] px-6 py-2.5 rounded-full bg-[#0d0d12] text-white text-xs font-bold hover:bg-[#27272e] carelink-spring cursor-pointer"
          >
            Baixar Cartaz A4 em PNG (Alta Resolução)
          </button>
        </div>
      </article>
    </section>
  );
}
