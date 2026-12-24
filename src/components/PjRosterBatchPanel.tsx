import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  ClipboardList,
  Clock,
  Download,
  FileText,
  MessageSquare,
  Plus,
  Printer,
  Send,
  ShieldCheck,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { useEffect } from 'react';
import { AREAS_CATALOG, MACRO_ZONES, SPECIALTIES_CATALOG } from '../data/seedData';
import {
  buildPjOperationalDossierCsv,
  buildPjOperationalDossierReport,
  CATEGORY_LABELS,
  computeMetrics,
  getWeeklyShiftFlags,
  SHIFT_PROPOSAL_WINDOWS,
} from '../lib/carelinkRules';
import { carelinkApi } from '../lib/carelinkApi';
import { computeGapTransparencyTimer } from '../lib/shiftProtocol';
import { useFocusTrap } from '../lib/useFocusTrap';
import {
  buildPjBatchInvitePlan,
  buildPjWeeklyCoverageGrid,
  computePjBatchFunnelMetrics,
  createDefaultPjUnits,
  PJ_ROSTER_PRESETS,
  PJ_UNIT_ROLE_LABELS,
  summarizePjBatchResponses,
} from '../lib/cycleAndOpsEngine';
import type {
  Conversation,
  CurrentActor,
  EmergencyCoverageCascadeResult,
  MacroZoneId,
  PjOrganizationUnit,
  PjRosterAssignments,
  PjRosterListId,
  PjUnitRole,
  PublicProfessionalCard,
  ShiftProposalWindow,
  StructuredShiftProposal,
} from '../types/carelink';

interface PjRosterBatchPanelProps {
  actor: CurrentActor;
  professionals: PublicProfessionalCard[];
  favoriteIds: string[];
  rosters: PjRosterAssignments;
  conversations: Conversation[];
  onToggleRosterMember: (listId: PjRosterListId, profileId: string) => void;
  onDispatchBatchInvite: (params: {
    listId: PjRosterListId;
    targets: PublicProfessionalCard[];
    proposal: StructuredShiftProposal;
    messageText: string;
    excludedCaregiversCount: number;
  }) => void;
  onOpenConversation?: (conversationId: string) => void;
  onOpenCheckoutPj?: () => void;
  pjUnits?: PjOrganizationUnit[];
  onPjUnitsChange?: (nextUnits: PjOrganizationUnit[]) => void;
}

