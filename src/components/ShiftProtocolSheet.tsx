import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  ClipboardCheck,
  Copy,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { AREAS_CATALOG, SPECIALTIES_CATALOG } from '../data/seedData';
import {
  resolveAreaToRadarPole,
  type CareMatchBriefing,
} from '../lib/careMatchEngine';
import {
  CATEGORY_LABELS,
  SAFE_HIRING_POLICY_EDUCATION,
  toPublicDirectoryCard,
} from '../lib/carelinkRules';
import { carelinkApi } from '../lib/carelinkApi';
import {
  buildContingencyPlanB,
  detectSensitivePatientPii,
  evaluateLc150ContinuityGuardrail,
  hasClinicalOrPepContent,
  LGPD_MINIMIZATION_NOTICE,
  MAX_PRE_SHIFT_ALIGNMENT_QUESTIONS,
  PRE_SHIFT_ALIGNMENT_QUESTIONS,
  SHIFT_AGREEMENT_ACTIVITIES,
  SHIFT_AGREEMENT_MODEL_LABELS,
  SHIFT_HANDOFF_CHECKLIST_ITEMS,
  type ShiftAgreementModel,
  type ShiftAgreementStatus,
  validateAndBuildHandoffChecklist,
  validateAndBuildShiftAgreement,
} from '../lib/shiftProtocol';
import type {
  Conversation,
  CurrentActor,
  PreShiftAlignmentChecklist,
  ProfessionalProfile,
  PublicProfessionalCard,
} from '../types/carelink';

interface ShiftProtocolSheetProps {
  open: boolean;
  initialTab: 'acordo' | 'alinhamento' | 'plano_b';
  onClose: () => void;
  actor: CurrentActor;
  activePro: ProfessionalProfile;
  activeConv: Conversation;
  allProfessionals: ProfessionalProfile[];
  allConversations: Conversation[];
  favoriteIds: string[];
  pfChatsUsed24h: number;
  agreementStatus: ShiftAgreementStatus;
  onUpdateAgreementStatus: (status: ShiftAgreementStatus) => void;
  onSendAgreementToChat: (summaryText: string) => void;
  onStartBackupChat?: (
    profile: PublicProfessionalCard,
    context?: { sourceConversationId?: string; exigeCoren?: boolean; turno?: string }
  ) => void;
}

