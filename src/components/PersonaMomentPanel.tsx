import {
  ArrowRight,
  Award,
  CheckCircle2,
  FileText,
  HeartHandshake,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Zap,
} from 'lucide-react';
import type { PersonaMomentPanelData } from '../types/carelink';

interface PersonaMomentPanelProps {
  data: PersonaMomentPanelData;
  onAction: (action: PersonaMomentPanelData['proximoPassoAcao']) => void;
  onRehire?: (professionalId: string) => void;
}

/**
 * Fatia F3-A — Painel "Meu Momento" (Camada 2 · Ultravioleta Couture & Obsidiana Anodizada).
 * Zero dado inventado, zero confete/moedas fictícias, alvos táteis >= 44px e zero SVG inline novo.
 */
export function PersonaMomentPanel({
  data,
  onAction,
  onRehire,
}: PersonaMomentPanelProps) {
  const milestones = data.marcosPrestigio ?? [];
  const conqueredCount = milestones.filter((m) => m.conquistado).length;
  const progressPct =
    milestones.length > 0 ? Math.round((conqueredCount / milestones.length) * 100) : 0;

  return (
    <section
      aria-label="Painel Meu Momento"
      className="rounded-[24px] bg-white dark:bg-[#101018] border border-black/[0.07] dark:border-white/[0.1] shadow-[0_8px_28px_rgba(13,13,18,0.04)] dark:shadow-[0_12px_32px_rgba(0,0,0,0.35)] p-4 sm:p-5 space-y-4 transition-colors duration-200"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <p className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#820ad1] dark:text-[#c084fc]">
            {data.persona === 'profissional' ? (
              <Award className="w-3.5 h-3.5" />
            ) : data.persona === 'pj' ? (
              <ShieldCheck className="w-3.5 h-3.5" />
            ) : (
              <HeartHandshake className="w-3.5 h-3.5" />
            )}
            <span>
              {data.persona === 'profissional'
                ? 'Jornada de Prestígio Verificado'
                : data.persona === 'pj'
                ? 'Meu Momento · Clínica / ILPI'
                : 'Meu Momento · Família'}
            </span>
          </p>
          <h2 className="font-display text-lg sm:text-xl font-bold text-[#0d0d12] dark:text-white tracking-tight text-balance">
            {data.titulo}
          </h2>
          <p className="text-xs text-[#5e5e66] dark:text-[#a1a1b2] leading-relaxed">
            {data.subtitulo}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {data.persona === 'familia' && data.recontratarProfissionalId && onRehire && (
            <button
              type="button"
              onClick={() => onRehire(data.recontratarProfissionalId!)}
              className="min-h-[44px] px-4 rounded-full border border-black/[0.1] dark:border-white/[0.14] bg-[#f7f7f9] dark:bg-[#161622] text-xs font-semibold text-[#0d0d12] dark:text-white hover:bg-[#efeff4] dark:hover:bg-[#1f1f30] inline-flex items-center gap-1.5 carelink-spring cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5 text-[#820ad1] dark:text-[#c084fc]" />
              <span>Agendar novamente</span>
            </button>
          )}
          {data.persona === 'pj' && (
            <button
              type="button"
              onClick={() => onAction('dossie_pj')}
              className="min-h-[44px] px-4 rounded-full border border-black/[0.1] dark:border-white/[0.14] bg-[#f7f7f9] dark:bg-[#161622] text-xs font-semibold text-[#0d0d12] dark:text-white hover:bg-[#efeff4] dark:hover:bg-[#1f1f30] inline-flex items-center gap-1.5 carelink-spring cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5 text-[#820ad1] dark:text-[#c084fc]" />
              <span>Dossiê PJ</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onAction(data.proximoPassoAcao)}
            className="min-h-[44px] px-5 rounded-full bg-[#820ad1] hover:bg-[#6807aa] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-[0_6px_18px_rgba(130,10,209,0.22)] active:scale-[0.98] carelink-spring cursor-pointer"
          >
            {data.proximoPassoAcao === 'cascata_pj' && <Zap className="w-3.5 h-3.5" />}
            <span>{data.proximoPassoLabel}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        {data.metrics.map((m) => (
          <div
            key={m.label}
            className="rounded-2xl bg-[#f7f7f9] dark:bg-[#161622] border border-black/[0.05] dark:border-white/[0.07] px-3 py-2.5"
          >
            <p className="text-[10px] font-semibold uppercase tracking-wide text-[#5e5e66] dark:text-[#9a9aad] truncate">
              {m.label}
            </p>
            <p className="font-mono text-sm sm:text-base font-bold text-[#0d0d12] dark:text-white tabular-nums mt-0.5">
              {m.value}
            </p>
          </div>
        ))}
      </div>

      {/* Jornada de Prestígio (6 Marcos Reais · Apenas Profissional) */}
      {data.persona === 'profissional' && milestones.length > 0 && (
        <div className="space-y-3 pt-1 border-t border-black/[0.06] dark:border-white/[0.08]">
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#0d0d12] dark:text-white">
              <Sparkles className="w-3.5 h-3.5 text-[#820ad1] dark:text-[#c084fc]" />
              <span>Progresso real da sua reputação</span>
            </span>
            <span className="font-mono font-bold tabular-nums text-[#6807aa] dark:text-[#d8b4fe]">
              {conqueredCount}/6 ({progressPct}%)
            </span>
          </div>
          <div
            className="w-full h-1.5 rounded-full bg-[#efeef3] dark:bg-white/[0.08] overflow-hidden"
            role="progressbar"
            aria-valuenow={progressPct}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Progresso dos 6 marcos reais de prestígio"
          >
            <div
              className="h-full rounded-full bg-[#820ad1] dark:bg-[#c084fc] transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {milestones.map((m) => (
              <div
                key={m.id}
                className={`rounded-2xl border p-3 flex items-start gap-2.5 ${
                  m.conquistado
                    ? 'bg-emerald-50/70 dark:bg-emerald-950/25 border-emerald-200/80 dark:border-emerald-800/40'
                    : 'bg-[#f7f7f9] dark:bg-[#161622] border-black/[0.05] dark:border-white/[0.07]'
                }`}
              >
                <CheckCircle2
                  className={`w-4 h-4 shrink-0 mt-0.5 ${
                    m.conquistado
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-[#8e8e98] dark:text-[#666677]'
                  }`}
                />
                <div className="min-w-0 space-y-0.5">
                  <p className="text-xs font-bold text-[#0d0d12] dark:text-white leading-snug">
                    {m.titulo}
                  </p>
                  <p className="text-[11px] text-[#5e5e66] dark:text-[#a1a1b2] font-mono tabular-nums">
                    {m.valorAtualLabel} · meta {m.metaLabel}
                  </p>
                </div>
              </div>
            ))}
          </div>
          <p className="text-[10px] text-[#73737c] dark:text-[#868699]">
            * Economia estimada comparando R$ 0 de comissão no CareLink SP com taxa média de referência de 15% sobre plantões confirmados.
          </p>
        </div>
      )}
    </section>
  );
}
