import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  Database,
  Download,
  Play,
  RotateCcw,
  Search,
  ShieldCheck,
  Shuffle,
  Star,
  XCircle,
} from 'lucide-react';
import { REQUIREMENTS_LIST, SECURITY_CONTROLS } from '../data/seedData';
import type {
  SyntheticMassPreset,
  SyntheticMassSummary,
} from '../data/syntheticMassGenerator';
import {
  buildSafeAuditCsvExport,
  CATEGORY_LABELS,
  computeMetrics,
  detectOutboxCycleAnomaly,
  evaluateAssistedCredentialChecklist,
  evaluateContingencyReadiness,
  evaluateEvidenceRetentionPolicy,
  evaluateModerationEscalation,
  formatBRL,
  REJECTION_REASONS,
} from '../lib/carelinkRules';
import { computeUnifiedQualityMetrics } from '../lib/qualityMetrics';
import { runQaSuite, SWARM_HIERARCHY } from '../lib/qaSuite';
import { ExecutiveChartsSection } from './ExecutiveChartsSection';
import { ExecutiveLiquidityCockpit } from './ExecutiveLiquidityCockpit';
import type {
  ConsentLogEntry,
  Conversation,
  FeatureFlags,
  ModerationReport,
  OutboxNotification,
  ProfessionalProfile,
} from '../types/carelink';

interface OperationsViewProps {
  professionals: ProfessionalProfile[];
  conversations: Conversation[];
  pjAssinaturaAtiva: boolean;
  outbox: OutboxNotification[];
  reports: ModerationReport[];
  consentLogs: ConsentLogEntry[];
  featureFlags: FeatureFlags;
  onToggleFeatureFlag: (key: keyof FeatureFlags) => void;
  onApproveCredential: (proId: string) => void;
  onRejectCredential: (proId: string, motivo: string) => void;
  onRunOutboxBatch: () => void;
  onSimulateOutboxFailure: (outboxId: string) => void;
  onRequeueOutboxItem: (outboxId: string) => void;
  onResolveReport: (reportId: string) => void;
  onSuspendFromReport: (reportId: string) => void;
  onWithdrawReviewCL17: (proId: string, reviewId: string, motivo: string) => void;
  onDismissReviewContestation: (proId: string, reviewId: string) => void;
  onResolveSuspensionAppeal: (
    proId: string,
    decision: 'deferir_reativar' | 'indeferir_manter',
    blockDocument?: boolean
  ) => void;
  onPurgeExpiredEvidence: () => void;
  onActivateContingencyS1: () => void;
  allowDemoReset: boolean;
  onResetDemoData: () => void;
  syntheticMassSummary?: SyntheticMassSummary;
  onGenerateSyntheticMass?: (preset: SyntheticMassPreset) => void;
}

type OpSection = 'enxame' | 'coren' | 'outbox' | 'auditoria' | 'denuncias' | 'requisitos';
type QaFilter = 'all' | 'passed' | 'failed';
type OutboxFilter = 'all' | 'pending' | 'sent' | 'failed';
type ReportFilter = 'all' | 'aberta' | 'resolvida';