export function ShiftProtocolSheet({
  open,
  initialTab,
  onClose,
  actor,
  activePro,
  activeConv,
  allProfessionals,
  allConversations,
  favoriteIds,
  pfChatsUsed24h,
  agreementStatus,
  onUpdateAgreementStatus,
  onSendAgreementToChat,
  onStartBackupChat,
}: ShiftProtocolSheetProps) {
  const [tab, setTab] = useState<'acordo' | 'alinhamento' | 'plano_b'>(initialTab);
  const [modelo, setModelo] = useState<ShiftAgreementModel>('12x36');
  const [turnoHorario, setTurnoHorario] = useState('07h às 19h');
  const [bairroReferencia, setBairroReferencia] = useState(() => {
    const area = AREAS_CATALOG.find((a) => a.id === activePro.areaPrincipalId);
    return area ? `${area.nome} (${area.zonaLabel})` : 'Moema (Zona Sul)';
  });
  const [atividadesIds, setAtividadesIds] = useState<string[]>(['acompanhamento_rotina']);
  const [valorAcordadoBrl, setValorAcordadoBrl] = useState('300');
  const [avisoPrevioHoras, setAvisoPrevioHoras] = useState('12');
  const [diasPorSemana, setDiasPorSemana] = useState(2);
  const [observacoesCurtas, setObservacoesCurtas] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [handoffIds, setHandoffIds] = useState<string[]>(['rotina_conforto']);
  const [handoffNotes, setHandoffNotes] = useState('');
  const [handoffError, setHandoffError] = useState<string | null>(null);
  const [savedAlignment, setSavedAlignment] = useState<PreShiftAlignmentChecklist | null>(() => {
    if (typeof window === 'undefined') return null;
    try {
      const raw = window.localStorage.getItem('carelink_sp_alignments_v1');
      if (!raw) return null;
      const map = JSON.parse(raw) as Record<string, PreShiftAlignmentChecklist>;
      return map[activeConv.id] ?? null;
    } catch {
      return null;
    }
  });
  const [alignmentQuestionIds, setAlignmentQuestionIds] = useState<string[]>(() => {
    if (typeof window === 'undefined') return ['exp_rotina_mobilidade', 'horario_exato', 'acerto_direto'];
    try {
      const raw = window.localStorage.getItem('carelink_sp_alignments_v1');
      if (raw) {
        const map = JSON.parse(raw) as Record<string, PreShiftAlignmentChecklist>;
        const existing = map[activeConv.id];
        if (existing?.questionIds?.length) return existing.questionIds;
      }
    } catch {
      // ignore storage restrictions
    }
    return ['exp_rotina_mobilidade', 'horario_exato', 'acerto_direto'];
  });
  const [alignmentObs, setAlignmentObs] = useState('');
  const [alignmentError, setAlignmentError] = useState<string | null>(null);
  const [alignmentSaving, setAlignmentSaving] = useState(false);

  const persistAlignment = (checklist: PreShiftAlignmentChecklist) => {
    setSavedAlignment(checklist);
    if (typeof window === 'undefined') return;
    try {
      const raw = window.localStorage.getItem('carelink_sp_alignments_v1');
      const map = raw ? (JSON.parse(raw) as Record<string, PreShiftAlignmentChecklist>) : {};
      map[activeConv.id] = checklist;
      window.localStorage.setItem('carelink_sp_alignments_v1', JSON.stringify(map));
    } catch {
      // ignore storage restrictions
    }
  };

  const alignmentPiiCheck = useMemo(
    () => detectSensitivePatientPii(alignmentObs),
    [alignmentObs]
  );
  const alignmentPepBlocked = useMemo(
    () => (alignmentObs.trim() ? hasClinicalOrPepContent(alignmentObs) : false),
    [alignmentObs]
  );

  const lc150Guardrail = useMemo(
    () => evaluateLc150ContinuityGuardrail({ diasPorSemana, actorRole: actor.role }),
    [diasPorSemana, actor.role]
  );

  const livePiiCheck = useMemo(
    () =>
      detectSensitivePatientPii(`${turnoHorario} ${bairroReferencia} ${observacoesCurtas}`),
    [turnoHorario, bairroReferencia, observacoesCurtas]
  );

  const planBResult = useMemo(() => {
    const contactedIds = new Set<string>([activePro.id]);
    for (const conv of allConversations) {
      if (conv.contratanteId === activeConv.contratanteId) {
        contactedIds.add(conv.profissionalId);
      }
    }

    const pole = resolveAreaToRadarPole(activePro.areaPrincipalId, AREAS_CATALOG) ?? 'todas';
    const requiresCoren =
      activePro.categoria !== 'cuidador' ||
      atividadesIds.some(
        (id) => SHIFT_AGREEMENT_ACTIVITIES.find((a) => a.id === id)?.exigeCoren
      );

    const briefing: CareMatchBriefing = {
      poleId: pole,
      areaId: activePro.areaPrincipalId,
      turno: modelo === 'avulso' ? 'qualquer' : modelo,
      exigeCoren: requiresCoren,
      especialidadesIds: activePro.especialidadesIds.slice(0, 2),
      urgencia: 'urgente_24h',
    };

    return buildContingencyPlanB({
      briefing,
      professionals: allProfessionals.map(toPublicDirectoryCard),
      alreadyContactedProIds: Array.from(contactedIds),
      actorRole: actor.role,
      pfChatsUsed24h,
      pjAssinaturaAtiva: actor.pjAssinaturaAtiva,
      favoriteIds,
      limit: 3,
      areasCatalog: AREAS_CATALOG,
      specialtiesCatalog: SPECIALTIES_CATALOG,
    });
  }, [
    activePro,
    allConversations,
    activeConv.contratanteId,
    atividadesIds,
    modelo,
    allProfessionals,
    actor.role,
    actor.pjAssinaturaAtiva,
    pfChatsUsed24h,
    favoriteIds,
  ]);

  if (!open) return null;

  const toggleActivity = (actId: string) => {
    const act = SHIFT_AGREEMENT_ACTIVITIES.find((a) => a.id === actId);
    if (!act) return;
    if (act.exigeCoren && activePro.categoria === 'cuidador') {
      setFormError(
        'Para segurança clínica, atividades privativas de enfermagem exigem profissional com Coren-SP ativo.'
      );
      return;
    }
    setFormError(null);
    setAtividadesIds((prev) =>
      prev.includes(actId) ? prev.filter((id) => id !== actId) : [...prev, actId]
    );
  };

  const buildValidated = () =>
    validateAndBuildShiftAgreement({
      draft: {
        turnoHorario,
        modelo,
        atividadesIds,
        bairroReferencia,
        valorAcordadoBrl: Number(valorAcordadoBrl),
        avisoPrevioHoras: Number(avisoPrevioHoras),
        observacoesCurtas,
      },
      professionalCategory: activePro.categoria,
      professionalPublicName: activePro.nomePublico,
    });

  const handleCopySummary = () => {
    const res = buildValidated();
    if (!res.ok) {
      setFormError(res.reason);
      return;
    }
    setFormError(null);
    navigator.clipboard?.writeText(res.summaryText).catch(() => {});
    setCopiedSummary(true);
    window.setTimeout(() => setCopiedSummary(false), 2200);
  };

  const handleSendToChat = () => {
    const res = buildValidated();
    if (!res.ok) {
      setFormError(res.reason);
      return;
    }
    setFormError(null);
    onUpdateAgreementStatus('enviado');
    onSendAgreementToChat(res.summaryText);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Protocolo de Acordo de Plantão e Plano B"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#2f2640]/55 backdrop-blur-sm p-0 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="carelink-sheet-enter w-full sm:max-w-2xl max-h-[92dvh] overflow-y-auto rounded-t-[28px] sm:rounded-[28px] bg-white dark:bg-[#1e1927] border border-black/[0.08] dark:border-white/[0.1] p-4 sm:p-6 pb-safe shadow-[0_24px_60px_rgba(13,13,18,0.28)] space-y-4 sm:space-y-5"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#785daa] dark:text-[#c8b1ec]">
              Organização direta · sem comissão
            </p>
            <h3 className="font-display text-lg sm:text-xl font-bold text-[#2f2640] dark:text-white">
              Protocolo de Plantão &amp; Contingência
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar protocolo"
            className="w-11 h-11 rounded-full flex items-center justify-center text-[#645b76] dark:text-[#bab3cb] hover:bg-[#f3edfd] dark:hover:bg-white/10 cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Switcher */}
        <div className="grid grid-cols-3 gap-1 p-1 rounded-full bg-[#f3edfd] dark:bg-[#272133] border border-black/[0.06] dark:border-white/[0.08]">
          <button
            type="button"
            aria-pressed={tab === 'acordo'}
            onClick={() => setTab('acordo')}
            className={`min-h-[44px] px-2.5 sm:px-3 rounded-full text-[11px] sm:text-xs font-semibold inline-flex items-center justify-center gap-1 carelink-spring cursor-pointer ${
              tab === 'acordo'
                ? 'bg-[#2f2640] dark:bg-[#785daa] text-white'
                : 'text-[#645b76] dark:text-[#bab3cb] hover:text-[#2f2640] dark:hover:text-white'
            }`}
          >
            <ClipboardCheck className="w-3.5 h-3.5 shrink-0" />
            <span>Acordo</span>
          </button>
          <button
            type="button"
            aria-pressed={tab === 'alinhamento'}
            onClick={() => setTab('alinhamento')}
            className={`min-h-[44px] px-2.5 sm:px-3 rounded-full text-[11px] sm:text-xs font-semibold inline-flex items-center justify-center gap-1 carelink-spring cursor-pointer ${
              tab === 'alinhamento'
                ? 'bg-[#785daa] text-white'
                : 'text-[#645b76] dark:text-[#bab3cb] hover:text-[#2f2640] dark:hover:text-white'
            }`}
          >
            <Check className="w-3.5 h-3.5 shrink-0" />
            <span>5 Perguntas</span>
          </button>
          <button
            type="button"
            aria-pressed={tab === 'plano_b'}
            onClick={() => setTab('plano_b')}
            className={`min-h-[44px] px-2.5 sm:px-3 rounded-full text-[11px] sm:text-xs font-semibold inline-flex items-center justify-center gap-1 carelink-spring cursor-pointer ${
              tab === 'plano_b'
                ? 'bg-[#785daa] text-white'
                : 'text-[#645b76] dark:text-[#bab3cb] hover:text-[#2f2640] dark:hover:text-white'
            }`}
          >
            <Users className="w-3.5 h-3.5 shrink-0" />
            <span>Plano B ({planBResult.backups.length})</span>
          </button>
        </div>

        {tab === 'alinhamento' ? (
          <div className="space-y-4">
            <div className="rounded-2xl bg-[#f3edfd]/85 dark:bg-[#785daa]/15 border border-[#d6c6f5] dark:border-[#c8b1ec]/30 px-4 py-3 flex items-start gap-2.5 text-xs text-[#2f2640] dark:text-[#ded0f6]">
              <ShieldCheck className="w-4 h-4 text-[#785daa] dark:text-[#c8b1ec] shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                <strong>Alinhamento rápido pré-plantão:</strong> selecione até {MAX_PRE_SHIFT_ALIGNMENT_QUESTIONS} pontos objetivos antes de confirmar. Não solicitamos antecedentes criminais nem dados clínicos de prontuário.
              </p>
            </div>

            {savedAlignment && (
              <div
                className={`rounded-2xl border p-4 space-y-2.5 ${
                  savedAlignment.confirmadoPeloProfissional
                    ? 'bg-emerald-50/90 dark:bg-emerald-950/25 border-emerald-200 dark:border-emerald-800/40'
                    : 'bg-[#f3edfd] dark:bg-[#272133] border-black/[0.08] dark:border-white/[0.1]'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={`text-xs font-bold inline-flex items-center gap-1.5 ${
                      savedAlignment.confirmadoPeloProfissional
                        ? 'text-emerald-900 dark:text-emerald-200'
                        : 'text-[#2f2640] dark:text-white'
                    }`}
                  >
                    <Check className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                    {savedAlignment.confirmadoPeloProfissional
                      ? `Confirmado em ${savedAlignment.confirmadoEmIso ? savedAlignment.confirmadoEmIso.slice(11, 16) : 'agora'}`
                      : 'Aguardando confirmação do profissional'}
                  </span>
                  <span className="font-mono text-[11px] font-semibold tabular-nums text-[#645b76] dark:text-[#bab3cb]">
                    {savedAlignment.questionIds.length}/{MAX_PRE_SHIFT_ALIGNMENT_QUESTIONS} itens
                  </span>
                </div>
                <ul className="space-y-1 text-xs text-[#2f2640] dark:text-[#ded0f6]">
                  {savedAlignment.questionIds.map((id) => {
                    const q = PRE_SHIFT_ALIGNMENT_QUESTIONS.find((item) => item.id === id);
                    if (!q) return null;
                    return (
                      <li key={id} className="flex items-start gap-2">
                        <span className="text-emerald-700 dark:text-emerald-400 font-bold">✓</span>
                        <span>{q.label}</span>
                      </li>
                    );
                  })}
                </ul>
                {savedAlignment.observacaoCurta && (
                  <p className="text-[11px] text-[#645b76] dark:text-[#bab3cb] pt-1 border-t border-black/[0.06] dark:border-white/[0.08]">
                    Obs.: {savedAlignment.observacaoCurta}
                  </p>
                )}
                {!savedAlignment.confirmadoPeloProfissional && actor.role === 'professional' && (
                  <button
                    type="button"
                    disabled={alignmentSaving}
                    onClick={async () => {
                      setAlignmentSaving(true);
                      setAlignmentError(null);
                      try {
                        const res = await carelinkApi.submitPreShiftAlignment({
                          actor,
                          action: 'confirm',
                          conversaId: activeConv.id,
                          professionalCategory: activePro.categoria,
                          existingChecklist: savedAlignment,
                        });
                        if (!res.ok) {
                          setAlignmentError(res.userMessage);
                          return;
                        }
                        persistAlignment(res.data.checklist);
                        onSendAgreementToChat(
                          `✓ Alinhamento pré-plantão confirmado por ${activePro.nomePublico} (${res.data.checklist.questionIds.length} itens combinados).`
                        );
                      } finally {
                        setAlignmentSaving(false);
                      }
                    }}
                    className="w-full min-h-[44px] px-4 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold disabled:opacity-50 carelink-spring inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Check className="w-4 h-4" />
                    <span>{alignmentSaving ? 'Confirmando...' : 'Confirmar alinhamento em 1 toque'}</span>
                  </button>
                )}
              </div>
            )}

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[#2f2640] dark:text-white">
                  Perguntas objetivas ({CATEGORY_LABELS[activePro.categoria]})
                </span>
                <span className="font-mono text-[11px] font-bold tabular-nums text-[#64498f] dark:text-[#c8b1ec]">
                  {alignmentQuestionIds.length}/{MAX_PRE_SHIFT_ALIGNMENT_QUESTIONS} selecionadas
                </span>
              </div>

              <div className="space-y-2">
                {PRE_SHIFT_ALIGNMENT_QUESTIONS.map((q) => {
                  const selected = alignmentQuestionIds.includes(q.id);
                  const blockedForCuidador = q.exigeCoren && activePro.categoria === 'cuidador';
                  const limitReached =
                    !selected && alignmentQuestionIds.length >= MAX_PRE_SHIFT_ALIGNMENT_QUESTIONS;
                  return (
                    <button
                      key={q.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => {
                        if (blockedForCuidador) {
                          setAlignmentError(
                            'Para segurança, perguntas sobre procedimentos privativos exigem profissional com Coren-SP ativo.'
                          );
                          return;
                        }
                        if (limitReached) {
                          setAlignmentError(
                            `Escolha até ${MAX_PRE_SHIFT_ALIGNMENT_QUESTIONS} perguntas para manter o alinhamento ágil.`
                          );
                          return;
                        }
                        setAlignmentError(null);
                        setAlignmentQuestionIds((prev) =>
                          prev.includes(q.id) ? prev.filter((id) => id !== q.id) : [...prev, q.id]
                        );
                      }}
                      className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border text-left text-xs flex items-center justify-between gap-2.5 carelink-spring cursor-pointer ${
                        blockedForCuidador
                          ? 'bg-[#f3edfd] dark:bg-[#272133] border-black/[0.05] dark:border-white/[0.06] text-slate-400 dark:text-slate-500 line-through'
                          : selected
                          ? 'bg-[#f3edfd] dark:bg-[#785daa]/20 border-[#785daa] dark:border-[#c8b1ec] text-[#2f2640] dark:text-[#f3e8ff] font-semibold'
                          : 'bg-white dark:bg-[#272133] border-black/[0.08] dark:border-white/[0.1] text-[#2f2640] dark:text-[#ded0f6] hover:bg-[#f3edfd] dark:hover:bg-white/[0.06]'
                      }`}
                    >
                      <span>{q.label}</span>
                      {q.exigeCoren ? (
                        <span className="text-[10px] font-mono shrink-0">
                          {blockedForCuidador ? 'Coren' : 'Enf.'}
                        </span>
                      ) : selected ? (
                        <Check className="w-4 h-4 text-[#785daa] dark:text-[#c8b1ec] shrink-0" />
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </div>

            <label className="block space-y-1 text-xs font-semibold text-[#645b76] dark:text-[#bab3cb]">
              <span>Observação operacional curta (opcional, sem prontuário/CPF)</span>
              <input
                type="text"
                maxLength={180}
                value={alignmentObs}
                onChange={(e) => {
                  setAlignmentObs(e.target.value);
                  setAlignmentError(null);
                }}
                placeholder="Ex.: acesso pela portaria lateral, estacionamento no local..."
                className="w-full min-h-[44px] px-3.5 py-2 text-xs text-[#2f2640] dark:text-white bg-[#f3edfd] dark:bg-[#272133] border border-black/[0.08] dark:border-white/[0.1] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#785daa]"
              />
            </label>

            {(alignmentPiiCheck.hasSensitiveAlert || alignmentPepBlocked) && (
              <div
                role="alert"
                className="rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-700/50 px-3.5 py-2.5 flex items-start gap-2 text-xs text-amber-950 dark:text-amber-200"
              >
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700 dark:text-amber-400" />
                <span>
                  {alignmentPepBlocked
                    ? 'Remova menções a prescrição, dosagem, sinais vitais, CID ou prontuário. Este espaço é apenas operacional.'
                    : alignmentPiiCheck.warnings[0]}
                </span>
              </div>
            )}

            {alignmentError && !alignmentPiiCheck.hasSensitiveAlert && !alignmentPepBlocked && (
              <p
                role="alert"
                className="rounded-2xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800/50 px-3.5 py-2.5 text-xs font-medium text-red-800 dark:text-red-200"
              >
                {alignmentError}
              </p>
            )}

            <button
              type="button"
              disabled={alignmentSaving || alignmentPiiCheck.hasSensitiveAlert || alignmentPepBlocked}
              onClick={async () => {
                setAlignmentSaving(true);
                setAlignmentError(null);
                try {
                  const res = await carelinkApi.submitPreShiftAlignment({
                    actor,
                    action: 'create',
                    conversaId: activeConv.id,
                    professionalCategory: activePro.categoria,
                    questionIds: alignmentQuestionIds,
                    observacaoCurta: alignmentObs.trim() || undefined,
                  });
                  if (!res.ok) {
                    setAlignmentError(res.userMessage);
                    return;
                  }
                  persistAlignment(res.data.checklist);
                  if (res.data.summaryText) {
                    onSendAgreementToChat(res.data.summaryText);
                  }
                  setAlignmentObs('');
                } finally {
                  setAlignmentSaving(false);
                }
              }}
              className="w-full min-h-[44px] px-5 py-2 rounded-full bg-[#785daa] text-white text-xs font-bold hover:bg-[#64498f] active:scale-[0.98] disabled:opacity-50 carelink-spring inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <ClipboardCheck className="w-4 h-4" />
              <span>{alignmentSaving ? 'Enviando...' : 'Enviar alinhamento no chat'}</span>
            </button>
          </div>
        ) : tab === 'acordo' ? (
          <div className="space-y-4">
            {/* Mandatory LGPD Minimization Notice */}
            <div className="rounded-2xl bg-[#f3edfd]/85 dark:bg-[#785daa]/15 border border-[#d6c6f5] dark:border-[#c8b1ec]/30 px-4 py-3 flex items-start gap-2.5 text-xs text-[#2f2640] dark:text-[#ded0f6]">
              <ShieldCheck className="w-4 h-4 text-[#785daa] dark:text-[#c8b1ec] shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="leading-relaxed font-medium">{LGPD_MINIMIZATION_NOTICE}</p>
                <p className="text-[11px] opacity-90">{SAFE_HIRING_POLICY_EDUCATION.summary}</p>
              </div>
            </div>

            {/* Local Protocol Status Selector */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-[#645b76]">Status do protocolo local:</span>
              <div className="flex items-center gap-1.5">
                {(['rascunho', 'enviado', 'confirmado'] as ShiftAgreementStatus[]).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => onUpdateAgreementStatus(st)}
                    className={`min-h-[36px] px-3 rounded-full text-[11px] font-semibold capitalize cursor-pointer ${
                      agreementStatus === st
                        ? st === 'confirmado'
                          ? 'bg-emerald-700 text-white'
                          : 'bg-[#2f2640] text-white'
                        : 'bg-[#f3edfd] text-[#645b76] hover:bg-[#ececf2]'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="space-y-1 text-xs font-semibold text-[#645b76]">
                <span>Modelo</span>
                <select
                  value={modelo}
                  onChange={(e) => setModelo(e.target.value as ShiftAgreementModel)}
                  className="w-full min-h-[44px] px-3 py-2 text-xs text-[#2f2640] bg-[#f3edfd] border border-black/[0.08] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#785daa]"
                >
                  {(Object.keys(SHIFT_AGREEMENT_MODEL_LABELS) as ShiftAgreementModel[]).map((m) => (
                    <option key={m} value={m}>
                      {SHIFT_AGREEMENT_MODEL_LABELS[m]}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1 text-xs font-semibold text-[#645b76]">
                <span>Turno / horário</span>
                <input
                  type="text"
                  maxLength={60}
                  value={turnoHorario}
                  onChange={(e) => setTurnoHorario(e.target.value)}
                  placeholder="Ex.: 07h às 19h"
                  className="w-full min-h-[44px] px-3 py-2 text-xs text-[#2f2640] bg-[#f3edfd] border border-black/[0.08] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#785daa]"
                />
              </label>

              <label className="space-y-1 text-xs font-semibold text-[#645b76]">
                <span>Bairro / referência (sem endereço completo)</span>
                <input
                  type="text"
                  maxLength={80}
                  value={bairroReferencia}
                  onChange={(e) => setBairroReferencia(e.target.value)}
                  placeholder="Ex.: Próximo ao Metrô Moema"
                  className="w-full min-h-[44px] px-3 py-2 text-xs text-[#2f2640] bg-[#f3edfd] border border-black/[0.08] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#785daa]"
                />
              </label>

              <div className="grid grid-cols-2 gap-2">
                <label className="space-y-1 text-xs font-semibold text-[#645b76]">
                  <span>Valor direto (R$)</span>
                  <input
                    type="number"
                    min={50}
                    max={5000}
                    step={10}
                    value={valorAcordadoBrl}
                    onChange={(e) => setValorAcordadoBrl(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 text-xs font-mono tabular-nums text-[#2f2640] bg-[#f3edfd] border border-black/[0.08] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#785daa]"
                  />
                </label>

                <label className="space-y-1 text-xs font-semibold text-[#645b76]">
                  <span>Aviso prévio (h)</span>
                  <input
                    type="number"
                    min={0}
                    max={168}
                    value={avisoPrevioHoras}
                    onChange={(e) => setAvisoPrevioHoras(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 text-xs font-mono tabular-nums text-[#2f2640] bg-[#f3edfd] border border-black/[0.08] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#785daa]"
                  />
                </label>
              </div>
            </div>

            {/* Educational weekly frequency guardrail (LC 150/2015 for Family PF) */}
            <div className="rounded-2xl border border-black/[0.06] bg-[#f3edfd] p-3.5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#2f2640]">
                  Frequência semanal com este profissional
                </span>
                <span className="font-mono text-xs font-bold tabular-nums text-[#64498f]">
                  {diasPorSemana} dia{diasPorSemana === 1 ? '' : 's'}/semana
                </span>
              </div>
              <div className="grid grid-cols-7 gap-1.5" role="group" aria-label="Dias por semana">
                {[1, 2, 3, 4, 5, 6, 7].map((day) => {
                  const active = diasPorSemana === day;
                  return (
                    <button
                      key={day}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setDiasPorSemana(day)}
                      className={`min-h-[44px] rounded-xl text-xs font-mono font-bold border carelink-spring cursor-pointer ${
                        active
                          ? day > 2 && actor.role === 'family_pf'
                            ? 'bg-amber-600 text-white border-amber-600'
                            : 'bg-[#785daa] text-white border-[#785daa]'
                          : 'bg-white dark:bg-[#272133] text-[#2f2640] dark:text-[#ded0f6] border-black/[0.08] dark:border-white/[0.1] hover:border-[#785daa]/40'
                      }`}
                    >
                      {day}d
                    </button>
                  );
                })}
              </div>
              {lc150Guardrail.shouldWarn && (
                <div
                  role="note"
                  className="rounded-xl border border-amber-300 bg-amber-50/90 p-3 space-y-1.5 text-[11px] text-amber-950"
                >
                  <p className="font-bold flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                    <span>{lc150Guardrail.title}</span>
                  </p>
                  <p className="leading-relaxed">{lc150Guardrail.message}</p>
                  <ul className="list-disc pl-4 space-y-0.5 text-amber-900">
                    {lc150Guardrail.suggestions.map((tip) => (
                      <li key={tip}>{tip}</li>
                    ))}
                  </ul>
                  <p className="text-[10px] text-amber-800/90 pt-0.5">
                    {lc150Guardrail.disclaimer}
                  </p>
                </div>
              )}
            </div>

            {/* Scope Checklist validated against clinical safety */}
            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#2f2640]">
                Escopo de atividades ({CATEGORY_LABELS[activePro.categoria]})
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {SHIFT_AGREEMENT_ACTIVITIES.map((act) => {
                  const selected = atividadesIds.includes(act.id);
                  const blockedForCuidador = act.exigeCoren && activePro.categoria === 'cuidador';
                  return (
                    <button
                      key={act.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => toggleActivity(act.id)}
                      className={`min-h-[44px] px-3 py-2 rounded-xl border text-left text-xs flex items-center justify-between gap-2 carelink-spring cursor-pointer ${
                        blockedForCuidador
                          ? 'bg-[#f3edfd] dark:bg-[#12121a] border-black/[0.05] dark:border-white/[0.06] text-slate-400 dark:text-[#6f6f82] line-through'
                          : selected
                          ? 'bg-[#f3edfd] dark:bg-[#785daa]/20 border-[#785daa] dark:border-[#c8b1ec] text-[#2f2640] dark:text-[#ded0f6] font-semibold'
                          : 'bg-white dark:bg-[#272133] border-black/[0.08] dark:border-white/[0.1] text-[#2f2640] dark:text-[#ded0f6] hover:bg-[#f3edfd] dark:hover:bg-[#1b1b29]'
                      }`}
                    >
                      <span>{act.label}</span>
                      {act.exigeCoren && (
                        <span className="text-[10px] font-mono shrink-0">
                          {blockedForCuidador ? 'Coren' : 'Enf.'}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <label className="block space-y-1 text-xs font-semibold text-[#645b76]">
              <span>Observações curtas (sem CPF, telefone ou diagnóstico)</span>
              <input
                type="text"
                maxLength={180}
                value={observacoesCurtas}
                onChange={(e) => setObservacoesCurtas(e.target.value)}
                placeholder="Ex.: passagem de plantão às 07h, alimentação no local..."
                className="w-full min-h-[44px] px-3.5 py-2 text-xs text-[#2f2640] bg-[#f3edfd] border border-black/[0.08] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#785daa]"
              />
            </label>

            {livePiiCheck.hasSensitiveAlert && (
              <div
                role="alert"
                className="rounded-2xl bg-amber-50 border border-amber-300 px-3.5 py-2.5 flex items-start gap-2 text-xs text-amber-950"
              >
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
                <span>{livePiiCheck.warnings[0]}</span>
              </div>
            )}

            {formError && !livePiiCheck.hasSensitiveAlert && (
              <p
                role="alert"
                className="rounded-2xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-medium text-red-800"
              >
                {formError}
              </p>
            )}

            <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
              <button
                type="button"
                onClick={handleCopySummary}
                className="min-h-[44px] flex-1 px-4 py-2 rounded-full bg-[#f3edfd] border border-black/[0.08] text-xs font-semibold text-[#2f2640] hover:bg-[#ececf2] inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {copiedSummary ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-700" />
                    <span>Resumo copiado!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    <span>Copiar Resumo do Acordo</span>
                  </>
                )}
              </button>
              <button
                type="button"
                disabled={livePiiCheck.hasSensitiveAlert}
                onClick={handleSendToChat}
                className="min-h-[44px] flex-1 px-5 py-2 rounded-full bg-[#785daa] text-white text-xs font-bold hover:bg-[#64498f] active:scale-[0.98] disabled:opacity-50 carelink-spring inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <ClipboardCheck className="w-4 h-4" />
                <span>Registrar acordo no chat</span>
              </button>
            </div>

            {/* Post-acceptance Routine / Handoff Checklist (Fatia F) */}
            {agreementStatus === 'confirmado' && (() => {
              const handoffPii = detectSensitivePatientPii(handoffNotes);
              return (
                <div className="pt-4 border-t border-black/[0.08] space-y-3">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-emerald-700">
                      Acordo confirmado · Passagem de plantão
                    </p>
                    <h4 className="font-display text-sm font-bold text-[#2f2640]">
                      Checklist simples de rotina do turno
                    </h4>
                    <p className="text-[11px] text-[#645b76] leading-relaxed">
                      Alinhe apenas o foco de cuidado e orientações gerais — não informe diagnóstico, prontuário, CPF ou telefone.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {SHIFT_HANDOFF_CHECKLIST_ITEMS.map((item) => {
                      const checked = handoffIds.includes(item.id);
                      const blocked = item.exigeCoren && activePro.categoria === 'cuidador';
                      return (
                        <button
                          key={item.id}
                          type="button"
                          aria-pressed={checked}
                          onClick={() => {
                            if (blocked) {
                              setHandoffError(
                                'Para segurança clínica, itens privativos de enfermagem exigem profissional com Coren-SP ativo.'
                              );
                              return;
                            }
                            setHandoffError(null);
                            setHandoffIds((prev) =>
                              prev.includes(item.id)
                                ? prev.filter((id) => id !== item.id)
                                : [...prev, item.id]
                            );
                          }}
                          className={`min-h-[44px] px-3 py-2 rounded-xl border text-left text-xs flex items-center justify-between gap-2 cursor-pointer ${
                            blocked
                              ? 'bg-[#f3edfd] dark:bg-[#12121a] border-black/[0.05] dark:border-white/[0.06] text-slate-400 dark:text-[#6f6f82] line-through'
                              : checked
                              ? 'bg-emerald-50 dark:bg-emerald-950/35 border-emerald-300 dark:border-emerald-700/60 text-emerald-950 dark:text-emerald-100 font-semibold'
                              : 'bg-white dark:bg-[#272133] border-black/[0.08] dark:border-white/[0.1] text-[#2f2640] dark:text-[#ded0f6] hover:bg-[#f3edfd] dark:hover:bg-[#1b1b29]'
                          }`}
                        >
                          <span>{item.label}</span>
                          {item.exigeCoren && (
                            <span className="text-[10px] font-mono shrink-0">Coren</span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  <label className="block space-y-1 text-xs font-semibold text-[#645b76]">
                    <span>Orientações gerais da passagem (sem dados pessoais do paciente)</span>
                    <input
                      type="text"
                      maxLength={220}
                      value={handoffNotes}
                      onChange={(e) => {
                        setHandoffNotes(e.target.value);
                        setHandoffError(null);
                      }}
                      placeholder="Ex.: preferência por água morna pela manhã, campainha ao lado..."
                      className="w-full min-h-[44px] px-3.5 py-2 text-xs text-[#2f2640] bg-[#f3edfd] border border-black/[0.08] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#785daa]"
                    />
                  </label>

                  {handoffPii.hasSensitiveAlert && (
                    <div
                      role="alert"
                      className="rounded-2xl bg-amber-50 border border-amber-300 px-3.5 py-2.5 flex items-start gap-2 text-xs text-amber-950"
                    >
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
                      <span>{handoffPii.warnings[0]}</span>
                    </div>
                  )}

                  {handoffError && !handoffPii.hasSensitiveAlert && (
                    <p
                      role="alert"
                      className="rounded-2xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-medium text-red-800"
                    >
                      {handoffError}
                    </p>
                  )}

                  <button
                    type="button"
                    disabled={handoffPii.hasSensitiveAlert}
                    onClick={() => {
                      const res = validateAndBuildHandoffChecklist({
                        selectedIds: handoffIds,
                        orientacoesGerais: handoffNotes,
                        professionalCategory: activePro.categoria,
                        professionalPublicName: activePro.nomePublico,
                      });
                      if (!res.ok) {
                        setHandoffError(res.reason);
                        return;
                      }
                      setHandoffError(null);
                      onSendAgreementToChat(res.summaryText);
                      setHandoffNotes('');
                      onClose();
                    }}
                    className="w-full min-h-[44px] px-5 py-2 rounded-full bg-emerald-700 text-white text-xs font-bold hover:bg-emerald-800 disabled:opacity-50 carelink-spring inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <ClipboardCheck className="w-4 h-4" />
                    <span>Registrar passagem de plantão no chat</span>
                  </button>
                </div>
              );
            })()}
          </div>
        ) : (
          <div className="space-y-4">
            <div
              className={`rounded-2xl px-4 py-3 border text-xs flex items-start gap-2.5 ${
                planBResult.quotaBlocked
                  ? 'bg-red-50 border-red-200 text-red-900'
                  : 'bg-[#f3edfd]/85 border-[#d6c6f5] text-[#2f2640]'
              }`}
            >
              <Sparkles className="w-4 h-4 shrink-0 mt-0.5 text-[#785daa]" />
              <div className="space-y-0.5">
                <p className="font-semibold">{planBResult.quotaMessage}</p>
                {planBResult.avisoSegurancaClinica && (
                  <p className="opacity-90">{planBResult.avisoSegurancaClinica}</p>
                )}
              </div>
            </div>

            {planBResult.backups.length === 0 ? (
              <div className="rounded-2xl border border-black/[0.06] bg-[#f3edfd] p-5 text-center text-xs text-[#645b76]">
                Não há outros profissionais compatíveis livres fora das conversas já iniciadas para este perfil.
              </div>
            ) : (
              <div className="space-y-2.5">
                {planBResult.backups.map((candidate) => (
                  <div
                    key={candidate.profile.id}
                    className="rounded-2xl border border-black/[0.08] bg-[#f3edfd] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-display text-sm font-bold text-[#2f2640]">
                          {candidate.profile.nomePublico}
                        </span>
                        <span className="font-mono text-[11px] font-bold tabular-nums px-2 py-0.5 rounded-md bg-[#f3edfd] text-[#64498f]">
                          {candidate.score}% compatível
                        </span>
                        {favoriteIds.includes(candidate.profile.id) && (
                          <span className="text-[11px] font-semibold text-[#785daa]">
                            ★ Favorito
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#645b76]">
                        {CATEGORY_LABELS[candidate.profile.categoria]} · {candidate.primaryPoleLabel} ·{' '}
                        {candidate.proximityLabel} · ~{candidate.profile.tempoRespostaMin} min
                      </p>
                    </div>

                    {onStartBackupChat && (
                      <button
                        type="button"
                        disabled={!planBResult.canDispatchNow}
                        onClick={() => {
                          const requiresCoren =
                            activePro.categoria !== 'cuidador' ||
                            atividadesIds.some(
                              (id) =>
                                SHIFT_AGREEMENT_ACTIVITIES.find((a) => a.id === id)?.exigeCoren
                            );
                          onStartBackupChat(candidate.profile, {
                            sourceConversationId: activeConv.id,
                            exigeCoren: requiresCoren,
                            turno: modelo,
                          });
                          onClose();
                        }}
                        className="min-h-[44px] px-4 py-2 rounded-full bg-[#785daa] text-white text-xs font-semibold hover:bg-[#64498f] active:scale-[0.98] disabled:opacity-45 disabled:cursor-not-allowed carelink-spring inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>Acionar Plano B</span>
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