export function PjRosterBatchPanel({
  actor,
  professionals,
  favoriteIds,
  rosters,
  conversations,
  onToggleRosterMember,
  onDispatchBatchInvite,
  onOpenConversation,
  onOpenCheckoutPj,
  pjUnits: controlledPjUnits,
  onPjUnitsChange,
}: PjRosterBatchPanelProps) {
  const [activeListId, setActiveListId] = useState<PjRosterListId>('plantao_noturno');
  const [showBatchDrawer, setShowBatchDrawer] = useState(false);
  const [showManageMembers, setShowManageMembers] = useState(false);

  const activePreset =
    PJ_ROSTER_PRESETS.find((p) => p.id === activeListId) ?? PJ_ROSTER_PRESETS[0];

  const [areaId, setAreaId] = useState<string>(AREAS_CATALOG[0]?.id ?? 'sp-zs-moema');
  const [janela, setJanela] = useState<ShiftProposalWindow>(activePreset.defaultWindow);
  const [dataIso, setDataIso] = useState<string>(() =>
    new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
  );
  const [valorBrl, setValorBrl] = useState<string>(String(activePreset.defaultValorBrl));
  const [selectedSpecId, setSelectedSpecId] = useState<string>('');
  const [exigeCoren, setExigeCoren] = useState<boolean>(activePreset.defaultExigeCoren);
  const [observacoes, setObservacoes] = useState<string>('');
  const [triageZona, setTriageZona] = useState<'todas' | MacroZoneId>('todas');
  const [triageTurno, setTriageTurno] = useState<'todos' | 'diurno' | 'noturno' | 'fim_de_semana'>('todos');
  const [triageVerifiedOnly, setTriageVerifiedOnly] = useState(false);
  const [triageHighlightOnly, setTriageHighlightOnly] = useState(false);
  const [dispatchFeedback, setDispatchFeedback] = useState<{
    kind: 'ok' | 'error';
    text: string;
  } | null>(null);

  const [showEmergencyModal, setShowEmergencyModal] = useState(false);
  const [emergencyLoading, setEmergencyLoading] = useState(false);
  const [emergencyResult, setEmergencyResult] = useState<EmergencyCoverageCascadeResult | null>(null);
  const [emergencyPoloId, setEmergencyPoloId] = useState<string>('sp-zs-moema');
  const [emergencyTurno, setEmergencyTurno] = useState<'diurno' | 'noturno' | 'qualquer'>('diurno');
  const [showUnitsPanel, setShowUnitsPanel] = useState(false);
  const [internalPjUnits, setInternalPjUnits] = useState<PjOrganizationUnit[]>(() =>
    createDefaultPjUnits(actor.id)
  );
  const pjUnits = controlledPjUnits ?? internalPjUnits;
  const setPjUnits = (updater: (prev: PjOrganizationUnit[]) => PjOrganizationUnit[]) => {
    const next = updater(pjUnits);
    if (onPjUnitsChange) {
      onPjUnitsChange(next);
    } else {
      setInternalPjUnits(next);
    }
  };
  const [activeUnitId, setActiveUnitId] = useState<string>(() =>
    (controlledPjUnits ?? createDefaultPjUnits(actor.id))[0]?.id ?? ''
  );
  const [newUnitName, setNewUnitName] = useState('');
  const [newUnitAreaId, setNewUnitAreaId] = useState('sp-zs-moema');
  const [newUnitManager, setNewUnitManager] = useState('');
  const [newUnitRole, setNewUnitRole] = useState<PjUnitRole>('coordenador_unidade');
  const [unitFeedback, setUnitFeedback] = useState<string | null>(null);
  const [emergencyExigeCoren, setEmergencyExigeCoren] = useState<boolean>(false);
  const [emergencyError, setEmergencyError] = useState<string | null>(null);
  const [emergencyOpenedAtIso, setEmergencyOpenedAtIso] = useState<string | null>(null);
  const [emergencyTickNowMs, setEmergencyTickNowMs] = useState<number>(() => Date.now());
  const [showDossierModal, setShowDossierModal] = useState<boolean>(false);

  const emergencyTrapRef = useFocusTrap<HTMLDivElement>(showEmergencyModal, () =>
    setShowEmergencyModal(false)
  );
  const dossierTrapRef = useFocusTrap<HTMLDivElement>(showDossierModal, () =>
    setShowDossierModal(false)
  );

  useEffect(() => {
    if (!showEmergencyModal || !emergencyOpenedAtIso) return;
    const id = window.setInterval(() => setEmergencyTickNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [showEmergencyModal, emergencyOpenedAtIso]);

  const gapTimer = useMemo(() => {
    if (!emergencyOpenedAtIso) return null;
    const totalMobilizados = emergencyResult?.totalCandidatos ?? 0;
    const respostasRecebidas = Math.min(
      totalMobilizados,
      conversations.filter((c) => c.contratanteTipo === 'company_pj' && c.acordoStatus === 'confirmado').length
    );
    return computeGapTransparencyTimer({
      aberturaEmIso: emergencyOpenedAtIso,
      nowMs: emergencyTickNowMs,
      totalMobilizados,
      respostasRecebidas,
    });
  }, [emergencyOpenedAtIso, emergencyTickNowMs, emergencyResult, conversations]);

  const pjDossier = useMemo(
    () =>
      buildPjOperationalDossierReport({
        organizacaoId: actor.id || 'pj-local',
        organizacaoNome: actor.nome || 'Instituição Parceira CareLink',
        periodoLabel: 'Últimos 30 dias',
        conversations,
        profiles: professionals.map((p) => ({
          ...p,
          nomeCompleto: p.nomePublico,
          corenNumero: '',
          evidenciaNomeArquivo: undefined,
          evidenciaVerificadaEmIso: undefined,
          evidenciaDescartadaLgpd: true,
          ultimoMotivoRejeicao: undefined,
          carenciaDiasRestantes: 0,
        })),
        areasCatalog: AREAS_CATALOG,
      }),
    [actor.id, actor.nome, conversations, professionals]
  );

  const handleDownloadDossierCsv = () => {
    const csv = buildPjOperationalDossierCsv(pjDossier);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `dossie-cobertura-carelink-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    setDispatchFeedback({
      kind: 'ok',
      text: 'Dossiê operacional exportado. Arquivo protegido contra fórmulas e sem dados pessoais sensíveis. Anexe como apoio à conferência interna.',
    });
  };

  const handleRunEmergencyCascade = async (overrideParams?: {
    poloId?: string;
    turno?: 'diurno' | 'noturno' | 'qualquer';
    exigeCoren?: boolean;
  }) => {
    setEmergencyLoading(true);
    setEmergencyError(null);
    try {
      const res = await carelinkApi.requestEmergencyCascade({
        actor,
        poloId: overrideParams?.poloId ?? emergencyPoloId,
        turno: overrideParams?.turno ?? emergencyTurno,
        exigeCoren: overrideParams?.exigeCoren ?? emergencyExigeCoren,
      });
      if (!res.ok) {
        setEmergencyError(res.userMessage || res.code || 'Não foi possível acionar a cascata emergencial.');
      } else if (res.cascata) {
        setEmergencyResult(res.cascata);
      }
    } catch {
      setEmergencyError('Falha temporária ao mobilizar rede emergencial.');
    } finally {
      setEmergencyLoading(false);
    }
  };

  const selectedSpecialty = useMemo(
    () => SPECIALTIES_CATALOG.find((s) => s.id === selectedSpecId) ?? null,
    [selectedSpecId]
  );
  const effectiveExigeCoren = Boolean(exigeCoren || selectedSpecialty?.exigeCoren);

  const activeMemberIds = rosters[activeListId] ?? [];

  const activeMembers = useMemo(
    () =>
      activeMemberIds
        .map((id) => professionals.find((p) => p.id === id))
        .filter((p): p is PublicProfessionalCard => Boolean(p)),
    [activeMemberIds, professionals]
  );

  // Candidate pool for adding to lists: triage filters (zona, turno, verificados, destaque) + favorites first
  const candidatePool = useMemo(() => {
    const favSet = new Set(favoriteIds);
    const areaZoneMap = new Map(AREAS_CATALOG.map((a) => [a.id, a.zonaMacro]));
    return [...professionals]
      .filter((p) => {
        if (!p.publicado || p.anonimizadoLgpd || p.suspensoPreventivo) return false;
        if (triageVerifiedOnly && p.statusVerificacao !== 'verificado') return false;
        if (triageHighlightOnly && !computeMetrics(p).seloRecomendacao) return false;
        if (triageZona !== 'todas') {
          const allAreas = [p.areaPrincipalId, ...p.areasSecundariasIds];
          if (!allAreas.some((aid) => areaZoneMap.get(aid) === triageZona)) return false;
        }
        if (triageTurno !== 'todos') {
          const flags = getWeeklyShiftFlags(p);
          if (!flags[triageTurno]) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const af = favSet.has(a.id) ? 1 : 0;
        const bf = favSet.has(b.id) ? 1 : 0;
        if (bf !== af) return bf - af;
        const ar = computeMetrics(a).seloRecomendacao ? 1 : 0;
        const br = computeMetrics(b).seloRecomendacao ? 1 : 0;
        return br - ar;
      })
      .slice(0, 24);
  }, [professionals, favoriteIds, triageZona, triageTurno, triageVerifiedOnly, triageHighlightOnly]);

  const previewPlan = useMemo(
    () =>
      buildPjBatchInvitePlan({
        listId: activeListId,
        memberIds: activeMemberIds,
        professionals,
        actor,
        areaId,
        janela,
        dataIso,
        valorReferenciaBrl: Number(valorBrl),
        exigeCoren: effectiveExigeCoren,
        especialidadesIds: selectedSpecId ? [selectedSpecId] : [],
        observacoes,
      }),
    [
      activeListId,
      activeMemberIds,
      professionals,
      actor,
      areaId,
      janela,
      dataIso,
      valorBrl,
      effectiveExigeCoren,
      selectedSpecId,
      observacoes,
    ]
  );

  const responseSummary = useMemo(
    () => summarizePjBatchResponses({ conversations, professionals }),
    [conversations, professionals]
  );

  const weeklyGrid = useMemo(
    () =>
      buildPjWeeklyCoverageGrid({
        conversations,
        professionals,
        favoriteIds,
        rosterMemberIds: activeMemberIds,
      }),
    [conversations, professionals, favoriteIds, activeMemberIds]
  );

  const selectList = (nextId: PjRosterListId) => {
    setActiveListId(nextId);
    const meta = PJ_ROSTER_PRESETS.find((p) => p.id === nextId) ?? PJ_ROSTER_PRESETS[0];
    setJanela(meta.defaultWindow);
    setValorBrl(String(meta.defaultValorBrl));
    setExigeCoren(meta.defaultExigeCoren);
    setSelectedSpecId('');
    setDispatchFeedback(null);
  };

  const handleConfirmBatch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!previewPlan.ok) {
      setDispatchFeedback({ kind: 'error', text: previewPlan.reason });
      return;
    }
    onDispatchBatchInvite({
      listId: activeListId,
      targets: previewPlan.eligibleTargets,
      proposal: previewPlan.proposal,
      messageText: previewPlan.messageText,
      excludedCaregiversCount: previewPlan.excludedCaregivers.length,
    });
    setDispatchFeedback({
      kind: 'ok',
      text: `Convite estruturado enviado para ${previewPlan.eligibleTargets.length} profissional(is)${
        previewPlan.excludedCaregivers.length > 0
          ? ` (${previewPlan.excludedCaregivers.length} cuidador(es) protegido(s) por exigência de Coren-SP)`
          : ''
      }.`,
    });
    setObservacoes('');
    setShowBatchDrawer(false);
  };

  const available24hCount = useMemo(
    () =>
      professionals.filter(
        (p) => p.publicado && !p.anonimizadoLgpd && !p.suspensoPreventivo && p.disponivelProximas24h
      ).length,
    [professionals]
  );

  const openEmergencyQuickCoverage = () => {
    if (!actor.pjAssinaturaAtiva && onOpenCheckoutPj) {
      onOpenCheckoutPj();
      return;
    }
    setEmergencyOpenedAtIso((prev) => prev ?? new Date().toISOString());
    setEmergencyTickNowMs(Date.now());
    setShowEmergencyModal(true);
    if (!emergencyResult) {
      void handleRunEmergencyCascade();
    }
  };

  return (
    <section
      aria-label="Operação de Escalas Rápidas para Clínicas e ILPIs"
      className="bg-[#fbfaff] dark:bg-[#1e1927] rounded-[28px] border border-[#e7e2f1] dark:border-[#393346] shadow-[0_8px_30px_rgba(47,38,64,0.05)] dark:shadow-[0_14px_38px_rgba(0,0,0,0.45)] p-4 sm:p-6 space-y-5"
    >
      {/* Urgent Quick-Coverage Banner: Faltou alguém hoje */}
      <div className="rounded-2xl bg-gradient-to-r from-[#f3edfd] via-[#fbfaff] to-amber-50/70 dark:from-[#2b233a] dark:via-[#231c30] dark:to-amber-950/30 border border-[#d6c6f5] dark:border-[#4c3f66] p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-0.5 min-w-0">
          <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.1em] text-[#785daa] dark:text-[#c8b1ec]">
            <Zap className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
            <span>Abertura urgente de escala</span>
          </p>
          <p className="font-display text-sm sm:text-base font-bold text-[#2f2640] dark:text-[#f1eff6]">
            Faltou alguém hoje? Chame cobertura imediata em 1 toque
          </p>
          <p className="text-xs text-[#5c5172] dark:text-[#bab3cb]">
            <strong className="font-mono tabular-nums text-[#2f2640] dark:text-[#f1eff6]">{available24hCount}</strong> profissional(is) livres nas próximas 24h na sua região, priorizando seus favoritos e quem responde rápido.
          </p>
        </div>
        <button
          type="button"
          onClick={openEmergencyQuickCoverage}
          className="min-h-[44px] px-4 py-2.5 rounded-full bg-[#785daa] hover:bg-[#664c96] dark:bg-[#c8b1ec] dark:hover:bg-[#ded0f6] text-white dark:text-[#120f18] text-xs font-bold inline-flex items-center justify-center gap-1.5 shrink-0 active:scale-[0.98] carelink-spring cursor-pointer whitespace-nowrap"
        >
          <Zap className="w-3.5 h-3.5" />
          <span>Faltou alguém hoje</span>
        </button>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#785daa] dark:text-[#c8b1ec]">
            <Building2 className="w-3.5 h-3.5" />
            <span>Equipes e escalas · Clínicas e casas de repouso</span>
          </p>
          <h2 className="font-display text-lg sm:text-xl font-bold text-[#2f2640] dark:text-[#f1eff6] tracking-tight">
            Listas de Escala Rápida e Convite em Lote
          </h2>
          <p className="text-xs text-[#5c5172] dark:text-[#bab3cb]">
            Organize seus favoritos por tipo de cobertura e dispare propostas estruturadas de uma vez — com R$ 0 de comissão.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              if (!actor.pjAssinaturaAtiva && onOpenCheckoutPj) {
                onOpenCheckoutPj();
                return;
              }
              setShowDossierModal(true);
            }}
            className="min-h-[44px] px-4 py-2 rounded-full border border-[#e7e2f1] dark:border-[#393346] bg-white dark:bg-[#272133] text-xs font-semibold text-[#2f2640] dark:text-[#f1eff6] hover:border-[#785daa]/50 dark:hover:border-[#c8b1ec]/50 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5 text-[#785daa] dark:text-[#c8b1ec]" />
            <span>Dossiê PJ</span>
          </button>
          <button
            type="button"
            onClick={openEmergencyQuickCoverage}
            className="min-h-[44px] px-4 py-2 rounded-full border border-amber-500/30 bg-amber-500/10 text-xs font-semibold text-amber-900 dark:text-amber-200 hover:bg-amber-500/20 active:scale-[0.98] carelink-spring inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Zap className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
            <span>Furo de escala</span>
          </button>
          <button
            type="button"
            onClick={() => setShowManageMembers((v) => !v)}
            className="min-h-[44px] px-4 py-2 rounded-full border border-[#e7e2f1] dark:border-[#393346] bg-white dark:bg-[#272133] text-xs font-semibold text-[#2f2640] dark:text-[#f1eff6] hover:border-[#785daa]/50 dark:hover:border-[#c8b1ec]/50 hover:text-[#5e448e] dark:hover:text-[#ded0f6] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{showManageMembers ? 'Fechar seleção' : 'Montar lista'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              if (!actor.pjAssinaturaAtiva && onOpenCheckoutPj) {
                onOpenCheckoutPj();
                return;
              }
              setDispatchFeedback(null);
              setShowBatchDrawer(true);
            }}
            className="min-h-[44px] px-5 py-2 rounded-full bg-[#785daa] hover:bg-[#664c96] dark:bg-[#c8b1ec] dark:hover:bg-[#ded0f6] text-white dark:text-[#120f18] text-xs font-semibold active:scale-[0.98] carelink-spring inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            <span>
              {actor.pjAssinaturaAtiva
                ? `Disparar convite (${activeMembers.length})`
                : 'Ativar plano · R$ 100/mês'}
            </span>
          </button>
        </div>
      </div>

      {/* 3 Quick Roster List Tabs */}
      <div
        role="tablist"
        aria-label="Listas de escala rápida"
        className="grid grid-cols-1 sm:grid-cols-3 gap-2.5"
      >
        {PJ_ROSTER_PRESETS.map((preset) => {
          const count = (rosters[preset.id] ?? []).length;
          const active = preset.id === activeListId;
          return (
            <button
              key={preset.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => selectList(preset.id)}
              className={`min-h-[60px] text-left rounded-2xl border p-3.5 transition-all cursor-pointer ${
                active
                  ? 'border-[#785daa] dark:border-[#c8b1ec] bg-[#f3edfd]/75 dark:bg-[#785daa]/20 shadow-[0_6px_18px_rgba(120,93,170,0.10)]'
                  : 'border-black/[0.06] dark:border-white/[0.08] bg-[#f3edfd] dark:bg-[#272133] hover:border-black/15 dark:hover:border-white/20'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-display text-sm font-bold text-[#2f2640] dark:text-white">
                  {preset.label}
                </span>
                <span
                  className={`font-mono text-xs font-bold tabular-nums px-2 py-0.5 rounded-full ${
                    active
                      ? 'bg-[#785daa] text-white'
                      : 'bg-white dark:bg-[#1e1927] text-[#2f2640] dark:text-[#ded0f6] border border-black/[0.06] dark:border-white/[0.1]'
                  }`}
                >
                  {count}
                </span>
              </div>
              <p className="text-[11px] text-[#645b76] dark:text-[#bab3cb] mt-1 leading-snug">
                {preset.descricaoCurta}
              </p>
            </button>
          );
        })}
      </div>

      {/* Active list members chips */}
      <div className="rounded-2xl bg-[#f3edfd] dark:bg-[#272133] border border-black/[0.05] dark:border-white/[0.08] p-3.5 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-[#2f2640] dark:text-white inline-flex items-center gap-1.5">
            <ClipboardList className="w-3.5 h-3.5 text-[#785daa] dark:text-[#c8b1ec]" />
            <span>
              Lista selecionada: <strong>{activePreset.label}</strong>
            </span>
          </span>
          <span className="font-mono text-[11px] text-[#645b76] dark:text-[#bab3cb] tabular-nums">
            {favoriteIds.length} favorito(s) salvos na clínica
          </span>
        </div>

        {activeMembers.length === 0 ? (
          <p className="text-xs text-[#645b76] dark:text-[#bab3cb]">
            Nenhum profissional adicionado ainda. Clique em <strong>Montar lista</strong> para incluir seus favoritos ou profissionais da vitrine.
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {activeMembers.map((pro) => (
              <span
                key={pro.id}
                className="inline-flex items-center gap-2 rounded-full bg-white dark:bg-[#1e1927] border border-black/[0.08] dark:border-white/[0.1] pl-3 pr-1.5 py-1 text-xs text-[#2f2640] dark:text-white"
              >
                <span className="font-semibold">{pro.nomePublico}</span>
                <span className="text-[10px] text-[#645b76] dark:text-[#bab3cb]">
                  {CATEGORY_LABELS[pro.categoria]}
                </span>
                <button
                  type="button"
                  onClick={() => onToggleRosterMember(activeListId, pro.id)}
                  aria-label={`Remover ${pro.nomePublico} da lista ${activePreset.label}`}
                  className="relative w-7 h-7 rounded-full inline-flex items-center justify-center text-[#645b76] dark:text-[#bab3cb] hover:bg-rose-50 dark:hover:bg-rose-950/40 hover:text-rose-700 dark:hover:text-rose-300 cursor-pointer after:content-[''] after:absolute after:-inset-2"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </span>
            ))}
          </div>
        )}

        {showManageMembers && (
          <div className="pt-3 border-t border-black/[0.06] dark:border-white/[0.08] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[11px] font-semibold text-[#2f2640] dark:text-[#ded0f6]">
                Triagem e seleção rápida para “{activePreset.label}”:
              </p>
              <span className="font-mono text-[11px] text-[#645b76] dark:text-[#bab3cb] tabular-nums">
                {candidatePool.length} resultado{candidatePool.length === 1 ? '' : 's'}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Filtrar candidatos por região"
                value={triageZona}
                onChange={(e) => setTriageZona(e.target.value as 'todas' | MacroZoneId)}
                className="min-h-[44px] px-3 py-1.5 rounded-xl bg-white dark:bg-[#1e1927] border border-black/[0.08] dark:border-white/[0.1] text-xs font-medium text-[#2f2640] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#785daa]"
              >
                <option value="todas">Todas as regiões</option>
                {MACRO_ZONES.map((z) => (
                  <option key={z.id} value={z.id}>
                    {z.label}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filtrar candidatos por turno"
                value={triageTurno}
                onChange={(e) =>
                  setTriageTurno(
                    e.target.value as 'todos' | 'diurno' | 'noturno' | 'fim_de_semana'
                  )
                }
                className="min-h-[44px] px-3 py-1.5 rounded-xl bg-white dark:bg-[#1e1927] border border-black/[0.08] dark:border-white/[0.1] text-xs font-medium text-[#2f2640] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#785daa]"
              >
                <option value="todos">Todos os turnos</option>
                <option value="diurno">Diurno</option>
                <option value="noturno">Noturno</option>
                <option value="fim_de_semana">Fim de semana</option>
              </select>

              <button
                type="button"
                aria-pressed={triageVerifiedOnly}
                onClick={() => setTriageVerifiedOnly((v) => !v)}
                className={`min-h-[44px] px-3.5 rounded-full text-xs font-semibold border cursor-pointer ${
                  triageVerifiedOnly
                    ? 'bg-[#785daa] border-[#785daa] text-white'
                    : 'bg-white dark:bg-[#1e1927] border-black/[0.08] dark:border-white/[0.1] text-[#2f2640] dark:text-[#ded0f6]'
                }`}
              >
                Somente verificados
              </button>

              <button
                type="button"
                aria-pressed={triageHighlightOnly}
                onClick={() => setTriageHighlightOnly((v) => !v)}
                className={`min-h-[44px] px-3.5 rounded-full text-xs font-semibold border cursor-pointer ${
                  triageHighlightOnly
                    ? 'bg-[#2f2640] dark:bg-[#785daa] border-[#2f2640] dark:border-[#785daa] text-white'
                    : 'bg-white dark:bg-[#1e1927] border-black/[0.08] dark:border-white/[0.1] text-[#2f2640] dark:text-[#ded0f6]'
                }`}
              >
                Somente Destaque
              </button>
            </div>

            {candidatePool.length === 0 ? (
              <div className="rounded-xl bg-white dark:bg-[#1e1927] border border-black/[0.06] dark:border-white/[0.08] p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#645b76] dark:text-[#bab3cb]">
                <span>Nenhum profissional encontrado com esta combinação de triagem.</span>
                <button
                  type="button"
                  onClick={() => {
                    setTriageZona('todas');
                    setTriageTurno('todos');
                    setTriageVerifiedOnly(false);
                    setTriageHighlightOnly(false);
                  }}
                  className="min-h-[44px] px-3 rounded-full bg-[#f3edfd] dark:bg-[#785daa]/20 text-[#64498f] dark:text-[#ded0f6] font-semibold cursor-pointer"
                >
                  Limpar triagem
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {candidatePool.map((pro) => {
                  const inList = activeMemberIds.includes(pro.id);
                  const isFav = favoriteIds.includes(pro.id);
                  return (
                    <button
                      key={pro.id}
                      type="button"
                      aria-pressed={inList}
                      onClick={() => onToggleRosterMember(activeListId, pro.id)}
                      className={`min-h-[44px] flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-left text-xs transition-colors cursor-pointer ${
                        inList
                          ? 'border-[#785daa] dark:border-[#c8b1ec] bg-[#f3edfd] dark:bg-[#785daa]/20 text-[#64498f] dark:text-[#ded0f6]'
                          : 'border-black/[0.06] dark:border-white/[0.08] bg-white dark:bg-[#1e1927] text-[#2f2640] dark:text-white hover:border-black/15 dark:hover:border-white/20'
                      }`}
                    >
                      <span className="min-w-0 break-words leading-snug">
                        <strong className="font-semibold">{pro.nomePublico}</strong>{' '}
                        <span className="text-[11px] opacity-75">
                          · {CATEGORY_LABELS[pro.categoria]}
                          {isFav ? ' ★' : ''}
                        </span>
                      </span>
                      <span className="font-mono text-[10px] font-bold shrink-0">
                        {inList ? 'Na lista ✓' : '+ Incluir'}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {dispatchFeedback && (
        <div
          role={dispatchFeedback.kind === 'error' ? 'alert' : 'status'}
          className={`rounded-2xl border px-4 py-3 text-xs font-medium flex items-start gap-2 ${
            dispatchFeedback.kind === 'ok'
              ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/50 text-emerald-950 dark:text-emerald-100'
              : 'bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800/50 text-rose-900 dark:text-rose-200'
          }`}
        >
          {dispatchFeedback.kind === 'ok' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-rose-700 dark:text-rose-400 shrink-0 mt-0.5" />
          )}
          <span>{dispatchFeedback.text}</span>
        </div>
      )}

      {/* Mini Status Dashboard of PJ Responses */}
      <div className="pt-1 border-t border-black/[0.05] dark:border-white/[0.08] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-bold text-[#2f2640] dark:text-white inline-flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-[#785daa] dark:text-[#c8b1ec]" />
            <span>Status das respostas da clínica</span>
          </span>
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono tabular-nums">
            <span className="px-2.5 py-0.5 rounded-full bg-[#f3edfd] dark:bg-[#272133] text-[#2f2640] dark:text-[#ded0f6]">
              Enviados: <strong>{responseSummary.totalDispatched}</strong>
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200">
              Aguardando: <strong>{responseSummary.pendentes}</strong>
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300">
              Aceitos: <strong>{responseSummary.aceitos}</strong>
            </span>
            {responseSummary.contrapropostas > 0 && (
              <span className="px-2.5 py-0.5 rounded-full bg-[#f3edfd] dark:bg-[#785daa]/20 text-[#64498f] dark:text-[#ded0f6]">
                Contrapropostas: <strong>{responseSummary.contrapropostas}</strong>
              </span>
            )}
          </div>
        </div>

        {/* Transparent batch progress funnel (notificados -> visualizados -> respostas) */}
        {(() => {
          const funnel = computePjBatchFunnelMetrics(conversations);
          if (funnel.notified === 0) return null;
          return (
            <div className="rounded-2xl bg-[#f3edfd] dark:bg-[#272133] border border-black/[0.05] dark:border-white/[0.08] p-3 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#2f2640] dark:text-[#ded0f6]">
                <span className="font-semibold text-[#2f2640] dark:text-white">
                  Andamento dos convites enviados
                </span>
                <span className="font-mono tabular-nums text-[#645b76] dark:text-[#bab3cb]">
                  Notificados <strong className="text-[#2f2640] dark:text-white">{funnel.notified}</strong> → Visualizados{' '}
                  <strong className="text-[#64498f] dark:text-[#ded0f6]">{funnel.viewed}</strong> → Respostas{' '}
                  <strong className="text-emerald-700 dark:text-emerald-400">{funnel.responded}</strong>
                </span>
              </div>
              <div className="relative h-2.5 w-full rounded-full bg-black/[0.06] dark:bg-white/[0.08] overflow-hidden" aria-label="Funil de respostas do lote">
                <div
                  className="absolute inset-y-0 left-0 rounded-full bg-[#c88df5] transition-all duration-300"
                  style={{ width: `${funnel.pctViewed}%` }}
                />
                <div
                  className="absolute inset-y-0 left-0 rounded-full bg-[#785daa] transition-all duration-300"
                  style={{ width: `${funnel.pctResponded}%` }}
                />
                <div
                  className="absolute inset-y-0 left-0 rounded-full bg-emerald-600 transition-all duration-300"
                  style={{ width: `${funnel.pctAccepted}%` }}
                />
              </div>
            </div>
          );
        })()}

        {responseSummary.items.length > 0 && (
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {responseSummary.items.slice(0, 6).map((item) => {
              const badgeStyle =
                item.status === 'aceita'
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/50'
                  : item.status === 'recusada'
                  ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800/50'
                  : item.status === 'contraproposta'
                  ? 'bg-[#f3edfd] dark:bg-[#785daa]/20 text-[#64498f] dark:text-[#ded0f6] border-[#d6c6f5] dark:border-[#c8b1ec]/35'
                  : 'bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 border-amber-200 dark:border-amber-800/50';
              return (
                <button
                  key={item.conversationId}
                  type="button"
                  onClick={() => onOpenConversation?.(item.conversationId)}
                  className="min-h-[44px] shrink-0 rounded-xl border border-black/[0.06] dark:border-white/[0.08] bg-[#f3edfd] dark:bg-[#272133] hover:border-[#785daa]/40 dark:hover:border-[#c8b1ec]/40 px-3 py-2 text-left flex items-center gap-2.5 cursor-pointer"
                >
                  <MessageSquare className="w-3.5 h-3.5 text-[#785daa] dark:text-[#c8b1ec] shrink-0" />
                  <div className="text-[11px] leading-tight">
                    <p className="font-semibold text-[#2f2640] dark:text-white">{item.profissionalNome}</p>
                    <p className="text-[#645b76] dark:text-[#bab3cb]">
                      {item.areaNome} · R$ {item.valorBrl}
                    </p>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full border text-[10px] font-bold uppercase ${badgeStyle}`}
                  >
                    {item.status}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Seg-Dom x Diurno/Noturno Weekly Coverage Grid (Fatia F) */}
      <div className="pt-2 border-t border-black/[0.05] dark:border-white/[0.08] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-bold text-[#2f2640] dark:text-white">
              Grade semanal de cobertura (Seg–Dom)
            </p>
            <p className="text-[11px] text-[#645b76] dark:text-[#bab3cb]">
              Toque em uma lacuna para abrir o convite em lote já preenchido com o dia e turno.
            </p>
          </div>
          <div className="flex items-center gap-2 text-[11px] font-mono tabular-nums">
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300">
              Cobertos: <strong>{weeklyGrid.coveredCells}</strong>
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200">
              Lacunas: <strong>{weeklyGrid.gapCells}</strong>
            </span>
          </div>
        </div>

        <div className="overflow-x-auto pb-1">
          <div className="grid grid-cols-7 gap-1.5 min-w-[540px]">
            {['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'].map((day, dIdx) => {
              const diurnoCell = weeklyGrid.cells.find(
                (c) => c.dayIndex === dIdx && c.shift === 'diurno'
              );
              const noturnoCell = weeklyGrid.cells.find(
                (c) => c.dayIndex === dIdx && c.shift === 'noturno'
              );
              return (
                <div key={day} className="space-y-1.5">
                  <p className="text-center font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-[#645b76] dark:text-[#bab3cb]">
                    {day}
                    {diurnoCell ? ` · ${diurnoCell.dateIso.slice(8, 10)}` : ''}
                  </p>
                  {[diurnoCell, noturnoCell].map((cell) => {
                    if (!cell) return null;
                    const covered = cell.confirmedCount > 0;
                    const pending = !covered && cell.pendingCount > 0;
                    return (
                      <button
                        key={cell.id}
                        type="button"
                        onClick={() => {
                          if (!actor.pjAssinaturaAtiva && onOpenCheckoutPj) {
                            onOpenCheckoutPj();
                            return;
                          }
                          setDataIso(cell.dateIso);
                          setJanela(cell.shift === 'noturno' ? 'noturno_12h' : 'diurno_12h');
                          setDispatchFeedback(null);
                          setShowBatchDrawer(true);
                        }}
                        className={`w-full min-h-[48px] rounded-xl border p-1.5 text-center transition-colors cursor-pointer ${
                          covered
                            ? 'bg-emerald-50 dark:bg-emerald-950/35 border-emerald-200 dark:border-emerald-800/50 text-emerald-950 dark:text-emerald-200'
                            : pending
                            ? 'bg-[#f3edfd] dark:bg-[#785daa]/20 border-[#d6c6f5] dark:border-[#c8b1ec]/35 text-[#64498f] dark:text-[#ded0f6]'
                            : 'bg-[#f3edfd] dark:bg-[#272133] border-dashed border-black/15 dark:border-white/15 text-[#2f2640] dark:text-[#ded0f6] hover:border-[#785daa]/50 dark:hover:border-[#c8b1ec]/50 hover:bg-[#f3edfd]/40 dark:hover:bg-[#785daa]/15'
                        }`}
                      >
                        <p className="text-[10px] font-semibold leading-none">
                          {cell.shift === 'diurno' ? 'Dia' : 'Noite'}
                        </p>
                        <p className="font-mono text-[10px] font-bold tabular-nums mt-1 leading-none">
                          {covered
                            ? `${cell.confirmedCount} OK`
                            : pending
                            ? `${cell.pendingCount} pend.`
                            : `+ ${cell.availablePoolCount}`}
                        </p>
                      </button>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Batch Invite Modal / Sheet */}
      {showBatchDrawer && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Disparar convite estruturado em lote"
          onClick={() => setShowBatchDrawer(false)}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#2f2640]/60 backdrop-blur-sm p-0 sm:p-4"
        >
          <form
            onSubmit={handleConfirmBatch}
            onClick={(e) => e.stopPropagation()}
            className="carelink-sheet-enter w-full sm:max-w-lg max-h-[92dvh] overflow-y-auto rounded-t-[28px] sm:rounded-[28px] bg-white dark:bg-[#1e1927] border border-black/[0.08] dark:border-white/[0.1] p-4 sm:p-6 pb-safe shadow-2xl space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#785daa] dark:text-[#c8b1ec]">
                  Escala em lote · {activePreset.label}
                </p>
                <h3 className="font-display text-lg font-bold text-[#2f2640] dark:text-white">
                  Disparar convite estruturado
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowBatchDrawer(false)}
                aria-label="Fechar convite em lote"
                className="w-11 h-11 rounded-full flex items-center justify-center text-[#645b76] dark:text-[#bab3cb] hover:bg-[#f3edfd] dark:hover:bg-white/[0.08] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="space-y-1 text-[11px] font-semibold text-[#645b76] dark:text-[#bab3cb]">
                <span>Bairro / Unidade</span>
                <select
                  value={areaId}
                  onChange={(e) => setAreaId(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 text-xs text-[#2f2640] dark:text-white bg-[#f3edfd] dark:bg-[#272133] border border-black/[0.08] dark:border-white/[0.1] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#785daa]"
                >
                  {AREAS_CATALOG.map((area) => (
                    <option key={area.id} value={area.id}>
                      {area.nome} ({area.zonaLabel})
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1 text-[11px] font-semibold text-[#645b76] dark:text-[#bab3cb]">
                <span>Turno</span>
                <select
                  value={janela}
                  onChange={(e) => setJanela(e.target.value as ShiftProposalWindow)}
                  className="w-full min-h-[44px] px-3 py-2 text-xs text-[#2f2640] dark:text-white bg-[#f3edfd] dark:bg-[#272133] border border-black/[0.08] dark:border-white/[0.1] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#785daa]"
                >
                  {SHIFT_PROPOSAL_WINDOWS.map((win) => (
                    <option key={win.id} value={win.id}>
                      {win.label} · {win.horarioResumo}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1 text-[11px] font-semibold text-[#645b76] dark:text-[#bab3cb]">
                <span>Data do plantão</span>
                <input
                  type="date"
                  value={dataIso}
                  onChange={(e) => setDataIso(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 text-xs text-[#2f2640] dark:text-white bg-[#f3edfd] dark:bg-[#272133] border border-black/[0.08] dark:border-white/[0.1] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#785daa]"
                />
              </label>

              <label className="space-y-1 text-[11px] font-semibold text-[#645b76] dark:text-[#bab3cb]">
                <span>Valor de referência direto (R$)</span>
                <input
                  type="number"
                  min={50}
                  max={5000}
                  step={10}
                  value={valorBrl}
                  onChange={(e) => setValorBrl(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 text-sm font-mono tabular-nums text-[#2f2640] dark:text-white bg-[#f3edfd] dark:bg-[#272133] border border-black/[0.08] dark:border-white/[0.1] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#785daa]"
                />
              </label>
            </div>

            <label className="block space-y-1 text-[11px] font-semibold text-[#645b76] dark:text-[#bab3cb]">
              <span>Foco clínico ou procedimento (opcional)</span>
              <select
                value={selectedSpecId}
                onChange={(e) => {
                  const nextId = e.target.value;
                  setSelectedSpecId(nextId);
                  const spec = SPECIALTIES_CATALOG.find((s) => s.id === nextId);
                  if (spec?.exigeCoren) {
                    setExigeCoren(true);
                  }
                }}
                className="w-full min-h-[44px] px-3 py-2 text-xs text-[#2f2640] dark:text-white bg-[#f3edfd] dark:bg-[#272133] border border-black/[0.08] dark:border-white/[0.1] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#785daa]"
              >
                <option value="">Escala geral da ala</option>
                {SPECIALTIES_CATALOG.map((spec) => (
                  <option key={spec.id} value={spec.id}>
                    {spec.modalidade === 'procedimento_rapido' ? 'Procedimento rápido · ' : ''}
                    {spec.label}
                    {spec.exigeCoren ? ' (Coren-SP)' : ''}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex items-start gap-3 rounded-2xl bg-[#f3edfd] dark:bg-[#272133] border border-black/[0.06] dark:border-white/[0.08] p-3.5 cursor-pointer">
              <input
                type="checkbox"
                checked={effectiveExigeCoren}
                disabled={Boolean(selectedSpecialty?.exigeCoren)}
                onChange={(e) => setExigeCoren(e.target.checked)}
                className="mt-0.5 w-4 h-4 accent-[#785daa]"
              />
              <span className="text-xs text-[#2f2640] dark:text-white leading-snug">
                <strong>Esta cobertura exige Coren-SP ativo</strong>{' '}
                {selectedSpecialty?.exigeCoren
                  ? `(${selectedSpecialty.label} é privativo de enfermagem). Cuidadores da lista são filtrados automaticamente para segurança clínica.`
                  : '(curativos, medicação, cirurgia plástica, transplante ou procedimentos de enfermagem). Cuidadores da lista são filtrados automaticamente para segurança clínica.'}
              </span>
            </label>

            <label className="block space-y-1 text-[11px] font-semibold text-[#645b76] dark:text-[#bab3cb]">
              <span>Observações da ala (sem telefone, Pix ou dados de paciente)</span>
              <input
                type="text"
                maxLength={220}
                value={observacoes}
                onChange={(e) => setObservacoes(e.target.value)}
                placeholder="Ex.: ala geriátrica, passagem de plantão às 19h..."
                className="w-full min-h-[44px] px-3.5 py-2 text-xs text-[#2f2640] dark:text-white bg-[#f3edfd] dark:bg-[#272133] border border-black/[0.08] dark:border-white/[0.1] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#785daa]"
              />
            </label>

            {/* Live Safety & Eligibility Preview */}
            {previewPlan.ok ? (
              <div className="rounded-2xl bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/50 p-3.5 space-y-1.5 text-xs text-emerald-950 dark:text-emerald-100">
                <p className="font-semibold inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
                  <span>
                    Pronto para enviar para {previewPlan.eligibleTargets.length} profissional(is) elegível(is)
                  </span>
                </p>
                {previewPlan.clinicalWarning && (
                  <p className="text-amber-900 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/50 rounded-xl px-3 py-2 text-[11px] font-medium">
                    {previewPlan.clinicalWarning}
                  </p>
                )}
              </div>
            ) : (
              <div
                role="alert"
                className="rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/50 p-3.5 text-xs text-rose-900 dark:text-rose-200 font-medium"
              >
                {previewPlan.reason}
              </div>
            )}

            <div className="flex flex-col-reverse sm:flex-row gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowBatchDrawer(false)}
                className="min-h-[44px] flex-1 rounded-full border border-black/[0.08] dark:border-white/[0.12] bg-white dark:bg-[#272133] px-4 text-sm font-semibold text-[#2f2640] dark:text-white hover:bg-[#f3edfd] dark:hover:bg-white/[0.08] cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={!previewPlan.ok}
                className="min-h-[44px] flex-1 rounded-full bg-[#785daa] px-5 text-sm font-semibold text-white hover:bg-[#64498f] disabled:opacity-45 disabled:cursor-not-allowed active:scale-[0.98] carelink-spring cursor-pointer"
              >
                Enviar em lote
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal de Furo de Escala (Cascata Emergencial) */}
      {showEmergencyModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Cascata emergencial contra furo de escala"
          onClick={() => setShowEmergencyModal(false)}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#2f2640]/60 backdrop-blur-sm p-0 sm:p-4"
        >
          <div
            ref={emergencyTrapRef}
            onClick={(e) => e.stopPropagation()}
            className="carelink-sheet-enter w-full sm:max-w-2xl max-h-[92dvh] overflow-y-auto rounded-t-[28px] sm:rounded-[28px] bg-white dark:bg-[#1e1927] border border-black/[0.08] dark:border-white/[0.1] p-4 sm:p-6 pb-safe shadow-2xl space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-amber-600 dark:text-amber-400 inline-flex items-center gap-1.5">
                  <Zap className="w-3.5 h-3.5" />
                  <span>Cobertura Imediata · Furo de Escala</span>
                </p>
                <h3 className="font-display text-lg font-bold text-[#2f2640] dark:text-white">
                  Cascata Emergencial de Cobertura
                </h3>
                <p className="text-xs text-[#645b76] dark:text-[#bab3cb] mt-0.5">
                  Mobilização hierarquizada: 1º Favoritos do Polo → 2º Resposta Rápida (≤ 15 min) → 3º Polos Vizinhos.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowEmergencyModal(false)}
                aria-label="Fechar cascata emergencial"
                className="w-11 h-11 rounded-full flex items-center justify-center text-[#645b76] dark:text-[#bab3cb] hover:bg-[#f3edfd] dark:hover:bg-white/[0.06] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {gapTimer && (
              <div className="rounded-2xl bg-[#f3edfd] dark:bg-[#272133] border border-black/[0.06] dark:border-white/[0.08] p-3.5 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2f2640] dark:text-white">
                    <Clock className="w-4 h-4 text-[#785daa] dark:text-[#c8b1ec]" />
                    <span>Tempo decorrido:</span>
                    <strong className="font-mono tabular-nums text-[#64498f] dark:text-[#ded0f6]">
                      {gapTimer.decorridoFormatado}
                    </strong>
                  </span>
                  <div className="flex items-center gap-3 text-[11px] font-mono tabular-nums text-[#645b76] dark:text-[#bab3cb]">
                    <span>Mobilizados: <strong>{gapTimer.totalMobilizados}</strong></span>
                    <span>Aguardando: <strong>{gapTimer.aguardandoResposta}</strong></span>
                    <span>Respostas: <strong>{gapTimer.respostasRecebidas}</strong></span>
                  </div>
                </div>
                <p className="text-[11px] text-[#645b76] dark:text-[#bab3cb]">
                  {gapTimer.avisoTransparencia}
                </p>
              </div>
            )}

            {/* Filtros da cascata */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 p-3 rounded-2xl bg-[#f3edfd] dark:bg-[#272133] border border-black/[0.05] dark:border-white/[0.08]">
              <label className="space-y-1 text-[11px] font-semibold text-[#645b76] dark:text-[#bab3cb]">
                <span>Região / Polo</span>
                <select
                  value={emergencyPoloId}
                  onChange={(e) => {
                    setEmergencyPoloId(e.target.value);
                    void handleRunEmergencyCascade({ poloId: e.target.value });
                  }}
                  className="w-full min-h-[44px] px-3 py-1.5 text-xs bg-white dark:bg-[#1e1927] text-[#2f2640] dark:text-white border border-black/[0.08] dark:border-white/[0.1] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#785daa]"
                >
                  {AREAS_CATALOG.slice(0, 16).map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.nome} ({a.zonaLabel})
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1 text-[11px] font-semibold text-[#645b76] dark:text-[#bab3cb]">
                <span>Turno</span>
                <select
                  value={emergencyTurno}
                  onChange={(e) => {
                    const t = e.target.value as 'diurno' | 'noturno' | 'qualquer';
                    setEmergencyTurno(t);
                    void handleRunEmergencyCascade({ turno: t });
                  }}
                  className="w-full min-h-[44px] px-3 py-1.5 text-xs bg-white dark:bg-[#1e1927] text-[#2f2640] dark:text-white border border-black/[0.08] dark:border-white/[0.1] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#785daa]"
                >
                  <option value="diurno">Diurno</option>
                  <option value="noturno">Noturno</option>
                  <option value="qualquer">Qualquer turno</option>
                </select>
              </label>

              <div className="flex flex-col justify-end">
                <label className="min-h-[44px] flex items-center gap-2 px-3 py-2 rounded-xl bg-white dark:bg-[#1e1927] border border-black/[0.08] dark:border-white/[0.1] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={emergencyExigeCoren}
                    onChange={(e) => {
                      setEmergencyExigeCoren(e.target.checked);
                      void handleRunEmergencyCascade({ exigeCoren: e.target.checked });
                    }}
                    className="w-4 h-4 accent-[#785daa]"
                  />
                  <span className="text-[11px] font-semibold text-[#2f2640] dark:text-white leading-tight">
                    Exige Coren-SP
                  </span>
                </label>
              </div>
            </div>

            {emergencyError && (
              <div
                role="alert"
                className="rounded-2xl border border-rose-200 dark:border-rose-800/50 bg-rose-50 dark:bg-rose-950/30 p-3 text-xs text-rose-900 dark:text-rose-200 font-medium"
              >
                {emergencyError}
              </div>
            )}

            {/* Exibição dos resultados */}
            {emergencyLoading ? (
              <div className="p-8 text-center text-xs text-[#645b76] dark:text-[#bab3cb]">
                Mobilizando rede e calculando tempos de resposta...
              </div>
            ) : emergencyResult ? (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-mono text-[#645b76] dark:text-[#bab3cb] tabular-nums">
                    Total mobilizado: <strong>{emergencyResult.totalCandidatos}</strong> profissional(is) · Tempo médio:{' '}
                    <strong>{emergencyResult.tempoMedioRespostaMin} min</strong>
                  </span>
                </div>

                {/* Tier 1: Favoritos do Polo */}
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-900 dark:text-amber-300 text-[11px] font-bold uppercase tracking-wide">
                      1º Escalão · Favoritos da Clínica
                    </span>
                    <span className="text-xs text-[#645b76] dark:text-[#bab3cb]">
                      ({emergencyResult.tier1FavoritosPolo.length})
                    </span>
                  </div>
                  {emergencyResult.tier1FavoritosPolo.length === 0 ? (
                    <p className="text-xs text-[#645b76] dark:text-[#78788a] italic pl-2">
                      Nenhum favorito ativo nesta região/turno. Avançando para o 2º escalão.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {emergencyResult.tier1FavoritosPolo.map((pro) => (
                        <div
                          key={pro.id}
                          className="p-3 rounded-2xl bg-amber-50/50 dark:bg-amber-950/20 border border-amber-300/60 dark:border-amber-700/40 flex items-center justify-between gap-2 text-xs"
                        >
                          <div className="min-w-0">
                            <p className="font-bold text-[#2f2640] dark:text-white truncate">
                              {pro.nomePublico}
                            </p>
                            <p className="text-[11px] text-[#645b76] dark:text-[#bab3cb]">
                              {CATEGORY_LABELS[pro.categoria]} · {pro.areaPrincipalId.replace(/_/g, ' ')}
                            </p>
                            <span className="inline-block mt-0.5 text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
                              {pro.confiabilidadeStatus === 'excelente' ? 'Alta confiabilidade' : 'Confiável'}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              onToggleRosterMember(activeListId, pro.id);
                              setShowEmergencyModal(false);
                            }}
                            className="min-h-[44px] px-3 rounded-full bg-amber-600 text-white font-semibold hover:bg-amber-700 text-xs shrink-0 cursor-pointer"
                          >
                            + Selecionar
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Tier 2: Resposta Rápida no Polo */}
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-[#785daa]/15 text-[#64498f] dark:text-[#c8b1ec] text-[11px] font-bold uppercase tracking-wide">
                      2º Escalão · Resposta Rápida (≤ 15 min)
                    </span>
                    <span className="text-xs text-[#645b76] dark:text-[#bab3cb]">
                      ({emergencyResult.tier2RespostaRapidaPolo.length})
                    </span>
                  </div>
                  {emergencyResult.tier2RespostaRapidaPolo.length === 0 ? (
                    <p className="text-xs text-[#645b76] dark:text-[#78788a] italic pl-2">
                      Nenhum profissional com resposta rápida livre nesta ala.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {emergencyResult.tier2RespostaRapidaPolo.map((pro) => (
                        <div
                          key={pro.id}
                          className="p-3 rounded-2xl bg-white dark:bg-[#272133] border border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between gap-2 text-xs"
                        >
                          <div className="min-w-0">
                            <p className="font-bold text-[#2f2640] dark:text-white truncate">
                              {pro.nomePublico}
                            </p>
                            <p className="text-[11px] text-[#645b76] dark:text-[#bab3cb]">
                              {CATEGORY_LABELS[pro.categoria]} · {pro.areaPrincipalId.replace(/_/g, ' ')}
                            </p>
                            <span className="inline-block mt-0.5 text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#f3edfd] dark:bg-[#785daa]/20 text-[#64498f] dark:text-[#ded0f6]">
                              Resposta rápida ≤ 15 min
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              onToggleRosterMember(activeListId, pro.id);
                              setShowEmergencyModal(false);
                            }}
                            className="min-h-[44px] px-3 rounded-full bg-[#785daa] text-white font-semibold hover:bg-[#64498f] text-xs shrink-0 cursor-pointer"
                          >
                            + Selecionar
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Tier 3: Polos Vizinhos */}
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-black/[0.06] dark:bg-white/[0.08] text-[#2f2640] dark:text-[#ded0f6] text-[11px] font-bold uppercase tracking-wide">
                      3º Escalão · Polos Vizinhos
                    </span>
                    <span className="text-xs text-[#645b76] dark:text-[#bab3cb]">
                      ({emergencyResult.tier3PolosVizinhos.length})
                    </span>
                  </div>
                  {emergencyResult.tier3PolosVizinhos.length === 0 ? (
                    <p className="text-xs text-[#645b76] dark:text-[#78788a] italic pl-2">
                      Sem candidatos adicionais nos polos adjacentes.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {emergencyResult.tier3PolosVizinhos.map((pro) => (
                        <div
                          key={pro.id}
                          className="p-3 rounded-2xl bg-[#f3edfd] dark:bg-[#272133] border border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between gap-2 text-xs"
                        >
                          <div className="min-w-0">
                            <p className="font-bold text-[#2f2640] dark:text-white truncate">
                              {pro.nomePublico}
                            </p>
                            <p className="text-[11px] text-[#645b76] dark:text-[#bab3cb]">
                              {CATEGORY_LABELS[pro.categoria]} · {pro.areaPrincipalId.replace(/_/g, ' ')}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              onToggleRosterMember(activeListId, pro.id);
                              setShowEmergencyModal(false);
                            }}
                            className="min-h-[44px] px-3 rounded-full bg-white dark:bg-[#1e1927] border border-black/[0.08] dark:border-white/[0.1] text-[#2f2640] dark:text-white font-semibold hover:border-[#785daa] text-xs shrink-0 cursor-pointer"
                          >
                            + Selecionar
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ) : null}

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setShowEmergencyModal(false)}
                className="min-h-[44px] px-5 rounded-full border border-black/[0.08] dark:border-white/[0.1] bg-white dark:bg-[#272133] text-xs font-semibold text-[#2f2640] dark:text-white cursor-pointer"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Multi-Unit Organization & Team Panel (R$ 100/mês por unidade ativa) */}
      <div className="pt-3 border-t border-black/[0.06] dark:border-white/[0.08] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs font-bold text-[#2f2640] dark:text-white inline-flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5 text-[#785daa] dark:text-[#c8b1ec]" />
              <span>Unidades &amp; Equipe ({pjUnits.length})</span>
            </p>
            <p className="text-[11px] text-[#645b76] dark:text-[#bab3cb]">
              Total consolidado: <strong className="font-mono tabular-nums text-[#2f2640] dark:text-white">R$ {pjUnits.filter((u) => u.ativa).length * 100}/mês</strong> · R$ 0 comissão
            </p>
          </div>
          <button
            type="button"
            aria-expanded={showUnitsPanel}
            onClick={() => {
              setShowUnitsPanel((v) => !v);
              setUnitFeedback(null);
            }}
            className="min-h-[44px] px-4 rounded-full border border-black/[0.1] dark:border-white/[0.12] bg-white dark:bg-[#272133] text-xs font-semibold text-[#2f2640] dark:text-white hover:border-[#785daa] cursor-pointer"
          >
            {showUnitsPanel ? 'Ocultar unidades' : 'Gerenciar unidades'}
          </button>
        </div>

        {showUnitsPanel && (
          <div className="rounded-2xl bg-[#f3edfd] dark:bg-[#272133] border border-black/[0.06] dark:border-white/[0.08] p-4 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {pjUnits.map((unit) => {
                const isSelected = activeUnitId === unit.id;
                const areaLabel =
                  AREAS_CATALOG.find((a) => a.id === unit.areaId)?.nome ?? unit.areaId;
                return (
                  <button
                    key={unit.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setActiveUnitId(unit.id)}
                    className={`min-h-[44px] text-left rounded-xl border p-3 transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-[#785daa] bg-[#f3edfd]/70 dark:bg-[#785daa]/20'
                        : 'border-black/[0.06] dark:border-white/[0.08] bg-white dark:bg-[#1e1927]'
                    }`}
                  >
                    <p className="text-xs font-bold text-[#2f2640] dark:text-white truncate">
                      {unit.nomeUnidade}
                    </p>
                    <p className="text-[11px] text-[#645b76] dark:text-[#bab3cb] mt-0.5">
                      {areaLabel} · R$ {unit.mensalidadeBrl}/mês · {unit.membros.length}{' '}
                      {unit.membros.length === 1 ? 'gestor' : 'gestores'}
                    </p>
                  </button>
                );
              })}
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setUnitFeedback(null);
                const res = await carelinkApi.createPjUnit({
                  actor,
                  existingUnits: pjUnits,
                  nomeUnidade: newUnitName,
                  areaId: newUnitAreaId,
                  responsavelNome: newUnitManager,
                  responsavelPapel: newUnitRole,
                });
                if (!res.ok || !res.data) {
                  setUnitFeedback(
                    !res.ok ? res.userMessage : 'Não foi possível adicionar a unidade.'
                  );
                  return;
                }
                const createdUnit = res.data.unit;
                setPjUnits((prev) => [...prev, createdUnit]);
                setActiveUnitId(createdUnit.id);
                setNewUnitName('');
                setNewUnitManager('');
                setUnitFeedback(
                  `Unidade "${createdUnit.nomeUnidade}" criada. Total estimado: R$ ${res.data.totalMensalidadeBrl}/mês.`
                );
              }}
              className="pt-2 border-t border-black/[0.06] dark:border-white/[0.08] space-y-2.5"
            >
              <p className="text-[11px] font-semibold text-[#2f2640] dark:text-white">
                Adicionar nova unidade ao CNPJ
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  value={newUnitName}
                  onChange={(e) => setNewUnitName(e.target.value)}
                  placeholder="Nome (ex.: Unidade Jardins)"
                  className="min-h-[44px] px-3 rounded-xl bg-white dark:bg-[#1e1927] border border-black/[0.1] dark:border-white/[0.12] text-xs text-[#2f2640] dark:text-white"
                />
                <select
                  value={newUnitAreaId}
                  onChange={(e) => setNewUnitAreaId(e.target.value)}
                  aria-label="Região da nova unidade"
                  className="min-h-[44px] px-3 rounded-xl bg-white dark:bg-[#1e1927] border border-black/[0.1] dark:border-white/[0.12] text-xs text-[#2f2640] dark:text-white"
                >
                  {AREAS_CATALOG.map((area) => (
                    <option key={area.id} value={area.id}>
                      {area.nome}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={newUnitManager}
                  onChange={(e) => setNewUnitManager(e.target.value)}
                  placeholder="Responsável (opcional)"
                  className="min-h-[44px] px-3 rounded-xl bg-white dark:bg-[#1e1927] border border-black/[0.1] dark:border-white/[0.12] text-xs text-[#2f2640] dark:text-white"
                />
                <select
                  value={newUnitRole}
                  onChange={(e) => setNewUnitRole(e.target.value as PjUnitRole)}
                  aria-label="Papel do responsável"
                  className="min-h-[44px] px-3 rounded-xl bg-white dark:bg-[#1e1927] border border-black/[0.1] dark:border-white/[0.12] text-xs text-[#2f2640] dark:text-white"
                >
                  {(Object.keys(PJ_UNIT_ROLE_LABELS) as PjUnitRole[]).map((roleKey) => (
                    <option key={roleKey} value={roleKey}>
                      {PJ_UNIT_ROLE_LABELS[roleKey]}
                    </option>
                  ))}
                </select>
              </div>
              {unitFeedback && (
                <p role="status" aria-live="polite" className="text-[11px] font-medium text-[#64498f] dark:text-[#ded0f6]">
                  {unitFeedback}
                </p>
              )}
              <button
                type="submit"
                className="min-h-[44px] px-4 rounded-full bg-[#785daa] text-white text-xs font-semibold hover:bg-[#64498f] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Cadastrar unidade</span>
              </button>
            </form>
          </div>
        )}
      </div>

      {/* Modal: Dossiê Operacional de Cobertura PJ (Fatia F2-B · A8 / A14 / RDC 502) */}
      {showDossierModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Dossiê Operacional de Cobertura PJ"
          onClick={() => setShowDossierModal(false)}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#2f2640]/60 backdrop-blur-sm p-0 sm:p-4"
        >
          <div
            ref={dossierTrapRef}
            onClick={(e) => e.stopPropagation()}
            className="carelink-dossier-print carelink-sheet-enter w-full sm:max-w-3xl max-h-[92dvh] overflow-y-auto rounded-t-[28px] sm:rounded-[28px] bg-white dark:bg-[#1e1927] border border-black/[0.08] dark:border-white/[0.1] p-4 sm:p-6 pb-safe shadow-2xl space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#785daa] dark:text-[#c8b1ec]">
                  Relatório Institucional · Apoio à Conferência
                </p>
                <h3 className="font-display text-lg font-bold text-[#2f2640] dark:text-white">
                  Dossiê Operacional de Cobertura PJ
                </h3>
                <p className="text-xs text-[#645b76] dark:text-[#bab3cb]">
                  {pjDossier.organizacaoNome} · {pjDossier.periodoLabel} · {pjDossier.totalConfirmadosMutuamente}/{pjDossier.totalPlantoes} confirmado(s)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowDossierModal(false)}
                aria-label="Fechar dossiê operacional"
                className="w-11 h-11 rounded-full flex items-center justify-center text-[#645b76] dark:text-[#bab3cb] hover:bg-[#f3edfd] dark:hover:bg-white/[0.06] cursor-pointer print:hidden"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex flex-wrap gap-2 print:hidden">
              <button
                type="button"
                onClick={() => window.print()}
                className="min-h-[44px] px-4 rounded-full bg-[#785daa] text-white text-xs font-semibold hover:bg-[#64498f] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Imprimir / Salvar PDF</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadDossierCsv}
                className="min-h-[44px] px-4 rounded-full border border-black/[0.1] dark:border-white/[0.15] bg-[#f3edfd] dark:bg-[#272133] text-xs font-semibold text-[#2f2640] dark:text-white hover:bg-[#efeff4] dark:hover:bg-[#1e1e2e] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-[#785daa] dark:text-[#c8b1ec]" />
                <span>Baixar CSV seguro</span>
              </button>
            </div>

            <div className="overflow-x-auto rounded-2xl border border-black/[0.07] dark:border-white/[0.09]">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-[#f3edfd] dark:bg-[#272133] text-[10px] font-bold uppercase tracking-wider text-[#645b76] dark:text-[#bab3cb]">
                  <tr>
                    <th className="px-3 py-2.5">Data / Turno</th>
                    <th className="px-3 py-2.5">Profissional</th>
                    <th className="px-3 py-2.5">Protocolo</th>
                    <th className="px-3 py-2.5">Confirmação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
                  {pjDossier.linhas.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-3 py-6 text-center text-[#645b76] dark:text-[#bab3cb]">
                        Nenhum plantão PJ registrado neste período ainda. Envie um convite em lote para iniciar o histórico.
                      </td>
                    </tr>
                  ) : (
                    pjDossier.linhas.map((row, idx) => (
                      <tr key={`${row.profissionalNomePublico}-${idx}`} className="text-[#2f2640] dark:text-white">
                        <td className="px-3 py-2.5 font-mono tabular-nums whitespace-nowrap">
                          {row.dataPlantao} · {row.turno}
                        </td>
                        <td className="px-3 py-2.5">
                          <span className="font-semibold">{row.profissionalNomePublico}</span>
                          <span className="block text-[10px] text-[#645b76] dark:text-[#bab3cb]">
                            {row.categoriaLabel} · {row.areaNome}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 text-[11px]">{row.protocoloConferenciaCoren}</td>
                        <td className="px-3 py-2.5">
                          <span
                            className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              row.confirmacaoMutua === 'confirmado'
                                ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300'
                                : 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300'
                            }`}
                          >
                            {row.confirmacaoMutua === 'confirmado' ? 'Mútua ✓' : 'Pendente'}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="rounded-2xl bg-amber-50/80 dark:bg-amber-950/25 border border-amber-200/80 dark:border-amber-800/40 p-3.5 text-[11px] text-amber-950 dark:text-amber-100 space-y-1 leading-relaxed">
              <p><strong>Aviso legal:</strong> {pjDossier.disclaimerRdc502}</p>
              <p className="opacity-90">{pjDossier.avisoPrivacidadeA8}</p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