export function OperationsView({
  professionals,
  conversations,
  pjAssinaturaAtiva,
  outbox,
  reports,
  consentLogs,
  featureFlags,
  onToggleFeatureFlag,
  onApproveCredential,
  onRejectCredential,
  onRunOutboxBatch,
  onSimulateOutboxFailure,
  onRequeueOutboxItem,
  onResolveReport,
  onSuspendFromReport,
  onWithdrawReviewCL17,
  onDismissReviewContestation,
  onResolveSuspensionAppeal,
  onPurgeExpiredEvidence,
  onActivateContingencyS1,
  allowDemoReset,
  onResetDemoData,
  syntheticMassSummary,
  onGenerateSyntheticMass,
}: OperationsViewProps) {
  const [section, setSection] = useState<OpSection>('enxame');
  const [qaQuery, setQaQuery] = useState('');
  const [qaFilter, setQaFilter] = useState<QaFilter>('all');
  const [auditQuery, setAuditQuery] = useState('');
  const [corenQuery, setCorenQuery] = useState('');
  const [outboxFilter, setOutboxFilter] = useState<OutboxFilter>('all');
  const [reportFilter, setReportFilter] = useState<ReportFilter>('all');
  const [reqQuery, setReqQuery] = useState('');
  const [qaResults, setQaResults] = useState(() => runQaSuite());
  const [rejectReasons, setRejectReasons] = useState<Record<string, string>>({});
  const [withdrawReason, setWithdrawReason] = useState(
    'Violação dos termos / conflito de interesse (CL-17)'
  );
  const [confirmReset, setConfirmReset] = useState(false);
  const [busyActionKey, setBusyActionKey] = useState<string | null>(null);
  const [showQaTable, setShowQaTable] = useState(false);

  const runGuardedAction = (actionKey: string, action: () => void) => {
    if (busyActionKey === actionKey) return;
    setBusyActionKey(actionKey);
    action();
    window.setTimeout(() => {
      setBusyActionKey((current) => (current === actionKey ? null : current));
    }, 600);
  };

  const pendingPros = useMemo(
    () => professionals.filter((p) => p.statusVerificacao === 'pendente' && !p.anonimizadoLgpd),
    [professionals]
  );

  const filteredPendingPros = useMemo(() => {
    const q = corenQuery.trim().toLowerCase();
    if (!q) return pendingPros;
    return pendingPros.filter((p) =>
      `${p.nomePublico} ${p.corenNumero || ''} ${CATEGORY_LABELS[p.categoria]} ${p.evidenciaNomeArquivo || ''}`
        .toLowerCase()
        .includes(q)
    );
  }, [pendingPros, corenQuery]);

  const pendingOutbox = outbox.filter((o) => o.status === 'pending').length;
  const openReports = reports.filter((r) => r.status === 'aberta').length;
  const unifiedMetrics = useMemo(() => computeUnifiedQualityMetrics(qaResults), [qaResults]);
  const qaPassedCount = unifiedMetrics.qaPassed;
  const qaFailedCount = unifiedMetrics.qaFailed;

  const filteredQaResults = useMemo(() => {
    const q = qaQuery.trim().toLowerCase();
    return qaResults.filter((tc) => {
      if (qaFilter === 'passed' && !tc.passou) return false;
      if (qaFilter === 'failed' && tc.passou) return false;
      if (!q) return true;
      return `${tc.id} ${tc.agente} ${tc.regra} ${tc.nome} ${tc.esperado} ${tc.obtido}`
        .toLowerCase()
        .includes(q);
    });
  }, [qaResults, qaQuery, qaFilter]);

  const filteredAuditLogs = useMemo(() => {
    const q = auditQuery.trim().toLowerCase();
    if (!q) return consentLogs;
    return consentLogs.filter((log) =>
      `${log.evento} ${log.titular} ${log.versaoTermo} ${log.detalhe}`.toLowerCase().includes(q)
    );
  }, [consentLogs, auditQuery]);

  const filteredOutbox = useMemo(() => {
    if (outboxFilter === 'all') return outbox;
    return outbox.filter((item) => item.status === outboxFilter);
  }, [outbox, outboxFilter]);

  const filteredReports = useMemo(() => {
    if (reportFilter === 'all') return reports;
    return reports.filter((rep) => rep.status === reportFilter);
  }, [reports, reportFilter]);

  const kpis = useMemo(() => {
    const publishedCount = professionals.filter((p) => p.publicado && !p.suspensoPreventivo).length;
    const seloCount = professionals.filter(
      (p) => p.publicado && !p.suspensoPreventivo && computeMetrics(p).seloRecomendacao
    ).length;
    const activeProBilling = professionals.filter((p) => p.assinaturaStatus === 'ativo').length;
    const mrrSimulado = activeProBilling * 25 + (pjAssinaturaAtiva ? 100 : 0);
    return { publishedCount, seloCount, mrrSimulado };
  }, [professionals, pjAssinaturaAtiva]);

  const outboxSla = useMemo(() => detectOutboxCycleAnomaly(outbox), [outbox]);

  const activeReviewsFlat = useMemo(
    () =>
      professionals
        .flatMap((pro) =>
          pro.avaliacoes.filter((rev) => !rev.retirada).map((rev) => ({ pro, rev }))
        )
        .sort((a, b) => Number(Boolean(b.rev.contestada)) - Number(Boolean(a.rev.contestada))),
    [professionals]
  );

  const detailedReqCount = useMemo(
    () => REQUIREMENTS_LIST.filter((r) => r.status === 'detalhado').length,
    []
  );

  const suspendedPros = useMemo(
    () => professionals.filter((p) => p.suspensoPreventivo && !p.anonimizadoLgpd),
    [professionals]
  );

  const purgeableEvidenceCount = useMemo(
    () =>
      professionals.filter((p) => evaluateEvidenceRetentionPolicy({ profile: p }).shouldPurge).length,
    [professionals]
  );

  const contingencyReadiness = useMemo(
    () =>
      evaluateContingencyReadiness({
        featureFlags,
        pitrEnabled: true,
        backupBucketMirrorOk: true,
        rpoMinutes: 15,
        rtoMinutes: 45,
        outboxDeadLetters: outboxSla.failed,
      }),
    [featureFlags, outboxSla.failed]
  );

  const filteredReqs = useMemo(() => {
    const q = reqQuery.trim().toLowerCase();
    if (!q) return REQUIREMENTS_LIST;
    return REQUIREMENTS_LIST.filter((r) =>
      `${r.codigo} ${r.titulo} ${r.resumo} ${r.destaqueTecnico}`.toLowerCase().includes(q)
    );
  }, [reqQuery]);

  const handleExportAuditCsv = () => {
    const csv = buildSafeAuditCsvExport(consentLogs);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'auditoria-lgpd-carelink-sp.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportJsonBackup = () => {
    const snapshot = {
      exportadoEm: new Date().toISOString(),
      versao: 'carelink-sp-ops-v2',
      featureFlags,
      kpis,
      profissionais: professionals.map((p) => ({
        id: p.id,
        slug: p.slug,
        nomePublico: p.nomePublico,
        categoria: p.categoria,
        statusVerificacao: p.statusVerificacao,
        assinaturaStatus: p.assinaturaStatus,
        publicado: p.publicado,
        suspensoPreventivo: Boolean(p.suspensoPreventivo),
        avaliacoesCount: p.avaliacoes.filter((r) => !r.retirada).length,
      })),
      outboxCount: outbox.length,
      denunciasAbertas: openReports,
      consentLogs,
    };
    const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'backup-operacao-carelink-sp.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const flagItems: { key: keyof FeatureFlags; code: string; label: string; desc: string }[] = [
    {
      key: 'whatsappEnabled',
      code: 'FEATURE_WHATSAPP_ENABLED',
      label: 'Disparos WhatsApp',
      desc: 'Controla processamento da fila app.saida.',
    },
    {
      key: 'chatEnabled',
      code: 'FEATURE_CHAT_ENABLED',
      label: 'Envio no Chat',
      desc: 'Pausa novas mensagens mantendo leitura.',
    },
    {
      key: 'checkoutEnabled',
      code: 'FEATURE_CHECKOUT_ENABLED',
      label: 'Checkout PIX/Cartão',
      desc: 'Ativa ou pausa novas cobranças no modal.',
    },
  ];

  const activeKillSwitches = Object.values(featureFlags).filter(Boolean).length;
  const totalKillSwitches = Object.keys(featureFlags).length;

  const sectionTabs: { id: OpSection; label: string }[] = [
    { id: 'enxame', label: `Kill Switches & QA (${unifiedMetrics.combinedPassed}/${unifiedMetrics.combinedTotal})` },
    { id: 'coren', label: `Fila Coren (${pendingPros.length})` },
    { id: 'denuncias', label: `Denúncias (${openReports})` },
    { id: 'auditoria', label: `LGPD (${consentLogs.length})` },
    { id: 'outbox', label: `Outbox (${pendingOutbox})` },
    { id: 'requisitos', label: 'REQ & A1–A18' },
  ];

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Editorial Executive Header */}
      <div className="flex flex-col gap-5 border-b border-black/[0.06] pb-6">
        <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#820ad1]">
              <ShieldCheck className="w-3.5 h-3.5" />
              Console Operacional · QA Crítico · Auditoria LGPD
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[#0d0d12] tracking-[-0.03em] text-balance">
              Operação, enxame e auditoria
            </h1>
            <p className="text-sm text-[#5e5e66] leading-relaxed">
              Gerencie kill switches em tempo real, aprove credenciais Coren-SP, acompanhe a fila transacional, modere denúncias CL-17 e valide as {unifiedMetrics.combinedTotal} verificações determinísticas ({qaResults.length} QA + {unifiedMetrics.cloudOpsTotal} CloudOps).
            </p>
          </div>
        </div>

        {/* Scrollable Segmented Navigation */}
        <div
          role="tablist"
          aria-label="Módulos operacionais"
          className="flex items-center gap-1.5 overflow-x-auto bg-white carelink-surface p-1.5 rounded-2xl sm:rounded-full max-w-full"
        >
          {sectionTabs.map((tab) => {
            const active = section === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSection(tab.id)}
                className={`px-3.5 py-2 min-h-[38px] rounded-xl sm:rounded-full text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#820ad1] ${
                  active
                    ? 'bg-[#820ad1] text-white shadow-sm'
                    : 'text-[#3a3a40] hover:bg-[#f2f2f6] hover:text-[#0d0d12]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Live Operational KPI Bento Strip (2x2 first fold mobile -> 6 cols desktop) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: 'Kill Switches', value: `${activeKillSwitches}/${totalKillSwitches}`, hint: 'Módulos ativos' },
          { label: 'Fila Coren', value: String(pendingPros.length), hint: 'Aguardando conferência' },
          { label: 'Denúncias', value: String(openReports), hint: 'Em aberto na fila' },
          {
            label: 'Testes Unificados',
            value: `${unifiedMetrics.combinedPassed}/${unifiedMetrics.combinedTotal}`,
            hint:
              unifiedMetrics.combinedFailed === 0
                ? `${qaResults.length} QA + ${unifiedMetrics.cloudOpsTotal} Edge · FAIL=0`
                : `${unifiedMetrics.combinedFailed} falha(s)`,
          },
          { label: 'Com Selo', value: String(kpis.seloCount), hint: 'CL-17 ≥ 4,70' },
        ].map((item) => (
          <div key={item.label} className="bg-white carelink-surface rounded-[22px] px-4 py-3.5 min-w-0">
            <p className="text-[11px] font-medium leading-snug text-[#5e5e66] break-words">{item.label}</p>
            <p className="font-mono text-2xl font-bold text-[#0d0d12] tabular-nums mt-1">
              {item.value}
            </p>
            <p className="text-[11px] leading-snug text-[#73737c] break-words mt-0.5">{item.hint}</p>
          </div>
        ))}
        <div className="bg-[#111116] text-white rounded-[22px] px-4 py-3.5 shadow-[0_8px_24px_rgba(13,13,18,0.14)] min-w-0">
          <p className="text-[11px] font-medium leading-snug text-[#c88df5] break-words">MRR simulado</p>
          <p className="font-mono text-2xl font-bold text-white tabular-nums mt-1">
            {formatBRL(kpis.mrrSimulado)}
          </p>
          <p className="text-[11px] leading-snug text-[#a6a6b2] break-words mt-0.5">
            {kpis.publishedCount} ativos · {conversations.length} chats
          </p>
        </div>
      </div>

      {/* Section 0: Swarm Hierarchy, Feature Flags & Live Automated QA Suite */}
      {section === 'enxame' && (
        <div className="space-y-6 sm:space-y-8">
          <ExecutiveChartsSection
            professionals={professionals}
            qaResults={qaResults}
            pjAssinaturaAtiva={pjAssinaturaAtiva}
          />

          <ExecutiveLiquidityCockpit
            professionals={professionals}
            conversations={conversations}
            reports={reports}
            featureFlags={featureFlags}
            pjAssinaturaAtiva={pjAssinaturaAtiva}
          />

          {syntheticMassSummary && onGenerateSyntheticMass && (
            <section
              aria-label="Massa sintética para testes de estresse"
              className="bg-white carelink-surface rounded-[28px] p-5 sm:p-6 space-y-4"
            >
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1 max-w-2xl">
                  <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#820ad1]">
                    <Database className="w-3.5 h-3.5 shrink-0" />
                    <span>Massa Sintética Aleatória (100% LGPD / C12 · Zero PII Real)</span>
                  </p>
                  <h2 className="font-display text-lg font-bold text-[#0d0d12]">
                    Simulador de volume: Famílias PF, Clínicas PJ &amp; Profissionais
                  </h2>
                  <p className="text-xs text-[#5e5e66] leading-relaxed">
                    Alimenta vitrine, paginação, Radar SP/ABC, chat blindado, escalas PJ, fila Coren-SP e transações fictícias (R$ 25 Pro / R$ 100 PJ, R$ 0 comissão) com observância estrita à RN-09 e A8.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => runGuardedAction('syn-padrao', () => onGenerateSyntheticMass('padrao'))}
                    className="min-h-[44px] px-4 rounded-full bg-[#820ad1] hover:bg-[#6807aa] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <Shuffle className="w-3.5 h-3.5 shrink-0" />
                    <span>Nova massa aleatória (44 pros)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => runGuardedAction('syn-stress', () => onGenerateSyntheticMass('stress'))}
                    className="min-h-[44px] px-4 rounded-full bg-[#0d0d12] hover:bg-[#24242c] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <Database className="w-3.5 h-3.5 shrink-0" />
                    <span>Stress Test (80 pros)</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 pt-2 border-t border-black/[0.06]">
                {[
                  {
                    label: 'Profissionais',
                    value: String(syntheticMassSummary.totalProfessionals),
                    hint: `${syntheticMassSummary.verifiedProfessionals} verif. · ${syntheticMassSummary.pendingProfessionals} pend.`,
                  },
                  {
                    label: 'Famílias (PF)',
                    value: String(syntheticMassSummary.uniqueFamiliesPf),
                    hint: 'Contas PF sintéticas',
                  },
                  {
                    label: 'Clínicas / ILPIs',
                    value: String(syntheticMassSummary.uniqueClinicsPj),
                    hint: 'Contas PJ R$ 100/mês',
                  },
                  {
                    label: 'Conversas',
                    value: String(syntheticMassSummary.totalConversations),
                    hint: 'Propostas e acordos',
                  },
                  {
                    label: 'Bairros cobertos',
                    value: String(syntheticMassSummary.coveredAreasCount),
                    hint: 'SP, ABC & interior',
                  },
                  {
                    label: 'Seed ativa',
                    value: syntheticMassSummary.seed === 0 ? 'Base 8' : `#${String(syntheticMassSummary.seed).slice(-6)}`,
                    hint: `${syntheticMassSummary.transactionsCount} transações · ${syntheticMassSummary.preset}`,
                  },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-2xl bg-[#f7f7f9] border border-black/[0.05] px-3.5 py-2.5 min-w-0"
                  >
                    <p className="text-[11px] font-medium text-[#5e5e66] truncate">{stat.label}</p>
                    <p className="font-mono text-lg font-bold text-[#0d0d12] tabular-nums mt-0.5">
                      {stat.value}
                    </p>
                    <p className="text-[10.5px] text-[#73737c] truncate">{stat.hint}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          <div className="bg-white carelink-surface rounded-[28px] p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-[#0d0d12]">
                  Kill switches e feature flags (REQ-11)
                </h2>
                <p className="text-xs text-[#5e5e66] mt-0.5">
                  Controles em tempo real persistidos no estado local e refletidos no Chat, Checkout e Outbox.
                </p>
              </div>
              {!allowDemoReset ? (
                <span className="text-[11px] font-mono text-[#5e5e66]">
                  ALLOW_DEMO_RESET=false (protegido)
                </span>
              ) : !confirmReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[38px] rounded-full border border-black/[0.1] bg-white text-xs font-semibold text-[#0d0d12] hover:bg-[#f2f2f6] cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Resetar dados demo
                </button>
              ) : (
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="text-red-700 font-medium">Restaurar estado inicial?</span>
                  <button
                    type="button"
                    onClick={() => {
                      onResetDemoData();
                      setConfirmReset(false);
                    }}
                    className="px-3.5 py-1.5 min-h-[36px] rounded-full bg-red-700 text-white font-semibold hover:bg-red-800 cursor-pointer"
                  >
                    Confirmar
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="px-3.5 py-1.5 min-h-[36px] rounded-full border border-black/[0.12] text-[#3a3a40] cursor-pointer"
                  >
                    Cancelar
                  </button>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {flagItems.map((flag) => {
                const enabled = featureFlags[flag.key];
                return (
                  <button
                    key={flag.key}
                    type="button"
                    aria-pressed={enabled}
                    onClick={() => onToggleFeatureFlag(flag.key)}
                    className={`text-left p-4 rounded-2xl border transition-colors cursor-pointer space-y-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#820ad1] ${
                      enabled
                        ? 'bg-[#f7f7f9] border-black/[0.06] hover:border-emerald-400'
                        : 'bg-red-50/70 border-red-200 hover:border-red-400'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[10px] font-semibold text-[#5e5e66] break-words min-w-0 leading-tight">
                        {flag.code}
                      </span>
                      <span
                        aria-hidden="true"
                        className={`relative inline-flex h-5 w-9 shrink-0 rounded-full p-0.5 transition-colors ${
                          enabled ? 'bg-emerald-600' : 'bg-red-500'
                        }`}
                      >
                        <span
                          className={`inline-block h-4 w-4 rounded-full bg-white shadow transition-transform ${
                            enabled ? 'translate-x-4' : 'translate-x-0'
                          }`}
                        />
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-[#0d0d12]">{flag.label}</span>
                      <span
                        className={`text-xs font-semibold ${
                          enabled ? 'text-emerald-800' : 'text-red-700'
                        }`}
                      >
                        {enabled ? 'Ativo' : 'Pausado'}
                      </span>
                    </div>
                    <p className="text-xs text-[#5e5e66] leading-relaxed">{flag.desc}</p>
                  </button>
                );
              })}
            </div>

            <div className="pt-2 border-t border-black/[0.06] flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`px-2.5 py-1 rounded-full font-semibold ${
                    contingencyReadiness.severityLevel === 'normal'
                      ? 'bg-emerald-50 text-emerald-900 border border-emerald-200'
                      : contingencyReadiness.severityLevel === 's2_degraded'
                      ? 'bg-amber-50 text-amber-900 border border-amber-200'
                      : 'bg-red-50 text-red-900 border border-red-200'
                  }`}
                >
                  Contingência:{' '}
                  {contingencyReadiness.severityLevel === 'normal'
                    ? 'Normal (PITR · RPO ≤ 15m · RTO ≤ 60m)'
                    : contingencyReadiness.severityLevel === 's2_degraded'
                    ? 'S2 Degradado'
                    : 'S1 Contenção Ativa'}
                </span>
                <span className="text-[#5e5e66]">
                  Papel admin isolado (A1) · Backup bucket evidencias ativo
                </span>
              </div>
              <button
                type="button"
                onClick={onActivateContingencyS1}
                className="px-3.5 py-1.5 min-h-[36px] rounded-full border border-red-200 bg-red-50 text-red-900 font-semibold hover:bg-red-100 cursor-pointer whitespace-nowrap"
              >
                Acionar contenção S1 (pausar tudo)
              </button>
            </div>
          </div>

          <div className="space-y-3">
            <h2 className="font-display text-lg font-bold text-[#0d0d12]">
              Cadeia recursiva de 6 agentes
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {SWARM_HIERARCHY.map((ag, idx) => {
                const isGatekeeper = idx === 5;
                return (
                  <div
                    key={ag.id}
                    className={`rounded-[24px] p-5 space-y-2.5 ${
                      isGatekeeper
                        ? 'bg-[#111116] text-white shadow-[0_10px_28px_rgba(13,13,18,0.14)]'
                        : 'bg-white text-[#0d0d12] carelink-surface'
                    }`}
                  >
                    <p
                      className={`text-[11px] font-mono font-semibold ${
                        isGatekeeper ? 'text-[#c88df5]' : 'text-[#820ad1]'
                      }`}
                    >
                      {ag.nivel}
                    </p>
                    <h3 className="font-display text-base font-bold">{ag.nome}</h3>
                    <p
                      className={`text-xs leading-relaxed ${
                        isGatekeeper ? 'text-[#d4d4dc]' : 'text-[#3a3a40]'
                      }`}
                    >
                      {ag.responsabilidade}
                    </p>
                    <p
                      className={`text-xs pt-2.5 border-t leading-relaxed ${
                        isGatekeeper
                          ? 'border-white/10 text-white'
                          : 'border-black/[0.06] text-[#5e5e66]'
                      }`}
                    >
                      {ag.entregas}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-white carelink-surface rounded-[28px] overflow-hidden">
            <div className="px-5 sm:px-6 py-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-base font-bold text-[#0d0d12]">
                  Suíte automatizada de testes limite (Agente QA Crítico)
                </h2>
                <p className="text-xs text-[#5e5e66] mt-0.5 tabular-nums">
                  União determinística:{' '}
                  <strong className="text-[#0d0d12]">
                    {unifiedMetrics.combinedPassed}/{unifiedMetrics.combinedTotal}
                  </strong>{' '}
                  ({qaPassedCount}/{qaResults.length} QA + {unifiedMetrics.cloudOpsPassed}/{unifiedMetrics.cloudOpsTotal} CloudOps) ·{' '}
                  <strong className={qaFailedCount > 0 ? 'text-red-700' : 'text-emerald-800'}>
                    {qaFailedCount} falhas
                  </strong>
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setQaResults(runQaSuite())}
                  className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-full bg-[#820ad1] text-white text-xs font-semibold hover:bg-[#6807aa] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Play className="w-3.5 h-3.5" />
                  Executar testes limite
                </button>
                <button
                  type="button"
                  aria-expanded={showQaTable}
                  onClick={() => setShowQaTable((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-full border border-black/[0.1] bg-[#f7f7f9] text-xs font-semibold text-[#0d0d12] hover:bg-[#efeaf5] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>Ver auditoria completa dos {qaResults.length} testes</span>
                  <ChevronDown
                    className={`w-4 h-4 transition-transform ${showQaTable ? 'rotate-180' : ''}`}
                  />
                </button>
              </div>
            </div>

            {showQaTable && (
              <div className="border-t border-black/[0.06]">
                <div className="px-5 sm:px-6 py-4 bg-[#f7f7f9]/60 border-b border-black/[0.06] flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs text-[#5e5e66] tabular-nums">
                    Exibindo {filteredQaResults.length} de {qaResults.length} asserções determinísticas
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative flex-1 sm:flex-initial sm:w-56">
                      <Search className="w-3.5 h-3.5 text-[#73737c] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={qaQuery}
                        onChange={(e) => setQaQuery(e.target.value)}
                        placeholder="Buscar regra, ID ou cenário..."
                        aria-label="Filtrar suíte de QA"
                        className="w-full pl-8 pr-3 py-2 min-h-[38px] text-xs bg-white border border-black/[0.08] rounded-full focus:outline-none focus:ring-2 focus:ring-[#820ad1]"
                      />
                    </div>
                    <div className="inline-flex items-center p-1 bg-[#f2f2f6] rounded-full">
                      {([
                        { id: 'all' as const, label: 'Todos' },
                        { id: 'passed' as const, label: 'Aprovados' },
                        { id: 'failed' as const, label: 'Falhas' },
                      ]).map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => setQaFilter(f.id)}
                          className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                            qaFilter === f.id
                              ? 'bg-white text-[#0d0d12] shadow-sm'
                              : 'text-[#5e5e66] hover:text-[#0d0d12]'
                          }`}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {filteredQaResults.length === 0 ? (
                  <div className="p-10 text-center space-y-3">
                    <p className="text-sm font-medium text-[#0d0d12]">
                      Nenhum cenário de teste corresponde ao filtro atual.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setQaQuery('');
                        setQaFilter('all');
                      }}
                      className="px-4 py-2 rounded-full bg-[#f2f2f6] text-xs font-semibold text-[#0d0d12] hover:bg-[#e6e6eb] cursor-pointer"
                    >
                      Limpar filtros
                    </button>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left">
                      <thead className="bg-[#f7f7f9] text-[#5e5e66] border-b border-black/[0.06]">
                        <tr>
                          <th className="px-5 py-3 font-semibold">ID</th>
                          <th className="px-5 py-3 font-semibold">Agente</th>
                          <th className="px-5 py-3 font-semibold">Regra</th>
                          <th className="px-5 py-3 font-semibold">Cenário limite</th>
                          <th className="px-5 py-3 font-semibold">Esperado / Obtido</th>
                          <th className="px-5 py-3 font-semibold text-right">Resultado</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-black/[0.05]">
                        {filteredQaResults.map((tc) => (
                          <tr key={tc.id} className="hover:bg-[#f7f7f9]/80 transition-colors">
                            <td className="px-5 py-3 font-mono font-semibold text-[#0d0d12] tabular-nums whitespace-nowrap">
                              {tc.id}
                            </td>
                            <td className="px-5 py-3 text-[#3a3a40] whitespace-nowrap">{tc.agente}</td>
                            <td className="px-5 py-3 font-mono text-[#820ad1] whitespace-nowrap">
                              {tc.regra}
                            </td>
                            <td className="px-5 py-3 font-medium text-[#0d0d12]">{tc.nome}</td>
                            <td className="px-5 py-3 font-mono text-[#5e5e66] whitespace-nowrap">
                              {tc.esperado} → {tc.obtido}
                            </td>
                            <td className="px-5 py-3 text-right font-semibold whitespace-nowrap">
                              <span className={tc.passou ? 'text-emerald-800' : 'text-red-700'}>
                                {tc.passou ? 'Aprovado' : 'Falhou'}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Section 1: LGPD Consent & Audit Logs */}
      {section === 'auditoria' && (
        <div className="bg-white carelink-surface rounded-[28px] overflow-hidden">
          <div className="px-5 sm:px-6 py-5 border-b border-black/[0.06] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-base font-bold text-[#0d0d12]">
                Logs de consentimento LGPD e eventos operacionais (REQ-10)
              </h2>
              <p className="text-xs text-[#5e5e66] mt-0.5">
                Exportação CSV protegida contra fórmulas maliciosas (CWE-1236) e backup JSON sem segredos.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 sm:flex-initial sm:w-56">
                <Search className="w-3.5 h-3.5 text-[#73737c] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={auditQuery}
                  onChange={(e) => setAuditQuery(e.target.value)}
                  placeholder="Filtrar evento ou titular..."
                  aria-label="Filtrar logs LGPD"
                  className="w-full pl-8 pr-3 py-2 min-h-[38px] text-xs bg-[#f7f7f9] border border-black/[0.06] rounded-full focus:outline-none focus:ring-2 focus:ring-[#820ad1]"
                />
              </div>
              <button
                type="button"
                onClick={handleExportJsonBackup}
                className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[38px] rounded-full bg-white border border-black/[0.1] text-[#0d0d12] text-xs font-semibold hover:bg-[#f2f2f6] cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                Backup JSON
              </button>
              <button
                type="button"
                onClick={handleExportAuditCsv}
                className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[38px] rounded-full bg-[#820ad1] text-white text-xs font-semibold hover:bg-[#6807aa] cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                Exportar CSV seguro
              </button>
            </div>
          </div>

          <div className="px-5 sm:px-6 py-3.5 bg-[#f7f7f9] border-b border-black/[0.06] flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="text-[#3a3a40]">
              <strong className="text-[#0d0d12]">Retenção LGPD do bucket privado evidencias:</strong>{' '}
              30d após verificação · 7d após recusa · 0d em anonimização.{' '}
              <span className="font-mono font-semibold text-[#820ad1]">
                {purgeableEvidenceCount} anexo(s) elegível(is) para descarte
              </span>
            </div>
            <button
              type="button"
              disabled={purgeableEvidenceCount === 0}
              onClick={() => runGuardedAction('purge-evidence', onPurgeExpiredEvidence)}
              className="px-3.5 py-1.5 min-h-[36px] rounded-full bg-[#0d0d12] text-white font-semibold hover:bg-[#24242c] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
            >
              Executar descarte LGPD ({purgeableEvidenceCount})
            </button>
          </div>

          {filteredAuditLogs.length === 0 ? (
            <div className="p-10 text-center space-y-3">
              <p className="text-sm text-[#5e5e66]">
                {consentLogs.length === 0
                  ? 'Nenhum evento de consentimento registrado ainda.'
                  : 'Nenhum evento corresponde à busca informada.'}
              </p>
              {auditQuery && (
                <button
                  type="button"
                  onClick={() => setAuditQuery('')}
                  className="px-4 py-2 rounded-full bg-[#f2f2f6] text-xs font-semibold text-[#0d0d12] hover:bg-[#e6e6eb] cursor-pointer"
                >
                  Limpar busca
                </button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-[#f7f7f9] text-[#5e5e66] border-b border-black/[0.06]">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Evento</th>
                    <th className="px-5 py-3 font-semibold">Titular</th>
                    <th className="px-5 py-3 font-semibold">Termo</th>
                    <th className="px-5 py-3 font-semibold">Detalhe</th>
                    <th className="px-5 py-3 font-semibold text-right">Data</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/[0.05]">
                  {filteredAuditLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-[#f7f7f9]/80 transition-colors">
                      <td className="px-5 py-3 font-mono font-semibold text-[#820ad1] whitespace-nowrap">
                        {log.evento}
                      </td>
                      <td className="px-5 py-3 font-medium text-[#0d0d12] whitespace-nowrap">
                        {log.titular}
                      </td>
                      <td className="px-5 py-3 font-mono text-[#5e5e66] whitespace-nowrap">
                        {log.versaoTermo}
                      </td>
                      <td className="px-5 py-3 text-[#3a3a40]">{log.detalhe}</td>
                      <td className="px-5 py-3 text-right font-mono text-[#5e5e66] tabular-nums whitespace-nowrap">
                        {log.criadoEm}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Section 2: Coren-SP Queue */}
      {section === 'coren' && (
        <div className="bg-white carelink-surface rounded-[28px] overflow-hidden">
          <div className="px-5 sm:px-6 py-5 border-b border-black/[0.06] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-bold text-[#0d0d12]">
                Conferência manual de credenciais (Coren-SP / SIGEN)
              </h2>
              <p className="text-xs text-[#5e5e66] tabular-nums mt-0.5">
                {pendingPros.length} credenciais pendentes aguardando conferência editorial.
              </p>
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-[#73737c] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={corenQuery}
                onChange={(e) => setCorenQuery(e.target.value)}
                placeholder="Buscar profissional ou Coren..."
                aria-label="Buscar na fila Coren"
                className="w-full pl-8 pr-3 py-2 min-h-[38px] text-xs bg-[#f7f7f9] border border-black/[0.06] rounded-full focus:outline-none focus:ring-2 focus:ring-[#820ad1]"
              />
            </div>
          </div>
          {filteredPendingPros.length === 0 ? (
            <div className="p-10 text-center space-y-3">
              <p className="text-sm text-[#5e5e66]">
                {pendingPros.length === 0
                  ? 'Todas as credenciais enviadas já foram analisadas. Cadastre um novo perfil em "Perfil" para testar a fila.'
                  : 'Nenhum profissional pendente corresponde à busca informada.'}
              </p>
              {corenQuery && (
                <button
                  type="button"
                  onClick={() => setCorenQuery('')}
                  className="px-4 py-2 rounded-full bg-[#f2f2f6] text-xs font-semibold text-[#0d0d12] hover:bg-[#e6e6eb] cursor-pointer"
                >
                  Limpar busca
                </button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-[#f7f7f9] text-xs text-[#5e5e66] border-b border-black/[0.06]">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Profissional</th>
                    <th className="px-5 py-3 font-semibold">Categoria</th>
                    <th className="px-5 py-3 font-semibold">Coren / Arquivo</th>
                    <th className="px-5 py-3 font-semibold">Motivo (se recusar)</th>
                    <th className="px-5 py-3 font-semibold text-right">Ação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/[0.05]">
                  {filteredPendingPros.map((pro) => {
                    const selectedReason = rejectReasons[pro.id] || REJECTION_REASONS[0];
                    const checklist = evaluateAssistedCredentialChecklist({
                      categoria: pro.categoria,
                      corenNumero: pro.corenNumero,
                      evidenciaNomeArquivo: pro.evidenciaNomeArquivo,
                      hasValidAvatar: Boolean(pro.avatarUrl?.trim()),
                      isSuspendedOrBlocked: Boolean(
                        pro.suspensoPreventivo || pro.bloqueadoPorModeracao
                      ),
                    });
                    return (
                      <tr key={pro.id} className="hover:bg-[#f7f7f9]/80 transition-colors">
                        <td className="px-5 py-4 font-semibold text-[#0d0d12]">
                          <div>{pro.nomePublico}</div>
                          <div className="mt-1.5 flex flex-wrap items-center gap-1 text-[10px] font-medium">
                            <span
                              className={`px-2 py-0.5 rounded-full tabular-nums ${
                                checklist.recomendacao === 'pronto_para_aprovar'
                                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                  : checklist.recomendacao === 'solicitar_reenvio'
                                  ? 'bg-red-50 text-red-800 border border-red-200'
                                  : 'bg-amber-50 text-amber-800 border border-amber-200'
                              }`}
                            >
                              Prontidão {checklist.scoreProntidao}% · revisão humana
                            </span>
                            {checklist.itens
                              .filter((item) => item.status !== 'ok')
                              .slice(0, 2)
                              .map((item) => (
                                <span
                                  key={item.id}
                                  title={item.detalhe}
                                  className="px-2 py-0.5 rounded-full bg-[#f7f7f9] text-[#5e5e66] border border-black/[0.06]"
                                >
                                  {item.label}
                                </span>
                              ))}
                          </div>
                        </td>
                        <td className="px-5 py-4 text-xs text-[#3a3a40]">
                          {CATEGORY_LABELS[pro.categoria]}
                        </td>
                        <td className="px-5 py-4">
                          <div className="font-mono text-xs text-[#3a3a40] tabular-nums">
                            {pro.corenNumero ||
                              (pro.cuidadorDocTipo === 'registro_experiencia_mei'
                                ? 'Cuidador · Experiência/MEI'
                                : pro.cuidadorDocTipo === 'certificado_curso'
                                ? 'Cuidador · Certificado ≥ 160h'
                                : 'Isento (Cuidador)')}
                          </div>
                          <div className="font-mono text-[11px] text-[#5e5e66]">
                            {pro.evidenciaNomeArquivo || 'anexo-pendente.pdf'}
                          </div>
                        </td>
                        <td className="px-5 py-4">
                          <select
                            value={selectedReason}
                            onChange={(e) =>
                              setRejectReasons((prev) => ({ ...prev, [pro.id]: e.target.value }))
                            }
                            aria-label={`Motivo de recusa para ${pro.nomePublico}`}
                            className="w-full max-w-[230px] px-3 py-2 text-xs bg-[#f7f7f9] border border-black/[0.08] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#820ad1]"
                          >
                            {REJECTION_REASONS.map((r) => (
                              <option key={r} value={r}>
                                {r}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="px-5 py-4 text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              disabled={busyActionKey === `approve-${pro.id}`}
                              onClick={() =>
                                runGuardedAction(`approve-${pro.id}`, () =>
                                  onApproveCredential(pro.id)
                                )
                              }
                              className="inline-flex items-center gap-1 px-3.5 py-2 min-h-[38px] rounded-full bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Aprovar
                            </button>
                            <button
                              type="button"
                              disabled={busyActionKey === `reject-${pro.id}`}
                              onClick={() =>
                                runGuardedAction(`reject-${pro.id}`, () =>
                                  onRejectCredential(pro.id, selectedReason)
                                )
                              }
                              className="inline-flex items-center gap-1 px-3.5 py-2 min-h-[38px] rounded-full bg-white border border-black/[0.1] text-[#3a3a40] text-xs font-semibold hover:bg-[#f2f2f6] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              Recusar
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Section 3: Outbox WhatsApp */}
      {section === 'outbox' && (
        <div className="space-y-4">
          <div className="bg-white carelink-surface rounded-[28px] p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <h2 className="font-display text-base font-bold text-[#0d0d12]">
                Outbox transacional app.saida (Cron 1 min · backoff exponencial)
              </h2>
              <p className="text-xs text-[#5e5e66]">
                Templates Utility sem expor texto do chat. Falhas avançam +2 min → +4 min → falha definitiva (3/3).
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onToggleFeatureFlag('whatsappEnabled')}
                className={`inline-flex items-center gap-1.5 px-4 py-2 min-h-[38px] rounded-full text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                  featureFlags.whatsappEnabled
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : 'bg-red-50 border-red-200 text-red-900'
                }`}
              >
                Kill Switch: {featureFlags.whatsappEnabled ? 'Ativo' : 'Pausado'}
              </button>
              <button
                type="button"
                onClick={onRunOutboxBatch}
                disabled={!featureFlags.whatsappEnabled || pendingOutbox === 0}
                className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[38px] rounded-full bg-[#820ad1] text-white text-xs font-semibold hover:bg-[#6807aa] disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap"
              >
                <Play className="w-3.5 h-3.5" />
                Processar lote ({pendingOutbox})
              </button>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div
              className={`flex-1 rounded-2xl border px-5 py-3.5 text-xs flex flex-wrap items-center justify-between gap-2 ${
                outboxSla.healthy
                  ? 'bg-emerald-50/90 border-emerald-200 text-emerald-900'
                  : 'bg-amber-50 border-amber-200 text-amber-950'
              }`}
            >
              <span className="font-semibold">
                {outboxSla.healthy
                  ? `SLA Outbox saudável · Taxa de falha DLQ: ${outboxSla.failureRatePct}%`
                  : `Alerta operacional Outbox: ${outboxSla.anomalies.join(' · ')}`}
              </span>
              <span className="font-mono tabular-nums">
                {outboxSla.sent} enviados · {outboxSla.pending} pendentes · {outboxSla.failed} DLQ
              </span>
            </div>

            <div className="inline-flex items-center p-1 bg-white carelink-surface rounded-full self-start sm:self-auto">
              {([
                { id: 'all' as const, label: 'Todos' },
                { id: 'pending' as const, label: 'Pendentes' },
                { id: 'sent' as const, label: 'Enviados' },
                { id: 'failed' as const, label: 'Falhas' },
              ]).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setOutboxFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    outboxFilter === tab.id
                      ? 'bg-[#0d0d12] text-white'
                      : 'text-[#5e5e66] hover:text-[#0d0d12]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white carelink-surface rounded-[28px] overflow-x-auto">
            {filteredOutbox.length === 0 ? (
              <div className="p-10 text-center space-y-3">
                <p className="text-sm text-[#5e5e66]">
                  Nenhum item encontrado com o status selecionado no Outbox.
                </p>
                {outboxFilter !== 'all' && (
                  <button
                    type="button"
                    onClick={() => setOutboxFilter('all')}
                    className="px-4 py-2 rounded-full bg-[#f2f2f6] text-xs font-semibold text-[#0d0d12] hover:bg-[#e6e6eb] cursor-pointer"
                  >
                    Mostrar todos
                  </button>
                )}
              </div>
            ) : (
              <table className="w-full text-sm text-left">
                <thead className="bg-[#f7f7f9] text-xs text-[#5e5e66] border-b border-black/[0.06]">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Evento</th>
                    <th className="px-5 py-3 font-semibold">Destinatário</th>
                    <th className="px-5 py-3 font-semibold">Tentativas / Backoff</th>
                    <th className="px-5 py-3 font-semibold">Status</th>
                    <th className="px-5 py-3 font-semibold text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/[0.05]">
                  {filteredOutbox.map((item) => (
                    <tr key={item.id} className="hover:bg-[#f7f7f9]/80 transition-colors">
                      <td className="px-5 py-3.5 font-mono text-xs text-[#0d0d12] whitespace-nowrap">
                        <div>{item.evento}</div>
                        <div className="text-[10px] text-[#5e5e66]">{item.chaveIdempotencia}</div>
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="font-medium text-[#0d0d12] text-xs">{item.destinatario}</div>
                        <div className="text-xs text-[#5e5e66]">{item.resumoSemConteudo}</div>
                        {item.ultimoErro && (
                          <div className="text-[11px] text-red-700 mt-0.5 flex items-center gap-1">
                            <AlertTriangle className="w-3 h-3 shrink-0" />
                            <span>{item.ultimoErro}</span>
                          </div>
                        )}
                      </td>
                      <td className="px-5 py-3.5 font-mono text-xs text-[#3a3a40] tabular-nums whitespace-nowrap">
                        <div>{item.tentativas}/3</div>
                        {item.proximaTentativaLabel && (
                          <div className="text-[11px] text-[#5e5e66]">
                            {item.proximaTentativaLabel}
                          </div>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-xs font-semibold whitespace-nowrap">
                        <span
                          className={
                            item.status === 'sent'
                              ? 'text-emerald-800'
                              : item.status === 'failed'
                              ? 'text-red-700'
                              : 'text-amber-800'
                          }
                        >
                          {item.status === 'sent'
                            ? 'Enviado'
                            : item.status === 'failed'
                            ? 'Falha (3/3)'
                            : 'Pendente'}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        {item.status === 'pending' && (
                          <button
                            type="button"
                            onClick={() => onSimulateOutboxFailure(item.id)}
                            className="px-3.5 py-1.5 min-h-[36px] rounded-full border border-amber-300 bg-amber-50 text-amber-900 text-xs font-semibold hover:bg-amber-100 cursor-pointer"
                          >
                            Simular HTTP 503
                          </button>
                        )}
                        {item.status === 'failed' && (
                          <button
                            type="button"
                            onClick={() => onRequeueOutboxItem(item.id)}
                            className="px-3.5 py-1.5 min-h-[36px] rounded-full border border-black/[0.1] bg-white text-[#0d0d12] text-xs font-semibold hover:bg-[#f2f2f6] cursor-pointer"
                          >
                            Reenfileirar falha
                          </button>
                        )}
                        {item.status === 'sent' && (
                          <span className="font-mono text-xs text-[#5e5e66] tabular-nums">
                            {item.criadoEm}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* Section 4: Moderation Reports & CL-17 Review Withdrawal */}
      {section === 'denuncias' && (
        <div className="space-y-6">
          <div className="bg-white carelink-surface rounded-[28px] overflow-hidden">
            <div className="px-5 sm:px-6 py-5 border-b border-black/[0.06] flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-bold text-[#0d0d12]">
                  Fila de moderação e anti-fraude (REQ-09)
                </h2>
                <p className="text-xs text-[#5e5e66] tabular-nums mt-0.5">
                  {openReports} denúncias em aberto · {reports.length - openReports} resolvidas
                </p>
              </div>
              <div className="inline-flex items-center p-1 bg-[#f2f2f6] rounded-full">
                {([
                  { id: 'all' as const, label: 'Todas' },
                  { id: 'aberta' as const, label: 'Abertas' },
                  { id: 'resolvida' as const, label: 'Resolvidas' },
                ]).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setReportFilter(f.id)}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      reportFilter === f.id
                        ? 'bg-white text-[#0d0d12] shadow-sm'
                        : 'text-[#5e5e66] hover:text-[#0d0d12]'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>
            {filteredReports.length === 0 ? (
              <div className="p-10 text-center space-y-3">
                <p className="text-sm text-[#5e5e66]">
                  {reports.length === 0
                    ? 'Nenhuma denúncia registrada.'
                    : 'Nenhuma denúncia corresponde ao filtro selecionado.'}
                </p>
                {reportFilter !== 'all' && (
                  <button
                    type="button"
                    onClick={() => setReportFilter('all')}
                    className="px-4 py-2 rounded-full bg-[#f2f2f6] text-xs font-semibold text-[#0d0d12] hover:bg-[#e6e6eb] cursor-pointer"
                  >
                    Ver todas
                  </button>
                )}
              </div>
            ) : (
              <div className="divide-y divide-black/[0.05]">
                {filteredReports.map((rep) => {
                  const escalation = rep.alvoId
                    ? evaluateModerationEscalation({ reports, targetId: rep.alvoId })
                    : { openReportsForTarget: 0, autoSuspendRecommended: false, pjDisguisedRisk: false };
                  return (
                  <div
                    key={rep.id}
                    className="p-5 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-xs text-[#5e5e66] font-mono">
                          {rep.alvoTipo} · {rep.criadoEm} · por {rep.autorNome}
                        </p>
                        {rep.status === 'aberta' && escalation.autoSuspendRecommended && (
                          <span className="px-2 py-0.5 rounded-full bg-red-100 text-red-900 text-[11px] font-semibold">
                            Limiar ≥ 3 denúncias ({escalation.openReportsForTarget})
                          </span>
                        )}
                      </div>
                      <p className="text-sm font-bold text-[#0d0d12]">{rep.alvoNome}</p>
                      <p className="text-sm text-[#3a3a40]">{rep.motivo}</p>
                      <p className="text-xs text-[#5e5e66]">{rep.detalhes}</p>
                    </div>
                    <div className="shrink-0 flex flex-wrap items-center gap-2">
                      {rep.status === 'aberta' ? (
                        <>
                          {rep.alvoId && (
                            <button
                              type="button"
                              disabled={busyActionKey === `suspend-${rep.id}`}
                              onClick={() =>
                                runGuardedAction(`suspend-${rep.id}`, () =>
                                  onSuspendFromReport(rep.id)
                                )
                              }
                              className="px-4 py-2 min-h-[38px] rounded-full bg-red-700 text-white text-xs font-semibold hover:bg-red-800 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
                            >
                              Suspender perfil
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={busyActionKey === `resolve-${rep.id}`}
                            onClick={() =>
                              runGuardedAction(`resolve-${rep.id}`, () =>
                                onResolveReport(rep.id)
                              )
                            }
                            className="px-4 py-2 min-h-[38px] rounded-full bg-[#820ad1] text-white text-xs font-semibold hover:bg-[#6807aa] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
                          >
                            Marcar como resolvida
                          </button>
                        </>
                      ) : (
                        <span className="text-xs font-semibold text-emerald-800">Resolvida</span>
                      )}
                    </div>
                  </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* CL-17 Review Moderation */}
          <div className="bg-white carelink-surface rounded-[28px] overflow-hidden">
            <div className="px-5 sm:px-6 py-5 border-b border-black/[0.06] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-bold text-[#0d0d12]">
                  Avaliações ativas · retirada auditada (CL-17)
                </h2>
                <p className="text-xs text-[#5e5e66] mt-0.5">
                  Retirar uma avaliação recalcula imediatamente a nota média e o Selo de Recomendação no diretório.
                </p>
              </div>
              <input
                type="text"
                value={withdrawReason}
                onChange={(e) => setWithdrawReason(e.target.value)}
                aria-label="Motivo de retirada CL-17"
                placeholder="Motivo auditado CL-17..."
                className="px-3.5 py-2 min-h-[38px] text-xs bg-[#f7f7f9] border border-black/[0.06] rounded-full w-full sm:w-72 focus:outline-none focus:ring-2 focus:ring-[#820ad1]"
              />
            </div>

            {activeReviewsFlat.length === 0 ? (
              <div className="p-8 text-center text-sm text-[#5e5e66]">
                Nenhuma avaliação ativa disponível.
              </div>
            ) : (
              <div className="divide-y divide-black/[0.05]">
                {activeReviewsFlat.map(({ pro, rev }) => (
                  <div
                    key={rev.id}
                    className="px-5 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-[#0d0d12]">{pro.nomePublico}</span>
                        <span className="text-[#5e5e66]">← {rev.autorNome}</span>
                        <span className="font-mono font-semibold text-[#0d0d12] inline-flex items-center gap-0.5 tabular-nums">
                          <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                          {rev.nota.toFixed(1)}
                        </span>
                        {rev.contestada && (
                          <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 font-semibold">
                            Contestada
                          </span>
                        )}
                      </div>
                      <p className="text-[#3a3a40] leading-relaxed">{rev.elogio}</p>
                      {rev.contestada && rev.contestacaoMotivo && (
                        <p className="text-[11px] text-amber-900 bg-amber-50 border border-amber-200 rounded-xl px-3 py-1.5">
                          Motivo da contestação: {rev.contestacaoMotivo}
                        </p>
                      )}
                    </div>
                    <div className="shrink-0 flex flex-wrap items-center gap-2">
                      {rev.contestada && (
                        <button
                          type="button"
                          disabled={busyActionKey === `dismiss-${rev.id}`}
                          onClick={() =>
                            runGuardedAction(`dismiss-${rev.id}`, () =>
                              onDismissReviewContestation(pro.id, rev.id)
                            )
                          }
                          className="px-3.5 py-2 min-h-[38px] rounded-full border border-black/[0.1] bg-white text-[#0d0d12] font-semibold hover:bg-[#f2f2f6] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
                        >
                          Indeferir contestação
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={
                          withdrawReason.trim().length < 5 || busyActionKey === `cl17-${rev.id}`
                        }
                        onClick={() =>
                          runGuardedAction(`cl17-${rev.id}`, () =>
                            onWithdrawReviewCL17(pro.id, rev.id, withdrawReason)
                          )
                        }
                        className="px-4 py-2 min-h-[38px] rounded-full border border-red-200 bg-red-50 text-red-900 font-semibold hover:bg-red-100 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
                      >
                        Retirar (CL-17)
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Suspension Appeals & Reinstatement Queue (REQ-09) */}
          <div className="bg-white carelink-surface rounded-[28px] overflow-hidden">
            <div className="px-5 sm:px-6 py-5 border-b border-black/[0.06]">
              <h2 className="font-display text-base font-bold text-[#0d0d12]">
                Contas suspensas e recursos formais (REQ-09)
              </h2>
              <p className="text-xs text-[#5e5e66] mt-0.5 tabular-nums">
                {suspendedPros.length} perfis suspensos preventivamente ·{' '}
                {suspendedPros.filter((p) => p.apelacaoPendente).length} com recurso protocolado
              </p>
            </div>
            {suspendedPros.length === 0 ? (
              <div className="p-8 text-center text-sm text-[#5e5e66]">
                Nenhum perfil suspenso preventivamente no momento.
              </div>
            ) : (
              <div className="divide-y divide-black/[0.05]">
                {suspendedPros.map((pro) => (
                  <div
                    key={pro.id}
                    className="px-5 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-[#0d0d12]">{pro.nomePublico}</span>
                        <span className="font-mono text-[#5e5e66]">/p/{pro.slug}</span>
                        {pro.apelacaoPendente && (
                          <span className="px-2 py-0.5 rounded-full bg-[#f6eefc] text-[#6807aa] font-semibold">
                            Recurso aberto
                          </span>
                        )}
                        {pro.bloqueadoPorModeracao && (
                          <span className="px-2 py-0.5 rounded-full bg-red-100 text-red-900 font-semibold">
                            Documento bloqueado
                          </span>
                        )}
                      </div>
                      {pro.apelacaoMotivo && (
                        <p className="text-[#3a3a40]">Recurso: {pro.apelacaoMotivo}</p>
                      )}
                    </div>
                    <div className="shrink-0 flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={busyActionKey === `appeal-ok-${pro.id}`}
                        onClick={() =>
                          runGuardedAction(`appeal-ok-${pro.id}`, () =>
                            onResolveSuspensionAppeal(pro.id, 'deferir_reativar')
                          )
                        }
                        className="px-3.5 py-2 min-h-[38px] rounded-full bg-emerald-700 text-white font-semibold hover:bg-emerald-800 disabled:opacity-45 cursor-pointer whitespace-nowrap"
                      >
                        Reativar perfil
                      </button>
                      {!pro.bloqueadoPorModeracao && (
                        <button
                          type="button"
                          disabled={busyActionKey === `appeal-ban-${pro.id}`}
                          onClick={() =>
                            runGuardedAction(`appeal-ban-${pro.id}`, () =>
                              onResolveSuspensionAppeal(pro.id, 'indeferir_manter', true)
                            )
                          }
                          className="px-3.5 py-2 min-h-[38px] rounded-full border border-red-200 bg-red-50 text-red-900 font-semibold hover:bg-red-100 disabled:opacity-45 cursor-pointer whitespace-nowrap"
                        >
                          Manter e bloquear doc
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Section 5: REQ-01..11 & A1..A18 */}
      {section === 'requisitos' && (
        <div className="space-y-8">
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-[#0d0d12]">
                  Caderno de requisitos ({detailedReqCount}/{REQUIREMENTS_LIST.length} em nível atômico)
                </h2>
                <p className="text-xs text-[#5e5e66]">
                  Consolidado diretamente da Base de Conhecimento CareLink SP.
                </p>
              </div>
              <div className="relative w-full sm:w-72">
                <Search className="w-3.5 h-3.5 text-[#73737c] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={reqQuery}
                  onChange={(e) => setReqQuery(e.target.value)}
                  placeholder="Filtrar REQ..."
                  aria-label="Filtrar requisitos"
                  className="w-full pl-9 pr-3 py-2 min-h-[38px] text-xs bg-white border border-black/[0.08] rounded-full focus:outline-none focus:ring-2 focus:ring-[#820ad1]"
                />
              </div>
            </div>

            <div className="bg-white carelink-surface rounded-[28px] overflow-x-auto">
              {filteredReqs.length === 0 ? (
                <div className="p-10 text-center space-y-3">
                  <p className="text-sm text-[#5e5e66]">
                    Nenhum requisito encontrado para &ldquo;{reqQuery}&rdquo;.
                  </p>
                  <button
                    type="button"
                    onClick={() => setReqQuery('')}
                    className="px-4 py-2 rounded-full bg-[#f2f2f6] text-xs font-semibold text-[#0d0d12] hover:bg-[#e6e6eb] cursor-pointer"
                  >
                    Limpar filtro
                  </button>
                </div>
              ) : (
                <table className="w-full text-sm text-left">
                  <thead className="bg-[#f7f7f9] text-xs text-[#5e5e66] border-b border-black/[0.06]">
                    <tr>
                      <th className="px-5 py-3 font-semibold">Código</th>
                      <th className="px-5 py-3 font-semibold">Requisito</th>
                      <th className="px-5 py-3 font-semibold">Status</th>
                      <th className="px-5 py-3 font-semibold">Destaque técnico</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-black/[0.05]">
                    {filteredReqs.map((r) => (
                      <tr key={r.id} className="hover:bg-[#f7f7f9]/80 transition-colors">
                        <td className="px-5 py-3.5 font-mono text-xs font-semibold text-[#0d0d12] whitespace-nowrap">
                          {r.codigo}
                        </td>
                        <td className="px-5 py-3.5">
                          <div className="font-semibold text-[#0d0d12]">{r.titulo}</div>
                          <div className="text-xs text-[#5e5e66] mt-0.5">{r.resumo}</div>
                        </td>
                        <td className="px-5 py-3.5 text-xs font-semibold whitespace-nowrap">
                          <span
                            className={
                              r.status === 'detalhado' ? 'text-[#820ad1]' : 'text-amber-800'
                            }
                          >
                            {r.status === 'detalhado' ? 'Atômico' : 'Em escopo'}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 font-mono text-[11px] text-[#5e5e66]">
                          {r.destaqueTecnico}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>

          <div className="space-y-3">
            <h2 className="font-display text-lg font-bold text-[#0d0d12]">
              Controles de segurança por desenho (A1–A18)
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {SECURITY_CONTROLS.map((sec) => (
                <div
                  key={sec.id}
                  className="bg-white carelink-surface rounded-[22px] p-4 sm:p-5 space-y-1.5"
                >
                  <p className="font-mono text-xs font-semibold text-[#820ad1]">{sec.id}</p>
                  <p className="text-xs font-semibold text-[#0d0d12]">{sec.risco}</p>
                  <p className="text-xs text-[#5e5e66] leading-relaxed">{sec.mitigacao}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
